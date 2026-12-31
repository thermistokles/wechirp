from django.urls import path

from .views import PostRecommendationsView, UserRecommendationsView

urlpatterns = [
    path('recommendations/posts', PostRecommendationsView.as_view()),
    path('recommendations/users', UserRecommendationsView.as_view()),
]
