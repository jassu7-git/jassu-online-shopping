from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    BrandViewSet,
    CategoryViewSet,
    ContactMessageView,
    NewsletterSubscribeView,
    ProductViewSet,
)

router = DefaultRouter()
router.register(r'categories', CategoryViewSet, basename='categories')
router.register(r'brands', BrandViewSet, basename='brands')
router.register(r'products', ProductViewSet, basename='products')

urlpatterns = [
    path('newsletter/subscribe/', NewsletterSubscribeView.as_view(), name='newsletter-subscribe'),
    path('contact/', ContactMessageView.as_view(), name='contact-message'),
    path('', include(router.urls)),
]
