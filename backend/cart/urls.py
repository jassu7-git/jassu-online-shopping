from django.urls import path
from .views import CartAddView, CartClearView, CartDetailView, CartItemUpdateView

urlpatterns = [
    path('', CartDetailView.as_view(), name='cart-detail'),
    path('add/', CartAddView.as_view(), name='cart-add'),
    path('items/<int:item_id>/', CartItemUpdateView.as_view(), name='cart-item-update'),
    path('clear/', CartClearView.as_view(), name='cart-clear'),
]
