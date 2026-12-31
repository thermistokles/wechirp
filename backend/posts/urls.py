from django.urls import path

from .views import PostView, CommentView, MediaDetailView, MediaView

urlpatterns = [
    path('post', PostView.as_view()),
    path('comment', CommentView.as_view()),
    path('media', MediaView.as_view()),
    path('media/<int:pk>', MediaDetailView.as_view()),
]
