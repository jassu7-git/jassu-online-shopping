from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_root(request):
    return JsonResponse({
        'status': 'ok',
        'app': 'Jassu Online Shopping API',
        'message': 'Backend API is running. Open the React storefront in your browser.',
        'storefront_url': settings.FRONTEND_URL,
        'endpoints': {
            'health': '/api/health/',
            'products': '/api/products/',
            'categories': '/api/categories/',
            'django_admin': '/admin/',
        },
    })


def health_check(request):
    return JsonResponse({'status': 'ok', 'app': 'Jassu Online Shopping API'})


urlpatterns = [
    path('', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/health/', health_check, name='api-health'),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('products.urls')),
    path('api/cart/', include('cart.urls')),
    path('api/wishlist/', include('wishlist.urls')),
    path('api/', include('orders.urls')),
    path('api/payments/', include('payments.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
