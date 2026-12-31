from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from users.permissions import IsAdvertiser

from .feed import ads_on_screen, count_view, get_ads, is_valid_token
from .models import Ad, Company, Price
from .results import get_results
from .serializers import (
    AdSerializer,
    CompanyRegisterSerializer,
    CompanySerializer,
    FeedAdSerializer,
    PriceSerializer,
)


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


class OwnAdsMixin:
    serializer_class = AdSerializer
    permission_classes = [IsAdvertiser]

    def get_queryset(self):
        return Ad.objects.filter(
            company__user=self.request.user, deleted=False
        ).annotate(view_count=Count("views")).prefetch_related("ad_media__media")


class AdListView(OwnAdsMixin, generics.ListCreateAPIView):
    """GET/POST /api/company/promotions: the advertiser's own ads, newest first / a new one."""

    def perform_create(self, serializer):
        serializer.save(company=get_object_or_404(Company, user=self.request.user))


class AdDetailView(OwnAdsMixin, generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/company/promotions/<pk>: one of the advertiser's own ads.

    PATCH changes it, or with ?action=pause or ?action=resume stops or continues showing it.
    """

    http_method_names = ["get", "patch", "delete", "head", "options"]
    # action: (the status it needs, the new status). Never from "in review" or "rejected" to
    # "running": only an admin can do that.
    ACTIONS = {
        "pause": (Ad.Status.RUNNING, Ad.Status.PAUSED),
        "resume": (Ad.Status.PAUSED, Ad.Status.RUNNING),
    }

    def patch(self, request, *args, **kwargs):
        action = request.query_params.get("action")
        if action is None:
            return super().patch(request, *args, **kwargs)
        if action not in self.ACTIONS:
            raise ValidationError({"action": ["Must be 'pause' or 'resume'."]})

        ad = self.get_object()
        before, after = self.ACTIONS[action]
        # In one query, in case it was changed or reviewed just now
        if not Ad.objects.filter(pk=ad.pk, status=before).update(status=after):
            return Response(
                {"error": f"Only an ad that is {before.label.lower()} can do that."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(self.get_serializer(self.get_object()).data)

    def perform_destroy(self, ad):
        ad.deleted = True
        ad.save(update_fields=["deleted", "updated_at"])


class PriceListView(generics.ListAPIView):
    """GET /api/company/prices: what new ads cost for each type of company, cheapest first.

    Empty until the prices are worked out for the first time; every ad costs BASE_PRICE then.
    """

    serializer_class = PriceSerializer
    permission_classes = [IsAdvertiser]
    queryset = Price.objects.order_by("price", "-share", "company_type")


class ResultsView(APIView):
    """GET /api/company/results?days=7&promotion=<pk>: how the advertiser's own ads do.

    days: 7 or 30 (default). promotion: only one ad per day; leave it out for all together.
    """

    permission_classes = [IsAdvertiser]
    PERIODS = {"7": 7, "30": 30}

    def get(self, request):
        days = self.PERIODS.get(request.query_params.get("days", "30"))
        if days is None:
            raise ValidationError({"days": ["Must be 7 or 30."]})
        company = get_object_or_404(Company, user=request.user)
        ad = None
        if "promotion" in request.query_params:
            pk = request.query_params["promotion"]
            if not pk.isdecimal():
                raise ValidationError({"promotion": ["Must be the id of an ad."]})
            ad = get_object_or_404(company.ads.filter(deleted=False), pk=pk)
        return Response(get_results(company, days, ad))


class FeedAdListView(generics.ListAPIView):
    """GET /api/promotions: the ads to show between the posts, for the logged-in member."""

    serializer_class = FeedAdSerializer

    def get_queryset(self):
        return get_ads(self.request.user)


class FeedAdView(APIView):
    """PATCH /api/promotions/<pk>?action=...: what the logged-in member did with an ad.

    like, unlike, seen or opened. The last two need the ad's token: { "token" }.
    Doing the same again changes nothing.
    """

    def patch(self, request, pk):
        action = request.query_params.get("action")
        ad = get_object_or_404(ads_on_screen(), pk=pk)

        if action == "like":
            ad.likes.add(request.user)
        elif action == "unlike":
            ad.likes.remove(request.user)
        elif action in ("seen", "opened"):
            if not is_valid_token(str(request.data.get("token")), ad, request.user):
                raise ValidationError({"token": ["This token is wrong or too old."]})
            count_view(ad, request.user, opened=action == "opened")
        else:
            raise ValidationError({"action": ["Must be 'like', 'unlike', 'seen' or 'opened'."]})
        return Response(status=status.HTTP_204_NO_CONTENT)
