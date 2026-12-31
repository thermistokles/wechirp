# Advertiser portal

**Status: done on 2026-12-30.** All five stages are built, on the `feature/advertiser-accounts` branch. What could come next is under [Later](#later).

A separate area of wechirp where companies create ads, see what they cost and follow how they perform. The ads are shown to users in their feed.

<<<<<<< Updated upstream
This is a rough outline of the requirements. The implementation is not decided yet: see [Open questions](#open-questions).
=======
Mockups (private to the owner): <https://claude.ai/artifact/Qm1f4ohTocyBPQ1KNSwEj7>. The design may still change.

## Decisions

Made on 2026-12-29:

- **Account types**: `User.account_type` is `user` or `advertiser`. Admins are the users with Django's `is_staff`, and use `/admin/`, so there is one source of truth for who is an admin.
- **Advertisers** register themselves, with an account of their own that only uses the portal. One account per company.
- **Ads are not posts**: they get their own model in the `ads` app. As posts they would show up in profiles, Following and the recommendation scores.
- **Approval**: an admin approves each ad before it's shown.
- **Feed**: ads come from their own endpoint, and the frontend shows one after every 8 posts. The ranking and paging of posts don't change.
- **Views**: an ad counts as seen when half of it is visible for one second, once per person per day.
- **Pricing**: advertisers pay per view. An ad keeps the price it was created with.
- **Payments** are simulated: budgets count down, but no money moves and there is no payment provider.
- **Addresses** don't contain "ads" or "advertiser" (`/business`, `/api/company/`), because ad blockers would block them.
>>>>>>> Stashed changes

## Requirements

### Account types

Three types of account, each with its own access:

| Type | Can |
|---|---|
| User | Use the app as it is today, and see ads in the feed |
| Advertiser | Use the advertiser portal: create ads, and see the analytics and prices of their own ads only |
| Admin | Manage users, advertisers and ads |

- [ ] Every account has a type. Existing accounts become users
- [ ] The backend checks the type on every advertiser and admin route. Hiding pages in the frontend is not enough
- [ ] Nobody can make themselves an admin, for example by sending a type when registering
- [ ] An advertiser has a company profile with at least a name and a company type (tech, flowers, ...), which the pricing needs

### Creating an ad

A page in the portal with a form for:

- [ ] Text
- [ ] Link
- [ ] Photo
- [ ] Video

### Showing ads

- [ ] Ads appear in the feed and are clearly marked as ads
- [ ] Users can like an ad and open its link
- [ ] Ads are inserted between posts, without changing how the posts are ranked (already decided in [the recommendation plan](recommendation-system.md))

### Analytics dashboard

Graphs over time where possible, for all of an advertiser's ads together and for each ad:

- [ ] Times shown (impressions)
- [ ] Likes
- [ ] Link clicks
- [ ] Derived from these: click rate and like rate
- [ ] Money spent, once pricing exists
- [ ] A choice of period, such as the last 7 or 30 days

### Dynamic pricing

The price depends on the company type and on what our users are interested in. The better the match, the cheaper the ad.

Example: if users post mostly about tech, a tech company pays less. A flower company pays more, because its audience is harder to reach here.

- [ ] Work out which topics users post about, and how much
- [ ] Match company types to those topics
- [ ] Calculate a price from the match, between a minimum and a maximum
- [ ] Update prices regularly as the topics change
- [ ] Show advertisers the price before they start an ad, with a short reason

## What the app has now

<<<<<<< Updated upstream
- **Account types**: none. There are only Django's own `is_staff` and `is_superuser`, used for `/admin/`.
- **Photos and videos**: uploading, checking and converting already work for posts (4 photos or 1 video), and could be reused for ads.
- **Impressions and clicks**: neither is recorded. The recommendation plan chose no view tracking for now, so impressions would be new, at least for ads.
- **Topics**: posts have no topics or hashtags. Pricing depends on this, so it is probably the largest unknown. Hashtags and text similarity, both still to do in the recommendation plan, could help.
- **Graphs**: the frontend has no chart library.
=======
- **Photos and videos**: uploading, checking and converting work the same for posts and ads (4 photos or 1 video).
- **Impressions and clicks**: recorded for ads since stage 3 (`AdView`), but not for posts.
- **Topics**: counted with lists of words in `backend/ads/topics.py`, only for the prices. See [the first count](#topics-on-2026-12-29).
- **Graphs**: MUI X Charts, since stage 4.

## Topics on 2026-12-29

A rough count of keywords in all 3,731 posts, to see whether the pricing idea works. A post can count for several topics; 37% matched none. "Share" is the part of all matches.

| Topic | Share | Price per 1,000 views |
|---|---|---|
| Science | 59% | $2.50 |
| Nature | 19% | $3.47 |
| Entertainment | 7% | $5.77 |
| Technology | 5% | $6.99 |
| Flowers and garden | 3% | $8.83 |
| Travel | 3% | $9.39 |
| Food, sport, finance, fashion, cars | 2% or less each | $10.00 |

The formula: `$5 × √(average share ÷ the topic's share)`, between $2.50 and $10, where the average share is 1 ÷ the number of topics. So today science companies would pay the least, not tech companies.

840 posts have hashtags in their text.

The first real prices, saved on 2026-12-30 with better lists of words: science $2.50, nature $2.96, entertainment $6.77, technology $6.80, food $9.23, the other topics $10.00, and $5.00 for companies without a topic.

## Stages

All stages are on the `feature/advertiser-accounts` branch.

### Stage 1: accounts

- [x] `User.account_type`, and permissions: routes are for members unless they say otherwise
- [x] The `ads` app with `Company` (name and type), and its registration
- [x] Advertisers can't use the member routes, and don't show up in People, profiles or "Who to follow"
- [x] Frontend: company sign-up, and the portal at `/business` with its own menu and a page for the company
- [x] Apply the migrations to the shared database

### Stage 2: creating ads

- [x] `Ad`: text, link, photos or a video, and a status (in review, running, paused, rejected). "Ended" comes with budgets
- [x] Only `http` and `https` links, without a username (`https://bank.com@evil.com` goes to evil.com)
- [x] Reuse `Media`. `delete_unused_media` skips uploads in ads, and a post can't take them (`posts/uploads.py`)
- [x] The form, with a preview, and a list of the company's ads with edit, pause and delete
- [x] Approve and reject in `/admin/`. A changed ad is reviewed again, and an admin can't approve a version they haven't seen
- [x] Apply the migration to the shared database

### Stage 3: ads in the feed

- [x] An endpoint with the ads to show, and one after every 8 posts in For you and Following. Each ad once per feed, those not seen today first, otherwise in random order
- [x] An "Ad" label, likes, and the link
- [x] Record views and clicks, each once per person per day. The app sends them, so the server only accepts them for ads it gave to that user
- [x] Apply the migration to the shared database

### Stage 4: dashboard

- [x] Views, clicks and likes per day, for all ads or one, over 7 or 30 days. All ads together include deleted ones. Money spent comes with pricing
- [x] Graphs with MUI X Charts (free, and works with our MUI version), loaded only in the portal. The same numbers are also in a table

### Stage 5: pricing

- [x] Topics of posts, from keywords. With the final lists science has 56% of the topics, nature 26%, entertainment and technology 5% each and the rest less than 3%; 37% of posts have none
- [x] A price for each company type, updated weekly from the last 90 days of posts. Companies without a topic pay the average price, $5
- [x] A page that explains the prices
- [x] Budgets: an ad ends when its budget is used up, and a higher budget continues it without a new review
- [x] Apply the migration to the shared database, and work out the first prices (`manage.py update_prices`)
>>>>>>> Stashed changes

## Later

<<<<<<< Updated upstream
### Accounts

- Do advertisers register themselves, or does an admin approve them?
- Is an advertiser a separate account, or can a normal user also be one? Can several people manage one company?
- Do admins get their own pages in the app, or is Django's `/admin/` enough?

### Ads

- Is an ad a special kind of post, or something separate? This affects likes, comments and the feed.
- Which parts are required? Can an ad have both photos and a video?
- Does an admin review ads before they are shown?
- Can ads be edited, paused or scheduled, or have an end date?
- Where do ads appear (For you, Following or both), and how often?
- Are ads shown to everyone, or matched to each user's interests?

### Analytics

- What counts as shown: loaded in the feed, or actually visible on screen for a moment?
- Does the same user seeing or clicking an ad twice count once or twice? Do advertisers' own views count?
- How up to date must the numbers be? Hourly totals are simpler and cheaper than live ones.

### Pricing

- What do advertisers pay for: each impression, each click, or a fixed amount per period?
- Is the price fixed when an ad starts, or can it change while it runs?
- Are topics measured from posts only, or also from likes and follows? Over what period?
- Should demand count too? If many tech companies advertise, the match alone would still keep their price low.
- Is there a budget per ad, and does the ad stop when it is used up?
- Are payments real, or simulated for now?

## Possible order

Each part can be used or tested before the next one starts:

1. Account types and permissions
2. Portal and ad creation
3. Ads in the feed, recording impressions, likes and clicks
4. Analytics dashboard
5. Topics and dynamic pricing
6. Budgets and payments, if wanted
=======
Not planned yet. The first two matter most before real companies use the portal.

- **Company type**: companies choose their own type and can change it at any time, so one could pick "Science" to pay less. An admin sees the type when reviewing an ad, but could also approve each change of type.
- **Emails** to advertisers when an ad is approved, rejected or has ended. Now they only see it in the portal.
- **Matching ads to people's interests**. Now everyone sees all running ads.
- **Dates**: when an ad starts and ends.
- **Demand in the price**: if many science companies advertise, the match alone still keeps their price low.
- **Better topics**: text similarity instead of keywords, which miss posts and count a book about fossils as entertainment too. Likes and follows could count as well as posts.
- **Several people** managing one company.
- **Real payments**, with a payment provider.
>>>>>>> Stashed changes
