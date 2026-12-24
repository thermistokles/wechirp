# wechirp

A small Twitter-style social app. Users can sign up, write short posts ("chirps"), like posts, comment on them, and follow other users.

> **Status:** work in progress. See [TODOs.md](TODOs.md) for the roadmap.

## Tech stack

| Layer    | Tech |
|----------|------|
| Backend  | Django 4.2, Django REST Framework, SimpleJWT (JWT auth), django-cors-headers |
| Database | PostgreSQL (`psycopg2-binary`) |
| Frontend | React 19, Vite, React Router, MUI (Material UI), Tiptap rich-text editor, Axios |

## Project structure

```
wechirp/
├── backend/            # Django project
│   ├── backend/        # Project settings and root URLs
│   ├── users/          # App: custom User model, auth, follow/unfollow
│   └── posts/          # App: posts, comments, likes
└── frontend/           # React + Vite single-page app
    └── src/
        ├── pages/      # Landing, Login, Register, Dashboard, Profile
        ├── components/ # Post, PostForm, Comments, Editor, Drawer, TopNavbar, UserCard
        └── utils/api.js  # Axios instance that attaches the JWT
```

## Features

- Register, and log in with JWT access and refresh tokens
- Create posts with a rich-text editor
- Like and unlike posts
- Comment on posts
- Follow and unfollow users
- Profile page (in progress)

### Data model

- **User**: a custom user model (`AbstractUser`) with `bio`, timestamps, a soft-delete flag and a `following` many-to-many link to other users (the reverse side is `followers`)
- **Post**: author, content, `likes` (many-to-many link to User), timestamps, soft-delete flag
- **Comment**: post, author, content, timestamps

## API

Every route is under `/api/`. All routes need a `Authorization: Bearer <access_token>` header except registration, getting a token and password reset.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register/` | Create an account |
| POST | `/api/token/` | Log in and get access and refresh tokens |
| POST | `/api/token/refresh/` | Refresh the access token |
| POST | `/api/password-reset/` | Email a password reset link; body: `{ "email": ... }`. Same answer whether or not the account exists; limited to 5 requests an hour |
| POST | `/api/password-reset/confirm/` | Set a new password; body: `{ "uid", "token", "new_password" }` from the link |
| GET  | `/api/users` | List users |
| PATCH | `/api/users?action=follow` / `unfollow` | Follow or unfollow; body: `{ "followee_id": <id> }` |
| GET  | `/api/user/<id>/` | One user's profile: username, bio, join date, follower, following and post counts |
| GET / PATCH | `/api/user/me/` | Your own account / change your `email` and `bio` (160 characters at most) |
| POST | `/api/password/change/` | Change your password; body: `{ "current_password", "new_password" }`; limited to 10 requests an hour |
| GET / POST | `/api/post` | List posts, newest first, with comment counts (filter with `?user_id=<id>`), 20 per page: `{ next, previous, results }`; follow the `next` URL (`?cursor=...`) for more, `?page_size=` up to 50 / create a post |
| PATCH | `/api/post?action=like` / `unlike` | Like or unlike; body: `{ "post_id": <id> }` (always for the logged-in user) |
| GET / POST | `/api/comment` | List comments (filter with `?post_id=<id>`) / add a comment; body includes `post_id` |

The Django admin is at `/admin/`.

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

This starts two containers:

| Service | URL | Notes |
|---------|-----|-------|
| `frontend` | http://localhost:5173 | Vite dev server with hot reload |
| `backend` | http://localhost:8000 | Runs migrations, then Django's dev server with auto-reload |

There is no database container. The backend connects to the shared PostgreSQL database set by the `POSTGRES_*` variables in `.env`. It runs on the host's network, so `POSTGRES_HOST` means the same thing as when you run the backend locally.

> **Note:** the backend runs `migrate` against the shared database every time it starts.

Your `backend/` and `frontend/` folders are mounted into the containers, so code changes show up immediately.

Useful commands:

```bash
docker compose up -d --build                             # start in the background
docker compose logs -f backend                           # follow a service's logs
docker compose exec backend python manage.py createsuperuser
docker compose exec backend python manage.py makemigrations
docker compose exec backend python manage.py test
docker compose down                                      # stop
docker compose up --build -V                             # after changing package.json or requirements.txt
```

### Option 2: Run locally

Requires Python 3.10+ and Node.js 20+, and access to the shared PostgreSQL database set in `.env`.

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

Frontend:

```bash
cd frontend
npm install
npm run dev                         # http://localhost:5173
```

The frontend expects the API at `http://localhost:8000/api` (set in `frontend/src/utils/api.js`). The backend only accepts cross-origin (CORS) requests from `http://localhost:5173`.

## Roadmap

From [TODOs.md](TODOs.md):

- Comments and follow logic
- Frontend state stores
- Feed filtered by the users you follow
- Search for posts and users
- Profile and settings pages
- Rework the drawer into top-nav and side-nav components

## License

[MIT](LICENSE)
