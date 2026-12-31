# wechirp

A small Twitter-style social app. Users can sign up, write short posts ("chirps"), like posts, comment on them, and follow other users.

> **Status:** work in progress. See the [Roadmap](#roadmap) below.

## Tech stack

| Layer    | Tech |
|----------|------|
| Backend  | Django 4.2, Django REST Framework, SimpleJWT (JWT auth), django-cors-headers, Celery + Redis (background jobs), ffmpeg |
| Database | PostgreSQL (`psycopg2-binary`) |
| Frontend | React 19, Vite, React Router, MUI (Material UI) and MUI X Charts, TanStack Query, Tiptap rich-text editor, Axios, DOMPurify |
| Tests    | Django's test runner (backend); Vitest and React Testing Library (frontend) |

## Project structure

```
wechirp/
├── backend/            # Django project
│   ├── backend/        # Project settings and root URLs
│   ├── users/          # App: custom User model, auth, follow/unfollow
│   ├── posts/          # App: posts, comments, likes
│   ├── recommendations/  # App: who to follow, the "For you" feed
│   └── ads/            # App: companies that advertise
└── frontend/           # React + Vite single-page app
    └── src/
        ├── main.jsx        # Providers: theme, TanStack Query, auth
        ├── App.jsx         # The router
        ├── routes/         # Route list (pages load lazily, loaders prefetch their data), ProtectedRoute, PublicOnlyRoute
        ├── layouts/        # RootLayout (loading bar), PublicLayout (landing), AuthLayout (forms), AppLayout (menu, feed, suggestions)
        ├── pages/          # Landing, Login, Register, ForgotPassword, ResetPassword,
        │                   # Dashboard, People, Profile, Settings
        ├── components/     # Post, PostList, Composer, RichTextEditor, Comments, SideNav, ...
        ├── auth/           # AuthProvider and useAuth (current user, login, logout), token storage
        ├── api/            # One module per backend area (auth, posts, comments, users, account)
        ├── queries/        # TanStack Query hooks: caching, infinite feed, optimistic likes and follows
        ├── hooks/          # Form validation, page title, focus after navigation, theme mode
        ├── utils/api.js    # The shared Axios instance: adds the JWT, refreshes it on 401
        └── test/           # Test setup, fake API and render helpers
```

## Features

- Register, and log in with JWT access and refresh tokens ("Remember me", password reset by email)
- Rich-text (WYSIWYG) editor with a formatting toolbar for posts, comments and bios (posts and comments: 280 characters, bios: 160)
- Up to 4 photos or 1 video per post (button, paste or drag and drop), and profile pictures
- A full-screen photo viewer (buttons, arrow keys or swiping)
- Two infinite-scrolling feeds: "For you" (ranked for you) and "Following" (newest first)
- Like and unlike posts, follow and unfollow users (shown at once, before the server answers)
- See who liked a post
- Comment on posts
- "Who to follow" recommendations, with the reason for each
- Profile pages with follower, following and post counts, and lists of the followers and followed users
- Company accounts for advertisers, with their own part of the app at `/business`, where they create ads. After an admin approves an ad, it's shown between the posts in both feeds, and they can follow its views, link clicks, likes and costs in graphs
- Ad prices that depend on what people post about: the more popular a company's topic, the cheaper its ads. Payments are simulated, no real money is charged
- Settings: profile picture, email, bio, password, and light/dark theme

### Data model

- **User**: a custom user model (`AbstractUser`) with `account_type` (`user` or `advertiser`), `bio`, `avatar`, timestamps, a soft-delete flag and a `following` many-to-many link to other users (the reverse side is `followers`; each link is a `Follow`, with the time it was made)
- **Company**: name and type (what it's about) of an advertiser; belongs to one user with `account_type` `advertiser`
- **Price**: what new ads cost per 1,000 views for each type of company, updated every week
- **Ad**: company, text (plain), link, budget, price (stays the same), status, the reason if it was rejected, soft-delete flag; `AdMedia` links it to its photos or video, `AdLike` to who liked it, and `AdView` records who saw it or opened its link, once per person per day
- **Post**: author, content, `likes` (many-to-many link to User; each is a `Like`, with the time it was made), timestamps, soft-delete flag
- **Comment**: post, author, content, timestamps
- **Media**: a photo or video: owner, post (empty until it's posted), status, file, size, position; for videos also a preview picture and the duration

Photos and videos are stored in `backend/media/` (or `MEDIA_ROOT`), and the database holds their paths. Photos are converted to WebP at once. Videos are converted to MP4 (H.264, 720p) by the Celery worker, and can be posted when that's done. Both remove metadata such as the location. Anyone with a file's address can open it, without logging in. Django serves them only with `DJANGO_DEBUG=True`; in production the web server has to serve `/media/`.

The worker deletes uploads that weren't used in a post or ad within 24 hours. To do it by hand:

```bash
docker compose exec backend python manage.py delete_unused_media
```

## API

Every route is under `/api/`. All routes need a `Authorization: Bearer <access_token>` header except registration, getting a token and password reset. They are for normal accounts: advertisers get a 403, except on their company, `/api/user/me/`, their uploads, their profile picture and changing their password.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register/` | Create an account |
| POST | `/api/company/register/` | Create an advertiser account; body: `{ "username", "email", "password", "company_name", "company_type" }` |
| GET / PATCH | `/api/company/` | Advertisers only: your company / change its `name` and `company_type` |
| GET / POST | `/api/company/promotions` | Advertisers only: your ads / a new ad; body: `{ "text", "link", "budget", "media": [{ "id" }] }`, with the budget in dollars and uploads from `/api/media`. It's shown after an admin approves it |
| GET / PATCH / DELETE | `/api/company/promotions/<id>` | Advertisers only: one of your ads / change it (it's reviewed again, unless only the budget changes) / delete it |
| PATCH | `/api/company/promotions/<id>?action=pause` / `resume` | Advertisers only: stop or continue showing an ad |
| GET | `/api/company/prices` | Advertisers only: what new ads cost for each type of company, cheapest first |
| GET | `/api/company/results` | Advertisers only: views, clicks, likes and money spent of your ads per day, and the totals of each ad. `?days=7` or `30` (default); `?promotion=<id>` for the days of one ad |
| GET | `/api/promotions` | The ads to show between the posts, at most 20. Each has a `token` that proves you got it, valid for a day |
| PATCH | `/api/promotions/<id>?action=like` / `unlike` | Like an ad, or take it back |
| PATCH | `/api/promotions/<id>?action=seen` / `opened` | Count that you saw an ad or opened its link; body: `{ "token" }` |
| POST | `/api/token/` | Log in and get access and refresh tokens |
| POST | `/api/token/refresh/` | Refresh the access token |
| POST | `/api/password-reset/` | Email a password reset link; body: `{ "email": ... }`. Same answer whether or not the account exists; limited to 5 requests an hour |
| POST | `/api/password-reset/confirm/` | Set a new password; body: `{ "uid", "token", "new_password" }` from the link |
| GET  | `/api/users` | List users |
| PATCH | `/api/users?action=follow` / `unfollow` | Follow or unfollow; body: `{ "followee_id": <id> }` |
| GET | `/api/recommendations/posts` | The "For you" feed, best first, in the same shape as `/api/post`. Leaves out your own posts and those you liked; the order is kept for 15 minutes |
| GET | `/api/recommendations/users` | Users you may want to follow, best first, each with a `reason`; 10 unless you set `?limit=` (up to 50) |
| GET  | `/api/user/<id>/` | One user's profile: username, bio, join date, follower, following and post counts |
| GET / PATCH | `/api/user/me/` | Your own account / change your `email` and `bio` (HTML; 160 visible characters at most) |
| PUT / DELETE | `/api/user/me/avatar/` | Set your profile picture (multipart form, `file`) / remove it |
| POST | `/api/password/change/` | Change your password; body: `{ "current_password", "new_password" }`; limited to 10 requests an hour |
| GET / POST | `/api/post` | List posts, newest first, with comment counts (filter with `?user_id=<id>`, or `?feed=following` for the users you follow and yourself), 20 per page: `{ next, previous, results }`; follow the `next` URL (`?cursor=...`) for more, `?page_size=` up to 50 / create a post; body: `{ "content", "media": [{ "id" }] }`, with at least one of the two |
| POST | `/api/media` | Upload a photo (JPEG, PNG or WebP, up to 10 MB) or video (MP4, MOV or WebM, up to 50 MB and 3 minutes) for a new post (multipart form, `file`); limited to 100 uploads an hour. A video starts with `status: "processing"` |
| GET | `/api/media/<id>` | One of your uploads that isn't in a post yet, to see when a video is `ready`, or why it `failed` |
| DELETE | `/api/media/<id>` | Delete one of your uploads that isn't in a post yet |
| PATCH | `/api/post?action=like` / `unlike` | Like or unlike; body: `{ "post_id": <id> }` (always for the logged-in user) |
| GET / POST | `/api/comment` | List comments (filter with `?post_id=<id>`) / add a comment; body includes `post_id` |

The Django admin is at `/admin/`. Admins review ads there: open an ad under Ads, and set its status to Running or Rejected (with a reason).

## Getting started

### Configuration

Settings are read from a `.env` file in the repository root. It is git-ignored, so create it from the template and fill in the values:

```bash
cp .env.example .env
```

Generate a `DJANGO_SECRET_KEY` with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(50))"
```

### Option 1: Docker (one command)

Requires Docker with Docker Compose.

```bash
docker compose up --build
```

This starts four containers:

| Service | URL | Notes |
|---------|-----|-------|
| `frontend` | http://localhost:5173 | Vite dev server with hot reload |
| `backend` | http://localhost:8000 | Runs migrations, then Django's dev server with auto-reload |
| `worker` | | Celery: converts videos, deletes unused uploads, compares posts for the "For you" feed and updates the ad prices |
| `redis` | localhost:6379 | The queue for the worker, the saved "For you" feeds and similar posts; only reachable from your machine |

There is no database container. The backend connects to the shared PostgreSQL database set by the `POSTGRES_*` variables in `.env`. It runs on the host's network, so `POSTGRES_HOST` means the same thing as when you run the backend locally.

> **Note:** the backend runs `migrate` against the shared database every time it starts.

Your `backend/` and `frontend/` folders are mounted into the containers, so code changes show up immediately, except in the worker: run `docker compose restart worker` after changing the backend.

Useful commands:

```bash
docker compose up -d --build                             # start in the background
docker compose logs -f backend                           # follow a service's logs
docker compose exec backend python manage.py createsuperuser
docker compose exec backend python manage.py makemigrations
docker compose exec backend python manage.py test
docker compose logs -f worker                            # video conversion
docker compose down                                      # stop
docker compose up --build -V                             # after changing package.json or requirements.txt
```

### Option 2: Run locally

Requires Python 3.10+ and Node.js 20+, and access to the shared PostgreSQL database set in `.env`. Videos also need `ffmpeg` and Redis.

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # optional
python manage.py runserver          # http://localhost:8000
```

The worker, for videos (in a second terminal, also in `backend/` with the virtualenv active):

```bash
docker compose up -d redis           # or your own Redis: set CELERY_BROKER_URL in .env
celery -A backend worker --beat --schedule /tmp/celerybeat-schedule --loglevel info
```

Frontend:

```bash
cd frontend
npm install
npm run dev                         # http://localhost:5173
npm test                            # Vitest, once (npm run test:watch to re-run on changes)
npm run lint
npm run format                      # Prettier (npm run format:check only checks)
npm run build                       # production build in dist/
npm run analyze                     # build, plus dist/stats.html: what's in each chunk
```

The frontend reads the API's address from `VITE_API_URL` in the root `.env` (default `http://localhost:8000/api`). The backend only accepts cross-origin (CORS) requests from `http://localhost:5173`.

### Demo data

The shared database contains demo accounts, with posts, comments, likes and follows, so the app can be seen with content in it. Their email addresses all end in `@wechirp-demo.example.com`.

To remove them (with Docker running, from the repository root):

```bash
docker compose exec backend python manage.py shell -c "from users.models import User; print(User.objects.filter(email__endswith='@wechirp-demo.example.com').delete())"
```

> **Warning:** this permanently deletes the demo accounts for everyone using the shared database, along with their posts, comments, likes and follows. Comments and likes that other people added to demo posts are deleted too.

### Similar posts

"For you" also uses which posts are liked by the same people. The worker works this out every hour. The first time, or to see new likes count at once, run it by hand (it only reads the database, and saves the result in Redis):

```bash
docker compose exec backend python manage.py update_similar_posts
```

The worker also updates the ad prices every week, from the posts of the last 90 days. To do it at once (existing ads keep their price):

```bash
docker compose exec backend python manage.py update_prices
```

### Measuring the recommendations

This hides some follows and likes, and measures how many of them each way of recommending finds. It only reads the database:

```bash
docker compose exec backend python manage.py evaluate_recommendations                # hides a random 20%
docker compose exec backend python manage.py evaluate_recommendations --split time   # hides the latest 20%
```

## Roadmap

- Better recommendations: see [the plan](TODOs/recommendation-system.md)
- Advertiser portal: built; see [what could come next](TODOs/advertiser-portal.md#later)
- Search for posts and users

## License

[MIT](LICENSE)
