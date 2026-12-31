# Recommendation system

Recommends users to follow and posts to read. The goal is to learn how recommendation systems work, so it's built in stages, and from stage 2 on each stage is measured against the one before.

## Decisions

- Home gets two tabs, **For you** (ranked, the default) and **Following** (newest first).
- Ranking stays separate from building the page, so ads can be inserted between ranked posts later without changing the scores.
- No view tracking for now. A post without a like means "unknown", not "disliked".
- The code is in its own backend app, `recommendations`, because it needs both `users` and `posts`, and `users` may not import from `posts`.
- Use the data already in the shared database. More can be added or removed later.

## Data (2026-12-27)

321 users, 3,731 posts over 8 weeks, 14,172 likes, 894 comments and 14,629 follows. The average user follows about 14% of everyone.

## Steps

All stages are made on the `feature/user-recommendations` branch.

### Groundwork

- [x] Record when each like and follow happens (`Like.created_at`, `Follow.created_at`)
- [x] Apply the two migrations to the shared database
- [x] Fill in the times of the likes and follows from before the migration

Those times (likes up to id 14179, follows up to id 14630) are random, not real, filled in on 2026-12-27:

- Likes: after the post, mostly within the first days (exponential delay, 2 days on average).
- Follows: evenly spread between when both accounts existed and that day.

So they're good for trying out time-based tests, but trends found in them say nothing about real behaviour.

### Stage 1: who to follow

Learn: graph recommendations.

- [x] `GET /api/recommendations/users`, with a reason for each user
- [x] Score: connections (Adamic-Adar), follows you, likes and comments on their posts, recent activity
- [x] Popular users for new accounts
- [x] "Who to follow" panel uses it
- [ ] Try it with the real data, and adjust the weights if the results look wrong

### Stage 2: offline evaluation

Learn: precision@k, recall@k, baselines.

- [x] Check whether the seeded data follows a pattern. It does, so no new seeder is needed: people who like the same posts overlap 1.8 times as much as in shuffled likes, 65% of likes are on posts by followed authors, and 65% of follows are mutual
- [x] `python manage.py evaluate_recommendations`: hides some likes and follows, then checks whether they are recommended
- [x] Baselines to compare with: random, most popular, newest
- [x] Test on the future (`--split time`: learn from what came before a moment, predict what came after)

Results on 2026-12-27, recall@10 (how much of what was hidden is in the first 10). Differences smaller than about 2 to 3 points may be chance:

| Users to follow | Random split | Time split |
|---|---|---|
| Random | 3.6% | 3.6% |
| Most followed | 18.2% | 17.6% |
| Connections, only counted | 33.2% | 32.4% |
| Connections, `1 / ln(1 + n)` | 34.1% | 33.2% |
| Connections, `1 / ln(2 + n)` | 34.1% | 33.1% |
| Follows you | 37.1% | 34.6% |
| Full mix (the app) | 40.1% | 37.4% |
| Best possible | 88.1% | 88.1% |

| Posts (baselines for stage 3) | Random split | Time split |
|---|---|---|
| Random | 0.3% | 0.0% |
| Newest | 0.0% | 8.0% |
| Most liked | 2.8% | 0.0% |
| Newest, followed authors | 3.0% | 31.6% |
| Most liked, followed authors | 6.0% | 5.7% |

Keep in mind:

- The follow and like times are random, so for follows the time split is just another random split. For posts it favours new posts, because likes were placed soon after each post.
- "Interactions" probably looks better than it is: people like posts by those they already follow, and those likes stay visible when the follow is hidden.
- For posts, use the time split to judge stage 3: it matches how a feed is used.

### Stage 3: Home tabs

Learn: choosing candidates, ranking, stable paging.

- [x] Following feed: `GET /api/post?feed=following`, with your own posts too
- [x] For you: `GET /api/recommendations/posts`
- [x] Candidates: newest from people you follow, posts they liked, popular in the last 14 days, newest from everyone (up to 200 each)
- [x] Rank them, with the weights in one place (`recommendations/posts.py`)
- [x] Leave out your own posts and ones you liked; at most 2 posts in a row by one author
- [x] Save each user's ranked ids in Redis, so scrolling doesn't repeat or skip posts. A new ranking after 15 minutes
- [x] Popular and recent posts for new accounts, who see this tab first
- [x] Tabs on Home, with For you as the default. After posting, Following opens, since For you leaves out your own posts

The formula that was planned did worse than simply showing the newest posts from people you follow, so it was changed:

- Planned: `(1 + likes + 2 × commenters) / (hours + 2)^1.5 × affinity`, affinity 2 for followed authors, `+ 0.5 × ln(1 + interactions)`
- Now: `(1 + ln(1 + likes + 2 × commenters)) / (hours + 2) × affinity`, affinity 5 for followed authors, `+ 2 × ln(1 + interactions)`

The weights were chosen with the time split at earlier moments (`--share` 0.4 to 0.7), and then checked at 0.2. Recall@10 at 0.2, on 2026-12-28:

| Posts | Time split |
|---|---|
| Newest | 8.0% |
| For you, as planned | 20.0% |
| For you, now | 31.1% |
| Newest, followed authors | 31.6% |

So For you is about as good as the best baseline (the margin is ±7 points), not better. Unlike the baseline, it also shows authors the user doesn't follow. Stage 4 has to do better than both.

Two settings did slightly better by nearly hiding authors the user doesn't follow (affinity 20). They weren't used, because finding new authors is a goal of this feed. This test can't measure that goal.

### Stage 4: collaborative filtering

Learn: "people who liked this also liked".

- [x] Compute how similar posts are from who liked them, every hour with Celery (`recommendations/similar_posts.py`), saved in Redis
- [x] Use it as another source of candidates for For you, and as a boost: the best match gets 3 times the points
- [x] Compare with stage 3 using the evaluation from stage 2

Recall@10 with the time split, on 2026-12-28:

| Posts | Held out (0.2) | Six earlier moments |
|---|---|---|
| Newest, followed authors | 31.6% | 20.0% |
| For you, stage 3 | 31.1% | 20.0% |
| For you, with similar likes | 38.1% | 23.5% |
| Gain on stage 3 | +7.0 ± 3.9 | +3.5 ± 1.8 |
| Gain on the baseline | +6.5 ± 5.8 | +3.5 ± 3.0 |

The margins here compare the two feeds for the same user, so they are smaller than those the command prints. The settings were chosen on the earlier moments (`--share` 0.35 to 0.85). The held-out period was looked at more than once, so its gain may be a little flattering.

What was learned:

- On its own it's weak (10.0%). It works as a boost for a feed that already knows what is new and who you follow.
- New posts have few likes, and nothing can be said about a post with none. That's what stage 5 is for.
- How many similar posts are kept for each post matters: with 50 the gain was only +1.4, with 500 it's +3.5, with no limit +3.8.
- Comparing users, or authors, instead of posts gave smaller gains.
- With the random split there is no gain: there, how new a post is counts against the feed.

### Stage 5: embeddings

Learn: matrix factorization, text similarity.

- [ ] Matrix factorization of likes
- [ ] Text similarity, for new posts that have no likes yet

### Later

- [ ] "Not interested"
- [ ] View tracking, and hiding posts already seen
- [ ] Hashtags
- [ ] Ads in For you
