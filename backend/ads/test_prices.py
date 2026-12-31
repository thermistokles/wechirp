from datetime import timedelta
from decimal import Decimal
from io import StringIO
from threading import Barrier, Thread
from unittest import skipUnless

from django.core.management import call_command
from django.db import connection
from django.test import SimpleTestCase, TransactionTestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from posts.models import Post
from users.models import User

from .feed import count_view, make_token
from .models import Ad, AdView, Company, Price
from .prices import calculate_price, get_price, update_old_prices, update_prices
from .tests import make_advertiser
from .topics import WORDS, get_topics

Type = Company.Type


class TopicTests(SimpleTestCase):
    def test_words_and_hashtags(self):
        for content, topics in (
            ("<p>My new Telescope!</p>", {Type.SCIENCE}),
            ("<p>#SciArt of a bird</p>", {Type.SCIENCE, Type.NATURE}),
            ("<p>one</p><p>tulips</p>", {Type.GARDEN}),
            ("<p>R&amp;D</p>", set()),
            ("<p>a scarf, a cart and the author</p>", set()),
            ('<p><a href="https://music.example">look</a> https://a.example/music</p>', set()),
            ("", set()),
        ):
            with self.subTest(content):
                self.assertEqual(get_topics(content), topics)

    def test_every_company_type_has_words(self):
        self.assertEqual(set(WORDS), set(Type) - {Type.OTHER})


class PriceTests(APITestCase):
    url = "/api/company/prices"

    def setUp(self):
        self.bob = User.objects.create_user("bob", "bob@example.com", "s3cret-pass")

    def post(self, *contents, **changes):
        for content in contents:
            post = Post.objects.create(user=self.bob, content=content)
            Post.objects.filter(pk=post.pk).update(**changes)

    def test_popular_topics_are_cheaper(self):
        average = 1 / len(WORDS)
        self.assertEqual(calculate_price(average), Decimal("5.00"))
        self.assertEqual(calculate_price(average * 2), Decimal("3.54"))
        self.assertEqual(calculate_price(average / 2), Decimal("7.07"))
        for share, price in ((1, "2.50"), (0.0001, "10.00"), (0, "10.00")):
            self.assertEqual(calculate_price(share), Decimal(price))

    def test_counts_the_latest_posts(self):
        self.post("science", "physics", "a garden", "hello")
        self.post("football", deleted=True)
        self.post("football", created_at=timezone.now() - timedelta(days=91))
        update_prices()

        shares = dict(Price.objects.values_list("company_type", "share"))
        self.assertEqual(set(shares), set(Type.values))
        self.assertAlmostEqual(shares["science"], 2 / 3)
        self.assertAlmostEqual(shares["garden"], 1 / 3)
        self.assertEqual(shares["sport"], 0)
        self.assertIsNone(shares["other"])
        self.assertEqual(get_price("science"), Decimal("2.50"))
        self.assertEqual(get_price("sport"), Decimal("10.00"))
        self.assertEqual(get_price("other"), Decimal("5.00"))

    def test_average_price_when_nothing_is_known(self):
        self.assertEqual(get_price("science"), Decimal("5.00"))
        update_prices()
        self.assertEqual(set(Price.objects.values_list("price", flat=True)), {Decimal("5.00")})

    def test_updates_once_a_week(self):
        self.assertTrue(update_old_prices())
        self.assertFalse(update_old_prices())
        Price.objects.update(updated_at=timezone.now() - timedelta(days=7))
        self.assertTrue(update_old_prices())
        self.assertEqual(Price.objects.count(), len(Type))

    def test_command(self):
        self.post("science")
        out = StringIO()
        call_command("update_prices", stdout=out)
        self.assertIn("Science: $2.50 (100.0% of the topics)", out.getvalue())

    def test_list_for_advertisers(self):
        self.post("science", "a garden")
        update_prices()
        self.client.force_authenticate(make_advertiser())
        data = self.client.get(self.url).data
        self.assertEqual(len(data), len(Type))
        self.assertEqual(data[0]["company_type"], "garden")
        self.assertEqual((data[0]["price"], data[0]["share"]), (2.5, 0.5))
        self.client.force_authenticate(self.bob)
        self.assertEqual(self.client.get(self.url).status_code, 403)


class BudgetTests(APITestCase):
    url = "/api/company/promotions"
    data = {"text": "Hi", "link": "https://a.example/", "budget": "10.00"}

    def setUp(self):
        self.advertiser = make_advertiser()
        self.client.force_authenticate(self.advertiser)

    def make_ad(self, views, status=Ad.Status.RUNNING):
        """An ad whose budget pays for this many views."""
        return Ad.objects.create(
            company=self.advertiser.company, text="Hi", link="https://a.example/",
            status=status, budget=Decimal(views) / 100, price=10,
        )

    def users(self, count):
        start = User.objects.count()
        return [User.objects.create_user(f"user{start + i}") for i in range(count)]

    def change(self, ad, status=200, **changes):
        response = self.client.patch(f"{self.url}/{ad.pk}", changes, format="json")
        self.assertEqual(response.status_code, status, response.data)
        ad.refresh_from_db()
        return response.data

    def test_an_ad_keeps_its_price(self):
        price = Price.objects.create(company_type="science", price="2.97")
        # A price that is sent is ignored
        ad = self.client.post(self.url, {**self.data, "price": 1}, format="json").data
        self.assertEqual((ad["price"], ad["budget"], ad["spent"]), (2.97, "10.00", 0.0))

        price.price = "4.00"
        price.save()
        changed = self.change(Ad.objects.get(), text="New", price=1)
        self.assertEqual(changed["price"], 2.97)

    def test_checks_the_budget(self):
        for budget in ("", None, "0", "0.99", "-5", "10000.01", "5.001", "NaN", "x"):
            with self.subTest(budget):
                response = self.client.post(
                    self.url, {**self.data, "budget": budget}, format="json"
                )
                self.assertEqual((response.status_code, list(response.data)), (400, ["budget"]))
        response = self.client.post(self.url, {"text": "Hi", "link": "https://a.example/"})
        self.assertEqual(list(response.data), ["budget"])

    def test_ends_with_the_view_that_uses_up_the_budget(self):
        ad = self.make_ad(views=2)
        first, second, third = self.users(3)
        count_view(ad, first)
        # The same person on the same day is free
        count_view(ad, first)
        ad.refresh_from_db()
        self.assertEqual(ad.status, "running")
        self.assertEqual(ad.spent, Decimal("0.01"))

        count_view(ad, second)
        ad.refresh_from_db()
        self.assertEqual(ad.status, "ended")
        self.assertEqual(ad.spent, ad.budget)

        count_view(ad, third, opened=True)
        self.assertEqual(AdView.objects.count(), 2)

    def test_the_last_viewer_can_still_open_and_like_it(self):
        ad = self.make_ad(views=1)
        [user] = self.users(1)
        self.client.force_authenticate(user)
        token = {"token": make_token(ad, user)}
        for action in ("seen", "opened", "like"):
            response = self.client.patch(
                f"/api/promotions/{ad.pk}?action={action}", token, format="json"
            )
            self.assertEqual(response.status_code, 204)
        self.assertIsNotNone(AdView.objects.get().opened_at)
        self.assertEqual(self.client.get("/api/promotions").data, [])

    def test_a_higher_budget_continues_it_without_a_review(self):
        ad = self.make_ad(views=100)
        for user in self.users(100):
            AdView.objects.create(ad=ad, user=user, day=timezone.localdate())
        Ad.objects.update(status=Ad.Status.ENDED)

        # Too low, or not raised at all
        for changes in ({"budget": "1.00", "text": "New"}, {"text": "New"}):
            self.assertIn("already spent $1.00", self.change(ad, 400, **changes)["budget"][0])
        self.assertEqual((ad.status, ad.text), ("ended", "Hi"))

        changed = self.change(ad, budget="2.00")
        self.assertEqual((changed["status"], changed["spent"]), ("running", 1.0))
        self.assertEqual(self.client.get(self.url).data[0]["spent"], 1.0)

    def test_a_new_budget_is_no_way_around_the_review(self):
        for status in ("in_review", "rejected", "paused"):
            ad = self.make_ad(views=100, status=status)
            self.assertEqual(self.change(ad, budget="5.00")["status"], status)
        ended = self.make_ad(views=100, status="ended")
        self.assertEqual(self.change(ended, budget="5.00", text="New")["status"], "in_review")

    def test_spent_per_day(self):
        ad = self.make_ad(views=1000)
        for user in self.users(3):
            count_view(ad, user)
        data = self.client.get("/api/company/results").data
        self.assertEqual(data["days"][-1]["spent"], 0.03)
        self.assertEqual(data["days"][0]["spent"], 0.0)
        self.assertEqual(data["promotions"][0]["spent"], 0.03)


@skipUnless(connection.vendor == "postgresql", "SQLite has no row locks")
class ManyViewersTests(TransactionTestCase):
    def test_never_more_views_than_the_budget_pays_for(self):
        ad = Ad.objects.create(
            company=make_advertiser().company, text="Hi", link="https://a.example/",
            status="running", budget="0.05", price=10,
        )
        users = [User.objects.create_user(f"user{i}") for i in range(12)]
        barrier = Barrier(len(users))

        def view(user):
            barrier.wait()
            count_view(ad, user)
            connection.close()

        threads = [Thread(target=view, args=[user]) for user in users]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        ad.refresh_from_db()
        self.assertEqual((ad.views.count(), ad.status), (5, "ended"))
