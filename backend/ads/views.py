from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import AllowAny

from users.permissions import IsAdvertiser

from .models import Company
from .serializers import CompanyRegisterSerializer, CompanySerializer


class CompanyRegisterView(generics.CreateAPIView):
    """POST /api/company/register/: creates an advertiser account and its company."""

    serializer_class = CompanyRegisterSerializer
    # Open, and ignores tokens, like the normal registration
    permission_classes = [AllowAny]
    authentication_classes = []


class CompanyView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/company/: the logged-in advertiser's own company."""

    serializer_class = CompanySerializer
    permission_classes = [IsAdvertiser]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return get_object_or_404(Company, user=self.request.user)
