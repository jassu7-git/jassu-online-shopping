from django.urls import path
from .views import (
    WishlistListView,
    WishlistMoveToCartView,
    WishlistRemoveView,
    WishlistToggleView,
)

urlpatterns = [
    path('', WishlistListView.as_view(), name='wishlist-list'),
    path('toggle/', WishlistToggleView.as_view(), name='wishlist-toggle'),
    path('<int:product_id>/', WishlistRemoveView.as_view(), name='wishlist-remove'),
    path('<int:product_id>/move-to-cart/', WishlistMoveToCartView.as_view(), name='wishlist-move-to-cart'),
]
