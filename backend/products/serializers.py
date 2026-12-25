from rest_framework import serializers
from .models import (
    Brand,
    Category,
    ContactMessage,
    NewsletterSubscriber,
    Product,
    ProductImage,
    ProductReview,
)


def build_media_url(request, file_field, fallback_url=''):
    if file_field:
        return request.build_absolute_uri(file_field.url) if request else file_field.url
    return fallback_url or ''


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)
    image_src = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'slug', 'description', 'image', 'image_url',
            'image_src', 'icon', 'display_order', 'is_active', 'product_count',
        ]
        extra_kwargs = {'image': {'write_only': True, 'required': False}}

    def get_image_src(self, obj):
        return build_media_url(self.context.get('request'), obj.image, obj.image_url)


class BrandSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'description', 'logo', 'logo_url', 'is_featured', 'product_count']
        extra_kwargs = {'logo': {'write_only': True, 'required': False}}

    def get_logo_url(self, obj):
        return build_media_url(self.context.get('request'), obj.logo)


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'image_url', 'url', 'alt_text', 'is_primary', 'display_order']
        extra_kwargs = {'image': {'write_only': True, 'required': False}}

    def get_url(self, obj):
        return build_media_url(self.context.get('request'), obj.image, obj.image_url)


class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = ProductReview
        fields = [
            'id', 'product', 'user_id', 'user_name', 'rating',
            'title', 'comment', 'is_verified_purchase', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'product', 'user_id', 'user_name', 'is_verified_purchase', 'created_at', 'updated_at']

    def get_user_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.username


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True)
    primary_image = serializers.SerializerMethodField()
    images = ProductImageSerializer(many=True, read_only=True)
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'product_code', 'name', 'slug', 'category', 'category_name',
            'category_slug', 'brand', 'brand_name', 'original_price',
            'discount_percentage', 'selling_price', 'stock', 'in_stock',
            'available_sizes', 'available_colors', 'rating_avg', 'review_count',
            'sold_count', 'is_trending', 'is_best_seller', 'is_new_arrival',
            'is_recommended', 'is_todays_deal', 'deal_ends_at', 'is_active',
            'primary_image', 'images', 'created_at',
        ]

    def get_primary_image(self, obj):
        request = self.context.get('request')
        imgs = list(obj.images.all())
        if not imgs:
            return ''
        primary = next((i for i in imgs if i.is_primary), imgs[0])
        return build_media_url(request, primary.image, primary.image_url)

    def get_in_stock(self, obj):
        return obj.stock > 0


class ProductDetailSerializer(ProductListSerializer):
    reviews = ProductReviewSerializer(many=True, read_only=True)
    category_obj = CategorySerializer(source='category', read_only=True)
    brand_obj = BrandSerializer(source='brand', read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            'description', 'highlights', 'specifications',
            'reviews', 'category_obj', 'brand_obj', 'updated_at',
        ]


class ProductWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'id', 'product_code', 'name', 'slug', 'description', 'highlights',
            'specifications', 'category', 'brand', 'original_price',
            'discount_percentage', 'selling_price', 'stock', 'available_sizes',
            'available_colors', 'is_trending', 'is_best_seller', 'is_new_arrival',
            'is_recommended', 'is_todays_deal', 'deal_ends_at', 'is_active',
        ]
        read_only_fields = ['id', 'selling_price']


class NewsletterSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ['id', 'email', 'subscribed_at']
        read_only_fields = ['id', 'subscribed_at']


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'phone', 'subject', 'message', 'is_resolved', 'created_at']
        read_only_fields = ['id', 'is_resolved', 'created_at']
