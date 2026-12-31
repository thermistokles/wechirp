from django.urls import path

from .views import (
    AdDetailView,
    AdListView,
    CompanyRegisterView,
    CompanyView,
    FeedAdListView,
    FeedAdView,
    PriceListView,
    ResultsView,
)

# No "ads" or "advertiser" in the addresses: ad blockers would block the requests
urlpatterns = [
    path('company/', CompanyView.as_view()),
    path('company/register/', CompanyRegisterView.as_view()),
    path('company/promotions', AdListView.as_view()),
    path('company/promotions/<int:pk>', AdDetailView.as_view()),
    path('company/prices', PriceListView.as_view()),
    # Not "stats" or "analytics", for the same reason
    path('company/results', ResultsView.as_view()),
    # For members
    path('promotions', FeedAdListView.as_view()),
    path('promotions/<int:pk>', FeedAdView.as_view()),
]
