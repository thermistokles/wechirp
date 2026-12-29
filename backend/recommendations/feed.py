"""Saves each user's ranked "For you" feed for a while.

Scores change all the time. Ranking again for each page would repeat or skip posts, so
the ranked ids are saved, and the pages are parts of that list.
"""

import logging
import time

from django.core.cache import caches
from redis.exceptions import RedisError

from .posts import recommend_posts

logger = logging.getLogger(__name__)

# A first page gets a new ranking after this many seconds. Before that it's the same one,
# so reloading the list (e.g. after going back to it) doesn't move the posts around.
FRESH_FOR = 15 * 60
# Someone who is still scrolling keeps the old ranking, up to this long after the last page
KEEP_FOR = 60 * 60


def get_feed(user, first_page):
    """The ids of the posts for `user`, best first."""
    cache, key = caches["feeds"], str(user.pk)
    try:
        saved = cache.get(key)
        if saved and (not first_page or time.time() - saved["ranked_at"] < FRESH_FOR):
            cache.touch(key, KEEP_FOR)
            return saved["ids"]
    except RedisError:
        logger.warning("Could not read a saved feed", exc_info=True)

    ids = recommend_posts(user)
    # An empty feed isn't saved, so the first post shows up at once
    if ids:
        try:
            cache.set(key, {"ids": ids, "ranked_at": time.time()}, KEEP_FOR)
        except RedisError:
            # The feed still works, but the next page may repeat or skip some posts
            logger.warning("Could not save a feed", exc_info=True)
    return ids
