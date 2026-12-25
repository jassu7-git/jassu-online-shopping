from decimal import Decimal
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from orders.models import OrderItem
from .models import (
    Brand,
    Category,
    ContactMessage,
    NewsletterSubscriber,
    Product,
    ProductImage,
    ProductReview,
    RecentlyViewed,
)
from .serializers import (
    BrandSerializer,
    CategorySerializer,
    ContactMessageSerializer,
    NewsletterSubscriberSerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductListSerializer,
    ProductReviewSerializer,
    ProductWriteSerializer,
)


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        qs = Category.objects.annotate(
            product_count=Count('products', filter=Q(products__is_active=True))
        )
        if not (self.request.user and self.request.user.is_staff):
            qs = qs.filter(is_active=True)
        return qs.order_by('display_order', 'name')


class BrandViewSet(viewsets.ModelViewSet):
    serializer_class = BrandSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        return Brand.objects.annotate(
            product_count=Count('products', filter=Q(products__is_active=True))
        ).order_by('name')


class ProductViewSet(viewsets.ModelViewSet):
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'suggestions', 'related', 'recommendations', 'homepage', 'reviews_public'):
            return [permissions.AllowAny()]
        if self.action in ('add_review', 'recently_viewed'):
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProductDetailSerializer
        if self.action in ('create', 'update', 'partial_update'):
            return ProductWriteSerializer
        return ProductListSerializer

    def get_queryset(self):
        qs = (
            Product.objects.select_related('category', 'brand')
            .prefetch_related('images', 'reviews__user')
        )
        include_inactive = self.request.query_params.get('include_inactive', '').lower() == 'true'
        if not (self.request.user and self.request.user.is_staff and (include_inactive or self.action in ('update', 'partial_update', 'destroy', 'upload_image', 'delete_image'))):
            qs = qs.filter(is_active=True)

        params = self.request.query_params

        search = params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(brand__name__icontains=search)
                | Q(category__name__icontains=search)
                | Q(product_code__icontains=search)
            )

        category = params.get('category', '').strip()
        if category:
            if category.isdigit():
                qs = qs.filter(category_id=int(category))
            else:
                slugs = [s.strip() for s in category.split(',') if s.strip()]
                qs = qs.filter(Q(category__slug__in=slugs) | Q(category__name__iexact=category))

        brand = params.get('brand', '').strip()
        if brand:
            if brand.isdigit():
                qs = qs.filter(brand_id=int(brand))
            else:
                brands = [b.strip() for b in brand.split(',') if b.strip()]
                qs = qs.filter(Q(brand__slug__in=brands) | Q(brand__name__in=brands))

        min_price = params.get('min_price')
        if min_price:
            try:
                qs = qs.filter(selling_price__gte=Decimal(min_price))
            except Exception:
                pass

        max_price = params.get('max_price')
        if max_price:
            try:
                qs = qs.filter(selling_price__lte=Decimal(max_price))
            except Exception:
                pass

        min_discount = params.get('min_discount')
        if min_discount:
            try:
                qs = qs.filter(discount_percentage__gte=Decimal(min_discount))
            except Exception:
                pass

        min_rating = params.get('min_rating')
        if min_rating:
            try:
                qs = qs.filter(rating_avg__gte=Decimal(min_rating))
            except Exception:
                pass

        if params.get('in_stock', '').lower() == 'true':
            qs = qs.filter(stock__gt=0)

        for flag in ('trending', 'best_seller', 'new_arrival', 'recommended', 'todays_deal'):
            val = params.get(flag)
            if val and val.lower() == 'true':
                qs = qs.filter(**{f'is_{flag}': True})

        sort_map = {
            'price_asc': 'selling_price',
            'price_desc': '-selling_price',
            'popularity': '-sold_count',
            'rating': '-rating_avg',
            'newest': '-created_at',
            'discount': '-discount_percentage',
        }
        sort_key = params.get('sort', 'popularity')
        qs = qs.order_by(sort_map.get(sort_key, '-sold_count'), '-id')
        return qs

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.is_authenticated:
            RecentlyViewed.objects.update_or_create(
                user=request.user,
                product=instance,
                defaults={},
            )
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def homepage(self, request):
        base = Product.objects.filter(is_active=True).select_related('category', 'brand').prefetch_related('images')
        ctx = {'request': request}
        categories = Category.objects.filter(is_active=True).annotate(
            product_count=Count('products', filter=Q(products__is_active=True))
        ).order_by('display_order', 'name')
        top_reviews = ProductReview.objects.select_related('user', 'product').filter(rating__gte=4).order_by('-created_at')[:6]
        reviews_payload = [
            {
                'id': r.id,
                'user_name': f"{r.user.first_name} {r.user.last_name}".strip() or r.user.username,
                'product_id': r.product_id,
                'product_name': r.product.name,
                'rating': r.rating,
                'title': r.title,
                'comment': r.comment,
                'is_verified_purchase': r.is_verified_purchase,
                'created_at': r.created_at,
            }
            for r in top_reviews
        ]
        return Response(
            {
                'categories': CategorySerializer(categories, many=True, context=ctx).data,
                'trending': ProductListSerializer(base.filter(is_trending=True).order_by('-sold_count')[:8], many=True, context=ctx).data,
                'best_sellers': ProductListSerializer(base.filter(is_best_seller=True).order_by('-sold_count')[:8], many=True, context=ctx).data,
                'new_arrivals': ProductListSerializer(base.filter(is_new_arrival=True).order_by('-created_at')[:8], many=True, context=ctx).data,
                'recommended': ProductListSerializer(base.filter(is_recommended=True).order_by('-rating_avg')[:8], many=True, context=ctx).data,
                'todays_deals': ProductListSerializer(base.filter(is_todays_deal=True).order_by('-discount_percentage')[:8], many=True, context=ctx).data,
                'special_discounts': ProductListSerializer(base.filter(discount_percentage__gte=25).order_by('-discount_percentage')[:8], many=True, context=ctx).data,
                'customer_reviews': reviews_payload,
            }
        )

    @action(detail=False, methods=['get'])
    def suggestions(self, request):
        q = request.query_params.get('q', '').strip()
        if len(q) < 1:
            return Response({'products': [], 'categories': [], 'brands': []})
        prods = (
            Product.objects.filter(is_active=True)
            .filter(Q(name__icontains=q) | Q(brand__name__icontains=q) | Q(category__name__icontains=q))
            .select_related('category', 'brand')
            .prefetch_related('images')[:6]
        )
        cats = Category.objects.filter(is_active=True, name__icontains=q)[:4]
        brands = Brand.objects.filter(name__icontains=q)[:4]
        return Response(
            {
                'products': [
                    {
                        'id': p.id,
                        'name': p.name,
                        'brand': p.brand.name,
                        'category': p.category.name,
                        'selling_price': str(p.selling_price),
                        'image': ProductListSerializer(p, context={'request': request}).data['primary_image'],
                    }
                    for p in prods
                ],
                'categories': [{'id': c.id, 'name': c.name, 'slug': c.slug} for c in cats],
                'brands': [{'id': b.id, 'name': b.name, 'slug': b.slug} for b in brands],
            }
        )

    @action(detail=True, methods=['get'])
    def related(self, request, pk=None):
        product = self.get_object()
        qs = (
            Product.objects.filter(is_active=True, category=product.category)
            .exclude(pk=product.pk)
            .select_related('category', 'brand')
            .prefetch_related('images')
            .order_by('-rating_avg', '-sold_count')[:8]
        )
        return Response(ProductListSerializer(qs, many=True, context={'request': request}).data)

    @action(detail=False, methods=['get'])
    def recommendations(self, request):
        qs = Product.objects.filter(is_active=True).select_related('category', 'brand').prefetch_related('images')
        if request.user.is_authenticated:
            recent_cats = list(
                RecentlyViewed.objects.filter(user=request.user)
                .values_list('product__category_id', flat=True)[:5]
            )
            if recent_cats:
                qs = qs.filter(category_id__in=recent_cats)
        qs = qs.order_by('-rating_avg', '-sold_count')[:8]
        return Response(ProductListSerializer(qs, many=True, context={'request': request}).data)

    @action(detail=False, methods=['get'])
    def recently_viewed(self, request):
        rv = (
            RecentlyViewed.objects.filter(user=request.user, product__is_active=True)
            .select_related('product__category', 'product__brand')
            .prefetch_related('product__images')[:10]
        )
        prods = [item.product for item in rv]
        return Response(ProductListSerializer(prods, many=True, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def add_review(self, request, pk=None):
        product = self.get_object()
        rating = request.data.get('rating')
        title = (request.data.get('title') or '').strip()
        comment = (request.data.get('comment') or '').strip()
        if not rating or not title or not comment:
            return Response(
                {'detail': 'Rating, title, and review comment are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            rating = int(rating)
            if not (1 <= rating <= 5):
                raise ValueError
        except ValueError:
            return Response({'detail': 'Rating must be between 1 and 5.'}, status=status.HTTP_400_BAD_REQUEST)

        verified = OrderItem.objects.filter(
            order__user=request.user,
            order__status='delivered',
            product=product,
        ).exists()

        review, created = ProductReview.objects.update_or_create(
            product=product,
            user=request.user,
            defaults={
                'rating': rating,
                'title': title,
                'comment': comment,
                'is_verified_purchase': verified,
            },
        )
        product.recalculate_rating()
        return Response(
            {
                'message': 'Thank you for your review!' if created else 'Your review has been updated.',
                'review': ProductReviewSerializer(review).data,
                'rating_avg': str(product.rating_avg),
                'review_count': product.review_count,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser, FormParser, JSONParser])
    def upload_image(self, request, pk=None):
        product = self.get_object()
        image_file = request.FILES.get('image')
        image_url = (request.data.get('image_url') or '').strip()
        is_primary = str(request.data.get('is_primary', 'false')).lower() == 'true'
        alt_text = (request.data.get('alt_text') or product.name).strip()

        if not image_file and not image_url:
            return Response({'detail': 'Provide either an image file or image_url.'}, status=status.HTTP_400_BAD_REQUEST)

        if not product.images.exists():
            is_primary = True

        img = ProductImage.objects.create(
            product=product,
            image=image_file,
            image_url=image_url,
            alt_text=alt_text,
            is_primary=is_primary,
        )
        return Response(ProductImageSerializer(img, context={'request': request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path=r'images/(?P<image_id>\d+)')
    def delete_image(self, request, pk=None, image_id=None):
        product = self.get_object()
        img = get_object_or_404(ProductImage, pk=image_id, product=product)
        was_primary = img.is_primary
        img.delete()
        if was_primary:
            next_img = product.images.first()
            if next_img:
                next_img.is_primary = True
                next_img.save(update_fields=['is_primary'])
        return Response({'message': 'Image deleted.'})


class NewsletterSubscribeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        if not email or '@' not in email:
            return Response({'detail': 'Please enter a valid email address.'}, status=status.HTTP_400_BAD_REQUEST)
        sub, created = NewsletterSubscriber.objects.get_or_create(email=email, defaults={'is_active': True})
        if not created and not sub.is_active:
            sub.is_active = True
            sub.save(update_fields=['is_active'])
        return Response(
            {
                'message': 'Subscribed to Jassu exclusive offers and flash deals!' if created else 'You are already subscribed to our newsletter.',
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ContactMessageView(generics.CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]
