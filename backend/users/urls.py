from django.contrib.auth.views import LogoutView
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import UserView, RegisterView, MyTokenObtainPairView

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path("token/", MyTokenObtainPairView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("logout", LogoutView.as_view()),
    path('users', UserView.as_view()),
    path('user/<int:pk>/', UserView.as_view(), name='user-detail'),
]
