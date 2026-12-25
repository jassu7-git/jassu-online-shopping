from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from products.models import Product
from products.serializers import ProductListSerializer
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)
    line_total = serializers.SerializerMethodField()
    line_mrp = serializers.SerializerMethodField()
    line_savings = serializers.SerializerMethodField()
    max_available = serializers.IntegerField(source='product.stock', read_only=True)

    class Meta:
        model = CartItem
        fields = [
            'id', 'product', 'quantity', 'selected_size', 'selected_color',
            'line_total', 'line_mrp', 'line_savings', 'max_available', 'added_at',
        ]

    def get_line_total(self, obj):
        return str((obj.product.selling_price * obj.quantity).quantize(Decimal('0.01')))

    def get_line_mrp(self, obj):
        return str((obj.product.original_price * obj.quantity).quantize(Decimal('0.01')))

    def get_line_savings(self, obj):
        return str(((obj.product.original_price - obj.product.selling_price) * obj.quantity).quantize(Decimal('0.01')))


def serialize_cart(user, request=None):
    cart, _ = Cart.objects.get_or_create(user=user)
    items = (
        cart.items.select_related('product__category', 'product__brand')
        .prefetch_related('product__images')
        .all()
    )
    total_mrp = Decimal('0.00')
    subtotal = Decimal('0.00')
    item_count = 0
    for item in items:
        total_mrp += item.product.original_price * item.quantity
        subtotal += item.product.selling_price * item.quantity
        item_count += item.quantity

    product_discount = max(Decimal('0.00'), total_mrp - subtotal)
    free_threshold = Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
    std_delivery = Decimal(str(settings.STANDARD_DELIVERY_CHARGE))
    delivery_charge = Decimal('0.00') if (subtotal == 0 or subtotal >= free_threshold) else std_delivery
    final_total = subtotal + delivery_charge

    return {
        'id': cart.id,
        'items': CartItemSerializer(items, many=True, context={'request': request}).data,
        'item_count': item_count,
        'total_mrp': str(total_mrp.quantize(Decimal('0.01'))),
        'subtotal': str(subtotal.quantize(Decimal('0.01'))),
        'product_discount': str(product_discount.quantize(Decimal('0.01'))),
        'delivery_charge': str(delivery_charge.quantize(Decimal('0.01'))),
        'free_delivery_threshold': str(free_threshold.quantize(Decimal('0.01'))),
        'amount_for_free_delivery': str(max(Decimal('0.00'), free_threshold - subtotal).quantize(Decimal('0.01'))),
        'final_total': str(final_total.quantize(Decimal('0.01'))),
    }


class CartDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(serialize_cart(request.user, request))


class CartAddView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        product_id = request.data.get('product_id')
        selected_size = (request.data.get('selected_size') or '').strip()
        selected_color = (request.data.get('selected_color') or '').strip()
        try:
            quantity = int(request.data.get('quantity', 1))
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid quantity.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity < 1:
            return Response({'detail': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, pk=product_id, is_active=True)
        if product.stock <= 0:
            return Response({'detail': 'This product is currently out of stock.'}, status=status.HTTP_400_BAD_REQUEST)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            selected_size=selected_size,
            selected_color=selected_color,
            defaults={'quantity': 0},
        )
        new_qty = item.quantity + quantity
        if new_qty > product.stock:
            return Response(
                {'detail': f'Only {product.stock} unit(s) available in stock for {product.name}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = new_qty
        item.save()
        return Response(
            {
                'message': f'Added {product.name} to your cart.',
                'cart': serialize_cart(request.user, request),
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class CartItemUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, item_id):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)
        try:
            quantity = int(request.data.get('quantity'))
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid quantity.'}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            item.delete()
            return Response({'message': 'Item removed from cart.', 'cart': serialize_cart(request.user, request)})

        if quantity > item.product.stock:
            return Response(
                {'detail': f'Only {item.product.stock} unit(s) available in stock.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item.quantity = quantity
        item.save(update_fields=['quantity', 'updated_at'])
        return Response({'message': 'Cart updated.', 'cart': serialize_cart(request.user, request)})

    def delete(self, request, item_id):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)
        item.delete()
        return Response({'message': 'Item removed from cart.', 'cart': serialize_cart(request.user, request)})


class CartClearView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart.items.all().delete()
        return Response({'message': 'Cart cleared.', 'cart': serialize_cart(request.user, request)})
