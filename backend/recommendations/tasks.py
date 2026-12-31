from celery import shared_task

from . import similar_posts


@shared_task
def update_similar_posts():
    similar_posts.update_similar_posts()
