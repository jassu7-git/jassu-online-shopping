from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    ActiveCouponsView,
    AdminCouponViewSet,
    AdminDashboardStatsView,
    AdminOrderViewSet,
    AdminReturnViewSet,
    OrderViewSet,
    PlaceOrderView,
    ValidateCouponView,
)

router = DefaultRouter()
router.register(r'orders', OrderViewSet, basename='orders')
router.register(r'admin/orders', AdminOrderViewSet, basename='admin-orders')
router.register(r'admin/coupons', AdminCouponViewSet, basename='admin-coupons')
router.register(r'admin/returns', AdminReturnViewSet, basename='admin-returns')

urlpatterns = [
    path('coupons/active/', ActiveCouponsView.as_view(), name='active-coupons'),
    path('coupons/validate/', ValidateCouponView.as_view(), name='validate-coupon'),
    path('orders/place/', PlaceOrderView.as_view(), name='place-order'),
    path('admin/dashboard/', AdminDashboardStatsView.as_view(), name='admin-dashboard'),
    path('', include(router.urls)),
]
