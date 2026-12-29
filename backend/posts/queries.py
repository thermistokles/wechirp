from django.db.models import Count, Prefetch

from users.models import User

from .models import Post


def get_posts():
    """Posts that aren't deleted, with everything PostSerializer needs in a few queries."""
    # The serializers only show the ids of these users
    ids_only = User.objects.only("id")
    return (
        Post.objects.filter(deleted=False)
        .annotate(comment_count=Count("comments"))
        .select_related("user")
        .prefetch_related(
            "media",
            Prefetch("likes", queryset=ids_only),
            Prefetch("user__following", queryset=ids_only),
        )
    )
