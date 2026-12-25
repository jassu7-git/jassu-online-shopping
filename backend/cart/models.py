from django.conf import settings
from django.db import models
from products.models import Product


class Cart(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'cart'

    def __str__(self):
        return f"Cart({self.user.username})"


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='cart_items')
    quantity = models.PositiveIntegerField(default=1)
    selected_size = models.CharField(max_length=40, blank=True, default='')
    selected_color = models.CharField(max_length=60, blank=True, default='')
    added_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'cart_items'
        ordering = ['-added_at']
        constraints = [
            models.UniqueConstraint(
                fields=['cart', 'product', 'selected_size', 'selected_color'],
                name='unique_cart_product_variant',
            ),
        ]

    @property
    def line_total(self):
        return self.product.selling_price * self.quantity

    @property
    def line_mrp(self):
        return self.product.original_price * self.quantity

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"
