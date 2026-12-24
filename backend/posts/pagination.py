from rest_framework.pagination import CursorPagination


class PostCursorPagination(CursorPagination):
    """Newest posts first, a page at a time.

    A cursor marks a position in the list rather than a page number, so posts
    written while someone scrolls don't shift the next page or repeat posts.
    The response is {"next": <url or null>, "previous": <url or null>, "results": [...]}.
    """

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50
    # The id breaks ties between posts created at the same moment
    ordering = ("-created_at", "-id")
