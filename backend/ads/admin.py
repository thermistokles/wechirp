from django.contrib import admin

from .models import Company


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("name", "company_type", "user", "created_at")
    list_filter = ("company_type",)
    search_fields = ("name", "user__username", "user__email")
    raw_id_fields = ("user",)
