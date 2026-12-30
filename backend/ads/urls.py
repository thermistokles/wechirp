from django.urls import path

from .views import CompanyRegisterView, CompanyView

# No "ads" or "advertiser" in the addresses: ad blockers would block the requests
urlpatterns = [
    path('company/', CompanyView.as_view()),
    path('company/register/', CompanyRegisterView.as_view()),
]
