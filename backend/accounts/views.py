import secrets
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.core.mail import send_mail
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Address, UserProfile
from .serializers import (
    AddressSerializer,
    AdminCustomerSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UpdateProfileSerializer,
    UserSerializer,
)

User = get_user_model()


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = get_tokens_for_user(user)
        return Response(
            {
                'message': 'Account created successfully! Welcome to Jassu Online Shopping.',
                'user': UserSerializer(user, context={'request': request}).data,
                'tokens': tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = (request.data.get('email') or request.data.get('username') or '').strip()
        password = request.data.get('password') or ''

        if not identifier or not password:
            return Response(
                {'detail': 'Please provide both email/username and password.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user_obj = User.objects.filter(Q(email__iexact=identifier) | Q(username__iexact=identifier)).first()
        if not user_obj:
            return Response({'detail': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user_obj.is_active:
            return Response(
                {'detail': 'Your account has been suspended. Please contact support.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = authenticate(request, username=user_obj.username, password=password)
        if not user:
            return Response({'detail': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

        UserProfile.objects.get_or_create(user=user)
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        tokens = get_tokens_for_user(user)
        return Response(
            {
                'message': 'Signed in successfully.',
                'user': UserSerializer(user, context={'request': request}).data,
                'tokens': tokens,
            }
        )


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({'message': 'Logged out successfully.'})


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        UserProfile.objects.get_or_create(user=request.user)
        return Response(UserSerializer(request.user, context={'request': request}).data)

    def put(self, request):
        return self._update(request)

    def patch(self, request):
        return self._update(request)

    def _update(self, request):
        serializer = UpdateProfileSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user
        profile, _ = UserProfile.objects.get_or_create(user=user)

        if 'first_name' in data:
            user.first_name = data['first_name'].strip()
        if 'last_name' in data:
            user.last_name = data['last_name'].strip()
        user.save(update_fields=['first_name', 'last_name'])

        for field in ('phone', 'gender', 'date_of_birth', 'newsletter_opt_in'):
            if field in data:
                setattr(profile, field, data[field])
        if 'avatar' in request.FILES:
            profile.avatar = request.FILES['avatar']
        profile.save()

        return Response(
            {
                'message': 'Profile updated successfully.',
                'user': UserSerializer(user, context={'request': request}).data,
            }
        )


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data['current_password']):
            return Response({'current_password': ['Current password is incorrect.']}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        tokens = get_tokens_for_user(request.user)
        return Response({'message': 'Password updated successfully.', 'tokens': tokens})


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        response_data = {
            'message': 'If an account exists with that email, a password reset link has been generated.',
        }
        if user:
            profile, _ = UserProfile.objects.get_or_create(user=user)
            token = secrets.token_urlsafe(32)
            profile.reset_token = token
            profile.reset_token_expires = timezone.now() + timedelta(hours=1)
            profile.save(update_fields=['reset_token', 'reset_token_expires'])
            reset_link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
            try:
                send_mail(
                    subject='Reset your Jassu Online Shopping password',
                    message=f'Use this link within 1 hour to reset your password:\n{reset_link}',
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception:
                pass
            if settings.DEBUG:
                response_data['sandbox_reset_token'] = token
                response_data['sandbox_reset_url'] = reset_link
        return Response(response_data)


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token = serializer.validated_data['token'].strip()
        profile = UserProfile.objects.select_related('user').filter(reset_token=token).first()
        if not profile or not profile.reset_token_expires or timezone.now() > profile.reset_token_expires:
            return Response({'detail': 'Invalid or expired password reset token.'}, status=status.HTTP_400_BAD_REQUEST)

        user = profile.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        profile.reset_token = None
        profile.reset_token_expires = None
        profile.save(update_fields=['reset_token', 'reset_token_expires'])
        return Response({'message': 'Password has been reset successfully. You can now log in.'})


class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        is_first = not Address.objects.filter(user=self.request.user).exists()
        serializer.save(
            user=self.request.user,
            is_default=True if is_first else serializer.validated_data.get('is_default', False),
        )

    @action(detail=True, methods=['post'])
    def set_default(self, request, pk=None):
        address = self.get_object()
        address.is_default = True
        address.save()
        return Response(AddressSerializer(address).data)


class AdminCustomerViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AdminCustomerSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        qs = (
            User.objects.select_related('profile')
            .annotate(
                order_count=Count('orders', distinct=True),
                total_spent=Coalesce(
                    Sum('orders__final_total', filter=~Q(orders__status='cancelled')),
                    Decimal('0.00'),
                ),
            )
            .order_by('-date_joined')
        )
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
            )
        return qs

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        customer = self.get_object()
        if customer == request.user:
            return Response({'detail': 'You cannot deactivate your own admin account.'}, status=status.HTTP_400_BAD_REQUEST)
        customer.is_active = not customer.is_active
        customer.save(update_fields=['is_active'])
        return Response(
            {
                'message': f"Account {'activated' if customer.is_active else 'deactivated'}.",
                'is_active': customer.is_active,
            }
        )

    @action(detail=True, methods=['post'])
    def toggle_staff(self, request, pk=None):
        customer = self.get_object()
        if customer == request.user:
            return Response({'detail': 'You cannot modify your own staff privileges.'}, status=status.HTTP_400_BAD_REQUEST)
        customer.is_staff = not customer.is_staff
        customer.save(update_fields=['is_staff'])
        return Response(
            {
                'message': f"Admin privilege {'granted' if customer.is_staff else 'revoked'}.",
                'is_staff': customer.is_staff,
            }
        )
