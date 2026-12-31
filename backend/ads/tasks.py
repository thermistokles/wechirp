from celery import shared_task

from . import prices


@shared_task
def update_prices():
    prices.update_old_prices()
