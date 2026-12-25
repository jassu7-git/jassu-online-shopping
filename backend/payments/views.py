from rest_framework import permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'order', 'order_number', 'method', 'amount', 'status',
            'transaction_id', 'gateway_reference', 'card_last4',
            'card_brand', 'upi_id_masked', 'paid_at', 'created_at',
        ]


class PaymentHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = Payment.objects.select_related('order')
        if not request.user.is_staff:
            qs = qs.filter(user=request.user)
        return Response(PaymentSerializer(qs[:50], many=True).data)
