import uuid
from django.conf import settings
from django.db import models
from orders.models import Order


class Payment(models.Model):
    METHOD_CHOICES = [
        ('cod', 'Cash on Delivery'),
        ('upi', 'UPI'),
        ('card', 'Credit / Debit Card'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]

    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='payment')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='payments')
    method = models.CharField(max_length=20, choices=METHOD_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    transaction_id = models.CharField(max_length=64, unique=True, db_index=True)
    gateway_reference = models.CharField(max_length=100, blank=True, default='JASSU_SANDBOX_GATEWAY')
    # Only masked/non-sensitive metadata is EVER persisted. Full card numbers and CVV are never stored.
    card_last4 = models.CharField(max_length=4, blank=True, default='')
    card_brand = models.CharField(max_length=32, blank=True, default='')
    upi_id_masked = models.CharField(max_length=80, blank=True, default='')
    gateway_response = models.JSONField(default=dict, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']

    @staticmethod
    def generate_transaction_id(method='TXN'):
        return f"TXN-{method.upper()}-{uuid.uuid4().hex[:10].upper()}"

    def __str__(self):
        return f"{self.transaction_id} ({self.method} - {self.status})"
