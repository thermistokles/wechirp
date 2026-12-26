from django.contrib.auth.views import LogoutView
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AvatarView,
    CurrentUserView,
    PasswordChangeView,
    MyTokenObtainPairView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    UserDetailView,
    UserView,
)

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path("token/", MyTokenObtainPairView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("password-reset/", PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", PasswordResetConfirmView.as_view()),
    path("logout", LogoutView.as_view()),
    path('users', UserView.as_view()),
    path('user/me/', CurrentUserView.as_view(), name='current-user'),
    path('user/me/avatar/', AvatarView.as_view()),
    path('password/change/', PasswordChangeView.as_view()),
    path('user/<int:pk>/', UserDetailView.as_view(), name='user-detail'),
]
