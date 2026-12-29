# Advertiser portal

A separate area of wechirp where companies create ads, see what they cost and follow how they perform. The ads are shown to users in their feed.

This is a rough outline of the requirements. The implementation is not decided yet: see [Open questions](#open-questions).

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

- **Account types**: none. There are only Django's own `is_staff` and `is_superuser`, used for `/admin/`.
- **Photos and videos**: uploading, checking and converting already work for posts (4 photos or 1 video), and could be reused for ads.
- **Impressions and clicks**: neither is recorded. The recommendation plan chose no view tracking for now, so impressions would be new, at least for ads.
- **Topics**: posts have no topics or hashtags. Pricing depends on this, so it is probably the largest unknown. Hashtags and text similarity, both still to do in the recommendation plan, could help.
- **Graphs**: the frontend has no chart library.

## Open questions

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
