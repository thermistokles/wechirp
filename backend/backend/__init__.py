# Loaded with Django, so that tasks can be sent from the views
from .celery import app as celery_app

__all__ = ("celery_app",)
