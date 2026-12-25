import re
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import Coalesce, TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.models import Address
from cart.models import Cart
from payments.models import Payment
from products.models import Product
from .models import Coupon, Order, OrderItem, ReturnRequest
from .serializers import (
    CouponSerializer,
    OrderSerializer,
    ReturnRequestSerializer,
    detect_card_brand,
    get_primary_image_url,
    mask_upi,
)

User = get_user_model()


class ActiveCouponsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        now = timezone.now()
        coupons = Coupon.objects.filter(
            is_active=True,
            valid_from__lte=now,
        ).filter(Q(valid_until__isnull=True) | Q(valid_until__gte=now))
        return Response(CouponSerializer(coupons, many=True).data)


class ValidateCouponView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        code = (request.data.get('code') or '').strip().upper()
        if not code:
            return Response({'detail': 'Please enter a coupon code.'}, status=status.HTTP_400_BAD_REQUEST)
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response({'detail': 'Invalid coupon code.'}, status=status.HTTP_404_NOT_FOUND)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        subtotal = sum((item.product.selling_price * item.quantity for item in cart.items.select_related('product')), Decimal('0.00'))
        discount, error = coupon.calculate_discount(subtotal)
        if error:
            return Response({'detail': error}, status=status.HTTP_400_BAD_REQUEST)

        free_threshold = Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
        delivery = Decimal('0.00') if (subtotal == 0 or subtotal >= free_threshold) else Decimal(str(settings.STANDARD_DELIVERY_CHARGE))
        final_total = max(Decimal('0.00'), subtotal - discount + delivery)
        return Response(
            {
                'code': coupon.code,
                'description': coupon.description,
                'discount_amount': str(discount),
                'final_total': str(final_total.quantize(Decimal('0.01'))),
                'message': f'Coupon {coupon.code} applied! You save ₹{discount:,.0f}.',
            }
        )


class PlaceOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = request.user
        cart, _ = Cart.objects.get_or_create(user=user)
        cart_items = list(
            cart.items.select_related('product__brand', 'product__category')
            .prefetch_related('product__images')
            .select_for_update()
        )
        if not cart_items:
            return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        address_id = request.data.get('address_id')
        address = get_object_or_404(Address, pk=address_id, user=user)

        payment_method = (request.data.get('payment_method') or 'cod').lower()
        if payment_method not in ('cod', 'upi', 'card'):
            return Response({'detail': 'Invalid payment method selected.'}, status=status.HTTP_400_BAD_REQUEST)

        # Transient payment validation — NEVER store raw card number or CVV anywhere
        card_last4 = ''
        card_brand = ''
        upi_masked = ''
        payment_status = 'pending'
        paid_at = None

        if payment_method == 'upi':
            upi_id = (request.data.get('upi_id') or '').strip()
            if not re.match(r'^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$', upi_id):
                return Response({'detail': 'Please enter a valid UPI ID (e.g., name@okaxis).'}, status=status.HTTP_400_BAD_REQUEST)
            upi_masked = mask_upi(upi_id)
            payment_status = 'paid'
            paid_at = timezone.now()

        elif payment_method == 'card':
            raw_number = re.sub(r'\D', '', str(request.data.get('card_number') or ''))
            raw_expiry = str(request.data.get('card_expiry') or '').strip()
            raw_cvv = re.sub(r'\D', '', str(request.data.get('card_cvv') or ''))
            card_holder = str(request.data.get('card_holder') or '').strip()

            if len(raw_number) < 13 or len(raw_number) > 19:
                return Response({'detail': 'Please enter a valid 13–19 digit card number.'}, status=status.HTTP_400_BAD_REQUEST)
            if not re.match(r'^(0[1-9]|1[0-2])/\d{2}$', raw_expiry):
                return Response({'detail': 'Expiry date must be in MM/YY format.'}, status=status.HTTP_400_BAD_REQUEST)
            if len(raw_cvv) not in (3, 4):
                return Response({'detail': 'Please enter a valid 3 or 4 digit CVV.'}, status=status.HTTP_400_BAD_REQUEST)
            if len(card_holder) < 2:
                return Response({'detail': 'Please enter the cardholder name.'}, status=status.HTTP_400_BAD_REQUEST)

            card_last4 = raw_number[-4:]
            card_brand = detect_card_brand(raw_number)
            # Clear sensitive vars immediately
            del raw_number, raw_cvv
            payment_status = 'paid'
            paid_at = timezone.now()

        # Verify stock availability for every item
        total_mrp = Decimal('0.00')
        subtotal = Decimal('0.00')
        for ci in cart_items:
            if not ci.product.is_active:
                return Response({'detail': f'{ci.product.name} is no longer available.'}, status=status.HTTP_400_BAD_REQUEST)
            if ci.quantity > ci.product.stock:
                return Response(
                    {'detail': f'Insufficient stock for {ci.product.name}. Only {ci.product.stock} left.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            total_mrp += ci.product.original_price * ci.quantity
            subtotal += ci.product.selling_price * ci.quantity

        product_discount = max(Decimal('0.00'), total_mrp - subtotal)

        # Optional coupon
        coupon = None
        coupon_code = ''
        coupon_discount = Decimal('0.00')
        raw_coupon = (request.data.get('coupon_code') or '').strip().upper()
        if raw_coupon:
            coupon = Coupon.objects.select_for_update().filter(code=raw_coupon).first()
            if not coupon:
                return Response({'detail': 'Invalid coupon code.'}, status=status.HTTP_400_BAD_REQUEST)
            coupon_discount, err = coupon.calculate_discount(subtotal)
            if err:
                return Response({'detail': err}, status=status.HTTP_400_BAD_REQUEST)
            coupon_code = coupon.code

        free_threshold = Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
        delivery_charge = Decimal('0.00') if subtotal >= free_threshold else Decimal(str(settings.STANDARD_DELIVERY_CHARGE))
        final_total = max(Decimal('0.00'), subtotal - coupon_discount + delivery_charge).quantize(Decimal('0.01'))

        order = Order.objects.create(
            user=user,
            address=address,
            shipping_full_name=address.full_name,
            shipping_phone=address.phone,
            shipping_address_line1=address.address_line1,
            shipping_address_line2=address.address_line2,
            shipping_city=address.city,
            shipping_state=address.state,
            shipping_postal_code=address.postal_code,
            shipping_country=address.country,
            status='confirmed',
            payment_method=payment_method,
            payment_status=payment_status,
            coupon=coupon,
            coupon_code=coupon_code,
            subtotal=subtotal.quantize(Decimal('0.01')),
            product_discount=product_discount.quantize(Decimal('0.01')),
            coupon_discount=coupon_discount.quantize(Decimal('0.01')),
            delivery_charge=delivery_charge.quantize(Decimal('0.01')),
            final_total=final_total,
            notes=(request.data.get('notes') or '').strip(),
        )

        # Create order items & decrement stock atomically
        for ci in cart_items:
            OrderItem.objects.create(
                order=order,
                product=ci.product,
                product_name=ci.product.name,
                product_code=ci.product.product_code,
                product_image=get_primary_image_url(ci.product, request),
                brand_name=ci.product.brand.name,
                unit_original_price=ci.product.original_price,
                unit_price=ci.product.selling_price,
                quantity=ci.quantity,
                selected_size=ci.selected_size,
                selected_color=ci.selected_color,
                line_total=(ci.product.selling_price * ci.quantity).quantize(Decimal('0.01')),
            )
            Product.objects.filter(pk=ci.product_id).update(
                stock=F('stock') - ci.quantity,
                sold_count=F('sold_count') + ci.quantity,
            )

        if coupon:
            Coupon.objects.filter(pk=coupon.pk).update(used_count=F('used_count') + 1)

        Payment.objects.create(
            order=order,
            user=user,
            method=payment_method,
            amount=final_total,
            status=payment_status,
            transaction_id=Payment.generate_transaction_id(payment_method),
            gateway_reference='JASSU_SANDBOX_PAY_V1',
            card_last4=card_last4,
            card_brand=card_brand,
            upi_id_masked=upi_masked,
            gateway_response={
                'mode': 'sandbox',
                'status': payment_status,
                'message': 'Order placed with Cash on Delivery.' if payment_method == 'cod' else 'Sandbox payment authorized successfully.',
            },
            paid_at=paid_at,
        )

        cart.items.all().delete()

        order = Order.objects.select_related('user', 'payment').prefetch_related('items', 'returns').get(pk=order.pk)
        return Response(
            {
                'message': f'Order {order.order_number} placed successfully!',
                'order': OrderSerializer(order).data,
            },
            status=status.HTTP_201_CREATED,
        )


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Order.objects.filter(user=self.request.user)
            .select_related('user', 'payment')
            .prefetch_related('items', 'returns')
        )

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in ('confirmed', 'processing'):
            return Response(
                {'detail': 'Orders can only be cancelled before they are shipped.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = 'cancelled'
        order.cancelled_at = timezone.now()
        order.cancel_reason = (request.data.get('reason') or 'Cancelled by customer').strip()

        if order.payment_status == 'paid':
            order.payment_status = 'refunded'
            if hasattr(order, 'payment'):
                order.payment.status = 'refunded'
                order.payment.save(update_fields=['status', 'updated_at'])

        order.save(update_fields=['status', 'cancelled_at', 'cancel_reason', 'payment_status', 'updated_at'])

        for item in order.items.all():
            if item.product_id:
                Product.objects.filter(pk=item.product_id).update(
                    stock=F('stock') + item.quantity,
                    sold_count=F('sold_count') - item.quantity,
                )

        return Response(
            {
                'message': f'Order {order.order_number} has been cancelled.',
                'order': OrderSerializer(order).data,
            }
        )

    @action(detail=True, methods=['post'])
    def request_return(self, request, pk=None):
        order = self.get_object()
        if order.status != 'delivered':
            return Response(
                {'detail': 'Returns can only be requested for delivered orders.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if order.returns.filter(status__in=('requested', 'approved', 'picked_up', 'refunded')).exists():
            return Response(
                {'detail': 'A return request already exists for this order.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reason = request.data.get('reason')
        valid_reasons = dict(ReturnRequest.REASON_CHOICES).keys()
        if reason not in valid_reasons:
            return Response({'detail': 'Please select a valid return reason.'}, status=status.HTTP_400_BAD_REQUEST)

        ret = ReturnRequest.objects.create(
            order=order,
            user=request.user,
            reason=reason,
            description=(request.data.get('description') or '').strip(),
            refund_amount=order.final_total,
        )
        order.status = 'return_requested'
        order.save(update_fields=['status', 'updated_at'])
        return Response(
            {
                'message': 'Return request submitted successfully. Our team will review it within 24 hours.',
                'return_request': ReturnRequestSerializer(ret).data,
                'order': OrderSerializer(order).data,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminOrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['get', 'patch', 'post', 'head', 'options']

    def get_queryset(self):
        qs = Order.objects.select_related('user', 'payment').prefetch_related('items', 'returns')
        status_filter = self.request.query_params.get('status', '').strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(order_number__icontains=search)
                | Q(user__email__icontains=search)
                | Q(shipping_full_name__icontains=search)
            )
        return qs

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = (request.data.get('status') or '').strip()
        valid_statuses = dict(Order.STATUS_CHOICES).keys()
        if new_status not in valid_statuses:
            return Response({'detail': 'Invalid status value.'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        order.status = new_status
        timestamp_map = {
            'confirmed': 'confirmed_at',
            'processing': 'processing_at',
            'shipped': 'shipped_at',
            'out_for_delivery': 'out_for_delivery_at',
            'delivered': 'delivered_at',
            'cancelled': 'cancelled_at',
        }
        ts_field = timestamp_map.get(new_status)
        if ts_field and not getattr(order, ts_field):
            setattr(order, ts_field, now)

        if new_status == 'delivered' and order.payment_method == 'cod':
            order.payment_status = 'paid'
            if hasattr(order, 'payment'):
                order.payment.status = 'paid'
                order.payment.paid_at = now
                order.payment.save(update_fields=['status', 'paid_at', 'updated_at'])

        order.save()
        return Response(
            {
                'message': f'Order {order.order_number} updated to {order.get_status_display()}.',
                'order': OrderSerializer(order).data,
            }
        )


class AdminCouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = None


class AdminReturnViewSet(viewsets.ModelViewSet):
    queryset = ReturnRequest.objects.select_related('order', 'user')
    serializer_class = ReturnRequestSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = None

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        ret = self.get_object()
        new_status = request.data.get('status')
        if new_status not in dict(ReturnRequest.STATUS_CHOICES):
            return Response({'detail': 'Invalid return status.'}, status=status.HTTP_400_BAD_REQUEST)
        ret.status = new_status
        ret.admin_note = (request.data.get('admin_note') or ret.admin_note).strip()
        ret.save()
        if new_status == 'refunded':
            ret.order.status = 'returned'
            ret.order.payment_status = 'refunded'
            ret.order.save(update_fields=['status', 'payment_status', 'updated_at'])
            if hasattr(ret.order, 'payment'):
                ret.order.payment.status = 'refunded'
                ret.order.payment.save(update_fields=['status', 'updated_at'])
        return Response(ReturnRequestSerializer(ret).data)


class AdminDashboardStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)
        fourteen_days_ago = now - timedelta(days=14)

        active_orders = Order.objects.exclude(status='cancelled')
        total_revenue = active_orders.aggregate(v=Coalesce(Sum('final_total'), Decimal('0.00')))['v']
        monthly_revenue = active_orders.filter(created_at__gte=thirty_days_ago).aggregate(
            v=Coalesce(Sum('final_total'), Decimal('0.00'))
        )['v']
        total_orders = Order.objects.count()
        pending_orders = Order.objects.filter(status__in=('confirmed', 'processing', 'shipped', 'out_for_delivery')).count()
        delivered_orders = Order.objects.filter(status='delivered').count()
        cancelled_orders = Order.objects.filter(status='cancelled').count()
        total_customers = User.objects.filter(is_staff=False).count()
        total_products = Product.objects.filter(is_active=True).count()
        low_stock_products = list(
            Product.objects.filter(is_active=True, stock__lte=10)
            .select_related('category', 'brand')
            .order_by('stock')[:8]
            .values('id', 'product_code', 'name', 'stock', 'selling_price', 'category__name')
        )

        # Daily sales trend (last 14 days)
        daily_qs = (
            active_orders.filter(created_at__gte=fourteen_days_ago)
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(revenue=Coalesce(Sum('final_total'), Decimal('0.00')), orders=Count('id'))
            .order_by('day')
        )
        sales_trend = [
            {
                'date': str(row['day']),
                'revenue': float(row['revenue']),
                'orders': row['orders'],
            }
            for row in daily_qs
        ]

        # Revenue by category
        cat_qs = (
            OrderItem.objects.exclude(order__status='cancelled')
            .filter(product__isnull=False)
            .values('product__category__name')
            .annotate(revenue=Coalesce(Sum('line_total'), Decimal('0.00')), units=Sum('quantity'))
            .order_by('-revenue')[:8]
        )
        revenue_by_category = [
            {
                'category': row['product__category__name'] or 'Other',
                'revenue': float(row['revenue']),
                'units': row['units'] or 0,
            }
            for row in cat_qs
        ]

        # Order status breakdown
        status_qs = Order.objects.values('status').annotate(count=Count('id'))
        status_labels = dict(Order.STATUS_CHOICES)
        status_breakdown = [
            {'status': status_labels.get(row['status'], row['status']), 'key': row['status'], 'count': row['count']}
            for row in status_qs
        ]

        # Top-selling products
        top_products = list(
            Product.objects.filter(is_active=True)
            .select_related('category', 'brand')
            .order_by('-sold_count')[:6]
            .values('id', 'product_code', 'name', 'brand__name', 'category__name', 'sold_count', 'stock', 'selling_price', 'rating_avg')
        )

        # Recent orders
        recent_orders = OrderSerializer(
            Order.objects.select_related('user', 'payment').prefetch_related('items', 'returns')[:6],
            many=True,
        ).data

        return Response(
            {
                'kpis': {
                    'total_revenue': float(total_revenue),
                    'monthly_revenue': float(monthly_revenue),
                    'total_orders': total_orders,
                    'pending_orders': pending_orders,
                    'delivered_orders': delivered_orders,
                    'cancelled_orders': cancelled_orders,
                    'total_customers': total_customers,
                    'total_products': total_products,
                    'low_stock_count': Product.objects.filter(is_active=True, stock__lte=10).count(),
                },
                'sales_trend': sales_trend,
                'revenue_by_category': revenue_by_category,
                'status_breakdown': status_breakdown,
                'top_products': top_products,
                'low_stock_products': low_stock_products,
                'recent_orders': recent_orders,
            }
        )
