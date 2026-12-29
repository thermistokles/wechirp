from django.urls import path

from .views import UserRecommendationsView

urlpatterns = [
    path('recommendations/users', UserRecommendationsView.as_view()),
]
