"""Background jobs. Run the worker with `celery -A backend worker --beat`."""

import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")

app = Celery("backend")
# Reads the CELERY_* settings, and finds the jobs in each app's tasks.py
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
