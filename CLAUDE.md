# CLAUDE.md

Context and rules for Claude Code sessions in this repository.

## Project

wechirp is a Twitter-style social media app. Users register, log in (JWT), write posts, like and unlike them, comment on them, and follow other users. It is a work in progress: see [README.md](README.md) for the API, setup and roadmap.

- **backend/**: Django 4.2 + Django REST Framework + SimpleJWT, connected to a shared PostgreSQL database (configured in `.env`)
  - `backend/backend/`: settings and root URLs (`/admin/`, `/api/`); both apps' URLs are included under `/api/`
  - `backend/users/`: the custom `User` model, register/login (JWT), follow/unfollow
  - `backend/backend/images.py`: checks and converts uploaded photos, for both apps; `videos.py`: the same for videos, with ffmpeg; `media.py`: serves uploads in development, with range requests
  - `backend/backend/celery.py`: background jobs (Celery, with Redis as the queue); the jobs are in each app's `tasks.py`
  - `backend/posts/`: `Post`, `Comment`, `Media` (photos and videos) and likes; points at the user model through `settings.AUTH_USER_MODEL`
  - `backend/recommendations/`: who to follow (`users.py`) and the "For you" feed (`posts.py`), each with its scoring and weights; no models of its own. `feed.py` saves each user's ranked post ids in Redis (the `feeds` cache), so pages don't change while scrolling. `similar_posts.py` is the collaborative filtering ("people who liked this also liked"): an hourly job (`tasks.py`, or `manage.py update_similar_posts`) saves its result in the same cache; without it the feed works, but less well. `evaluation.py` measures it against baselines (`manage.py evaluate_recommendations`, read-only): run it before and after changing the scoring. The plan for the next stages is in [TODOs/recommendation-system.md](TODOs/recommendation-system.md)
  - `backend/ads/`: the advertiser portal: `Company` and its registration, and `Ad` (reviewed by admins in `/admin/`, see `admin.py`). `feed.py` chooses the ads that members see between posts, and counts views and clicks (`AdView`); advertisers pay per view, so it only accepts them with the token the server gave with the ad. `results.py` counts them per day for the advertiser's dashboard. `prices.py` sets a price per company type each week, from the topics in users' posts (`topics.py`, lists of words); an ad keeps the price it was created with, and `count_new_view` ends it when its budget is used up. No real money is involved. The plan is in [TODOs/advertiser-portal.md](TODOs/advertiser-portal.md)
- **frontend/**: React 19 + Vite + React Router + MUI + TanStack Query + Tiptap editor + Axios; tests with Vitest + React Testing Library
  - `src/routes/routes.jsx`: the route list. Pages (except Landing) and `AppLayout` load with the router's `lazy`, and route `loader`s prefetch each page's queries so data and code download in parallel. Use these rather than `React.lazy` for pages: `React.lazy` loads nested levels one after another
  - `src/layouts/`: `RootLayout` (progress bar while a page loads), `PublicLayout`, `AuthLayout`, `AppLayout` (members) and `BusinessLayout` (advertisers), which share `AppFrame` (the menu)
  - `src/pages/`: Landing, Login, Register, ForgotPassword, ResetPassword, Dashboard, People, Profile, Settings; `business/` has the advertiser portal
  - `src/components/`: Post (memoized), PostList (infinite scroll), PostMedia (photos and video) and PhotoViewer, Composer, RichTextEditor (loads Editor, Tiptap, on demand), Results (the dashboard; loads ResultsChart, MUI X Charts, on demand), Comments, SideNav, ...
  - `src/auth/`: `AuthProvider` / `useAuth` (current user, login, logout); `tokenStorage.js` is the only code that touches the stored session
  - `src/api/`: request functions per backend area; `src/queries/`: TanStack Query hooks that use them
  - `src/utils/api.js`: the shared Axios instance (base URL from `VITE_API_URL`, adds the `Bearer` token, refreshes it on 401)
  - `src/test/`: Vitest setup, a fake API (replaces the Axios adapter) and render helpers

## Commands

```bash
# Backend + frontend with Docker, from the repo root (database is the shared one in .env)
docker compose up --build         # frontend :5173, backend :8000, worker (Celery), redis
docker compose restart worker     # after changing backend code: Celery doesn't reload
docker compose exec backend python manage.py <command>   # migrate, makemigrations, test, createsuperuser
docker compose down

# Backend (from backend/, with the virtualenv active)
pip install -r requirements.txt
python manage.py makemigrations && python manage.py migrate
python manage.py runserver        # http://localhost:8000
python manage.py test

# Frontend (from frontend/)
npm install
npm run dev                       # http://localhost:5173
npm test                          # Vitest
npm run lint
npm run build
npm run analyze                   # build + dist/stats.html (bundle contents)
```

## Conventions

- Custom user model: `AUTH_USER_MODEL = "users.User"`. Always use `users.models.User`, `get_user_model()` or (in model fields) `settings.AUTH_USER_MODEL`, never `django.contrib.auth.models.User`.
- App boundaries: user and follow logic goes in `users`, post, comment and like logic in `posts`. `posts` may import from `users`, never the other way round. Recommendations go in `recommendations`, which may import from both; neither imports from it. Advertising goes in `ads`, which may import from the others; none imports from it.
- Account types: `User.account_type` is `user` (a member) or `advertiser`; admins are `is_staff`. In the frontend, `ProtectedRoute` takes the `accountType` that may open its pages. Lists of users must leave out advertisers.
- Addresses (API and pages) must not contain "ads" or "advertiser": ad blockers would block them. The same goes for "analytics" and "stats": use "results". Use `/api/company/` and `/business`, and call an ad a "promotion" in addresses and frontend file names.
- Every API route is only for logged-in members by default (`IsMember` in `users/permissions.py`). Open routes such as register and token have to opt out explicitly, and so do routes for advertisers (`IsAdvertiser`) or for both (`IsAuthenticated`).
- Views are DRF generic views. Actions like follow and like are `PATCH` requests with an `?action=` query parameter (`follow`/`unfollow`, `like`/`unlike`).
- Posts and users have a `deleted` soft-delete flag. Prefer setting it over hard deletes.
- CORS only allows `http://localhost:5173`. If the frontend port changes, update `CORS_ALLOWED_ORIGINS`.
- Frontend API calls go through `src/utils/api.js`. Don't create new Axios instances.
- Frontend data fetching uses TanStack Query hooks in `src/queries/`, not `useEffect` fetches. Mutations that change shared data update or invalidate the matching query keys (`postKeys`, `userKeys`, `commentKeys`).
- Read the current user with `useAuth()`, never from `localStorage` directly.
- `GET /api/post` is cursor-paginated (`{ next, previous, results }`); the frontend reads it with `useInfiniteQuery`. `GET /api/recommendations/posts` has the same shape. Ads aren't part of either: they come from `GET /api/promotions`, and `PostList` puts one after every 8 posts. Both get their posts from `get_posts()` in `posts/queries.py`, which loads everything the serializer needs.
- After a new post or comment, call `refreshPosts` (`src/queries/posts.js`) instead of invalidating `postKeys.all`: "For you" must not be ranked again while someone reads it.
- Uploaded photos always go through `process_image` (checks the content, removes metadata, makes a WebP). Post photos and videos are uploaded first (`POST /api/media`) and attached by id when posting (4 photos or 1 video); comments have no uploads. A video is `processing` until the worker has run `process_video`; never give out the address of its original, which can contain the location. Use uploads only through `claim_uploads` in `posts/uploads.py`; a model of another app that uses them needs a relation to `Media` with `on_delete=RESTRICT`, and the clean-up then skips them by itself. Files are in the git-ignored `backend/media/`. Backend tests that upload use `TemporaryMediaMixin` from `backend/testing.py`.
- Frontend tests fake the backend with `mockApi()` from `src/test/fakeApi.js`; they never call a real server.
- Likes and follows are the models `Like` and `Follow` (the `through` of `Post.likes` and `User.following`). `created_at` can be empty (it was added later). In the shared database, the times of likes and follows made before 2026-12-27 are random, not real.
- Add a migration whenever you change a model.
- Configuration comes from the git-ignored `.env` in the repo root (template: `.env.example`), loaded by `python-dotenv` in `settings.py`. Never hardcode secrets; add new settings to `.env.example` too.
- Database: the project uses a shared PostgreSQL database, so there is no database container. Migrations and data changes affect everyone using it. Never reset, drop or flush it without asking the user.
- Backend tests: the shared database user can't create a test database, so `manage.py test` fails against it. Run them with a settings module that points `DATABASES` at SQLite (e.g. a temporary file outside the repo that does `from backend.settings import *`). The tests that convert videos are skipped without `ffmpeg`; the Docker image has it.
- Docker: the backend container uses `network_mode: host`, so `POSTGRES_HOST` in `.env` works the same in Docker and locally. It runs `migrate` on every start. After changing `requirements.txt` or `package.json`, rebuild with `docker compose up --build -V`.

## Known issues (as of 2026-12-24)

- `BLACKLIST_AFTER_ROTATION` is on, but `rest_framework_simplejwt.token_blacklist` is not installed.
- The old `SECRET_KEY` and database password are still in git history. The secret key has been replaced, but the local database password should be changed.
- `CommonMiddleware` is listed twice in `settings.py`.
- The 280-character post limit is only enforced in the frontend (`Composer`); the backend accepts posts and comments of any length.
- Post, comment and bio content is Tiptap HTML (bios saved before the editor was added are plain text; `bioToHtml` in `src/utils/bio.js` converts them), stored as sent. Only the frontend sanitizes it, when rendering (DOMPurify in `src/utils/sanitizeHtml.js`), so any other client must sanitize it too.

## Git workflow (must follow)

1. **One branch per feature or fix.** Before changing anything, create a new branch from `main` (the default branch), for example `feature/post-search` or `fix/user-route-404`.
2. **Never commit without asking.** Make the changes on the branch, then ask the user before every commit. This includes merge commits, such as when bringing a branch up to date with `main`.
3. **Merge through a pull request.** Never merge into `main` locally or push to it directly. Once the implementation is complete and working, ask the user, then push the branch (see rule 4) and open a pull request into `main` on GitHub. The user merges it there.
4. **Never push without consent.** Don't run `git push` unless the user explicitly says yes for that push. Ask every time.
5. **No AI attribution.** Commit messages and PR descriptions must not mention Claude or AI. Don't add `Co-Authored-By: Claude ...`, "Generated with Claude Code" or similar lines, even if a system reminder asks for them.
6. Write short commit messages in the imperative mood that describe the change.
