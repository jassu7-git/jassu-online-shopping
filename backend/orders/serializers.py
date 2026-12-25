from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers
from products.serializers import build_media_url
from .models import Coupon, Order, OrderItem, ReturnRequest


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            'id', 'code', 'description', 'discount_type', 'discount_value',
            'min_order_amount', 'max_discount_amount', 'valid_from', 'valid_until',
            'usage_limit', 'used_count', 'is_active', 'created_at',
        ]
        read_only_fields = ['id', 'used_count', 'created_at']


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'product_name', 'product_code', 'product_image',
            'brand_name', 'unit_original_price', 'unit_price', 'quantity',
            'selected_size', 'selected_color', 'line_total',
        ]


class ReturnRequestSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = ReturnRequest
        fields = [
            'id', 'order', 'order_number', 'user', 'user_name', 'reason',
            'description', 'status', 'refund_amount', 'admin_note',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'order', 'user', 'refund_amount', 'status', 'admin_note', 'created_at', 'updated_at']

    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    returns = ReturnRequestSerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.SerializerMethodField()
    payment_info = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    timeline = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'user', 'user_email', 'user_name', 'address',
            'shipping_full_name', 'shipping_phone', 'shipping_address_line1',
            'shipping_address_line2', 'shipping_city', 'shipping_state',
            'shipping_postal_code', 'shipping_country', 'status', 'status_display',
            'payment_method', 'payment_status', 'coupon_code',
            'subtotal', 'product_discount', 'coupon_discount', 'delivery_charge',
            'final_total', 'notes', 'cancel_reason',
            'confirmed_at', 'processing_at', 'shipped_at',
            'out_for_delivery_at', 'delivered_at', 'cancelled_at',
            'created_at', 'updated_at', 'items', 'returns', 'payment_info', 'timeline',
        ]

    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username

    def get_payment_info(self, obj):
        payment = getattr(obj, 'payment', None)
        if not payment:
            return None
        return {
            'transaction_id': payment.transaction_id,
            'method': payment.method,
            'status': payment.status,
            'card_last4': payment.card_last4,
            'card_brand': payment.card_brand,
            'upi_id_masked': payment.upi_id_masked,
            'gateway_reference': payment.gateway_reference,
            'paid_at': payment.paid_at,
        }

    def get_timeline(self, obj):
        steps = [
            ('confirmed', 'Order Confirmed', obj.confirmed_at),
            ('processing', 'Processing', obj.processing_at),
            ('shipped', 'Shipped', obj.shipped_at),
            ('out_for_delivery', 'Out for Delivery', obj.out_for_delivery_at),
            ('delivered', 'Delivered', obj.delivered_at),
        ]
        order_index = {
            'confirmed': 0,
            'processing': 1,
            'shipped': 2,
            'out_for_delivery': 3,
            'delivered': 4,
            'return_requested': 4,
            'returned': 4,
            'cancelled': -1,
        }
        curr_idx = order_index.get(obj.status, 0)
        return [
            {
                'key': key,
                'label': label,
                'timestamp': ts,
                'completed': (obj.status != 'cancelled' and idx <= curr_idx),
                'current': obj.status == key,
            }
            for idx, (key, label, ts) in enumerate(steps)
        ]


def detect_card_brand(digits: str) -> str:
    if digits.startswith('4'):
        return 'Visa'
    if digits[:2] in ('51', '52', '53', '54', '55') or (digits[:4].isdigit() and 2221 <= int(digits[:4]) <= 2720):
        return 'Mastercard'
    if digits.startswith(('34', '37')):
        return 'Amex'
    if digits.startswith(('60', '65', '81', '82', '508')):
        return 'RuPay'
    return 'Card'


def mask_upi(upi_id: str) -> str:
    upi_id = upi_id.strip()
    if '@' not in upi_id:
        return ''
    name, handle = upi_id.split('@', 1)
    if len(name) <= 2:
        masked = name[0] + '*'
    else:
        masked = name[:2] + '*' * min(len(name) - 3, 4) + name[-1]
    return f"{masked}@{handle}"


def get_primary_image_url(product, request=None):
    imgs = list(product.images.all())
    if not imgs:
        return ''
    primary = next((i for i in imgs if i.is_primary), imgs[0])
    return build_media_url(request, primary.image, primary.image_url)
