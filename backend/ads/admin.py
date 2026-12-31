from django import forms
from django.contrib import admin
from django.utils.html import format_html, format_html_join

from posts.models import Media

from .models import Ad, Company


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("name", "company_type", "user", "created_at")
    list_filter = ("company_type",)
    search_fields = ("name", "user__username", "user__email")
    raw_id_fields = ("user",)


class AdReviewForm(forms.ModelForm):
    # The version on the page, to notice changes the admin hasn't seen
    version = forms.CharField(widget=forms.HiddenInput)

    class Meta:
        model = Ad
        fields = ("status", "review_note")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["version"].initial = self.instance.updated_at.isoformat()

    def clean(self):
        data = super().clean()
        # Locked until the review is saved (the admin runs in a transaction)
        current = Ad.objects.select_for_update().get(pk=self.instance.pk)
        if data.get("version") != current.updated_at.isoformat():
            raise forms.ValidationError(
                "The advertiser has just changed this ad. Open it again and review the new version."
            )
        if data.get("status") == Ad.Status.REJECTED and not data.get("review_note"):
            self.add_error("review_note", "Tell the advertiser what is wrong.")
        return data


@admin.register(Ad)
class AdAdmin(admin.ModelAdmin):
    """Where admins review ads: open one and set its status. No bulk action, so each is seen."""

    form = AdReviewForm
    list_display = ("text", "company", "status", "link", "budget", "updated_at", "deleted")
    list_filter = ("status", "deleted", "company__company_type")
    list_select_related = ("company",)
    search_fields = ("text", "link", "company__name")
    fields = (
        "company", "company_type", "text", "open_link", "photos_and_video", "budget", "price",
        "status", "review_note", "version", "deleted", "created_at", "updated_at",
    )
    readonly_fields = (
        "company", "company_type", "text", "open_link", "photos_and_video", "budget", "price",
        "deleted", "created_at", "updated_at",
    )

    def has_add_permission(self, request):
        return False

    @admin.display(description="Company type")
    def company_type(self, ad):
        # It decides the price, so check that it's true
        return ad.company.get_company_type_display()

    @admin.display(description="Link")
    def open_link(self, ad):
        return format_html(
            '<a href="{0}" target="_blank" rel="noopener noreferrer">{0}</a>', ad.link
        )

    @admin.display(description="Photos and video")
    def photos_and_video(self, ad):
        previews = [
            (item.file.url, item.poster.url if item.kind == Media.Kind.VIDEO else item.file.url)
            for item in ad.media
        ]
        return format_html_join(
            " ",
            '<a href="{}" target="_blank"><img src="{}" alt="Open" style="height: 160px"></a>',
            previews,
        ) or "None"
