from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from cart.models import Cart, CartItem
from cart.views import serialize_cart
from products.models import Product
from products.serializers import ProductListSerializer
from .models import Wishlist


class WishlistSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = Wishlist
        fields = ['id', 'product', 'created_at']


class WishlistListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = (
            Wishlist.objects.filter(user=request.user, product__is_active=True)
            .select_related('product__category', 'product__brand')
            .prefetch_related('product__images')
        )
        return Response(WishlistSerializer(items, many=True, context={'request': request}).data)


class WishlistToggleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        product = get_object_or_404(Product, pk=product_id, is_active=True)
        existing = Wishlist.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            return Response({'message': f'Removed {product.name} from wishlist.', 'wishlisted': False})
        item = Wishlist.objects.create(user=request.user, product=product)
        return Response(
            {
                'message': f'Saved {product.name} to wishlist.',
                'wishlisted': True,
                'item': WishlistSerializer(item, context={'request': request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class WishlistRemoveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, product_id):
        Wishlist.objects.filter(user=request.user, product_id=product_id).delete()
        return Response({'message': 'Removed from wishlist.'})


class WishlistMoveToCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, product_id):
        wish = get_object_or_404(Wishlist, user=request.user, product_id=product_id)
        product = wish.product
        if product.stock <= 0:
            return Response({'detail': 'This product is currently out of stock.'}, status=status.HTTP_400_BAD_REQUEST)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        default_size = product.available_sizes[0] if product.available_sizes else ''
        default_color = product.available_colors[0] if product.available_colors else ''
        item, _ = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            selected_size=default_size,
            selected_color=default_color,
            defaults={'quantity': 0},
        )
        if item.quantity + 1 > product.stock:
            return Response({'detail': f'Only {product.stock} unit(s) available in stock.'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity += 1
        item.save()
        wish.delete()
        return Response(
            {
                'message': f'Moved {product.name} to cart.',
                'cart': serialize_cart(request.user, request),
            }
        )
