from django.contrib import admin
from .models import Brand, Category, ContactMessage, NewsletterSubscriber, Product, ProductImage, ProductReview

admin.site.register(Category)
admin.site.register(Brand)
admin.site.register(Product)
admin.site.register(ProductImage)
admin.site.register(ProductReview)
admin.site.register(NewsletterSubscriber)
admin.site.register(ContactMessage)
