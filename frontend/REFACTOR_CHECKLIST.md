# Frontend UI & code quality checklist

Branch: `refactor/frontend-ui`

## 0. Cleanup and baseline

- [x] Measure a baseline bundle size: one JS chunk of 894.8 kB (283.7 kB gzip), CSS 2.3 kB, plus 26 kB of unused Vite images
- [x] Lighthouse baseline for `/` and `/dashboard` (needs a browser; run it in Chrome DevTools) (measured later on the pre-refactor commit `5e48e7b`, see section 4)
- [x] Fix the 21 ESLint errors (unused imports, `index` vars, hooks used before declaration)
- [x] Remove Vite boilerplate: `App.css`, unused `index.css` rules, `react.svg`, `vite.svg`, `hero.png`, unused imports in `App.jsx`
- [x] Remove unused dependencies `add` and `simple-editor`
- [x] Set the page `<title>` to WeChirp and use a proper favicon
- [x] Read the API base URL from `VITE_API_URL` instead of hardcoding it (add to `.env.example`)
- [x] Remove leftover `console.log` calls and commented-out code

## 1. Structure and avoiding repetition

- [x] MUI theme (`ThemeProvider`): colors, typography, shape, light/dark mode; one `CssBaseline` in `main.jsx` (now in Login, Register and Drawer)
- [x] Layouts with nested routes and `<Outlet>`: `PublicLayout` (Landing), `AuthLayout` (Login/Register share the same container, icon and heading), `AppLayout` (drawer and navbar)
- [x] `AuthContext` / `useAuth` hook for the current user, login and logout (replaces `JSON.parse(localStorage.getItem('user'))` in Dashboard, Profile and Post)
- [x] Protected routes: redirect to `/login` without a token, and away from `/login` when logged in
- [x] API service modules (`api/auth.js`, `api/posts.js`, `api/comments.js`, `api/users.js`) on top of `utils/api.js`, with consistent error handling
- [x] Token refresh on 401 in the Axios interceptor, using `refresh_token`
- [x] Data fetching with TanStack Query (caching, refetch after mutations, loading and error states) instead of hand-written `useEffect` fetches
- [x] One `Composer` component (Editor + submit button) used by both `PostForm` and `Comments`; `Editor` takes a `placeholder` prop
- [x] Shared `AuthorHeader` (avatar, name, date) used by Post and a new `Comment` component
- [x] `formatDate` / relative-time helper (dates are shown raw in Post and UserCard)
- [x] Drawer menu as data (`{label, icon, path}`), highlight the active route, drop the four near-identical `goTo*` functions
- [x] Use React Router `<Link>` instead of `href` (Login, Register, TopNavbar), which reload the whole page
- [x] Replace raw `<button>` and inline `style={}` with MUI components and `sx`
- [x] Add Prettier and format the codebase consistently

## 2. Frontend bugs to fix along the way

- [x] `Comments.jsx` hardcodes `post_id=12`; use `postId` and add it to the effect's dependencies
- [x] Editor isn't cleared after submit (`setContent("")` doesn't reach Tiptap, which only reads the initial value)
- [x] Feed doesn't update after posting, liking or commenting
- [x] Post content is Tiptap HTML but is rendered as plain text; render it safely (sanitize, e.g. DOMPurify)
- [x] `UserCard` `isFollowing` compares `user === user.id` (shadowed variable, always false)
- [x] Missing or index-based `key` props (Dashboard posts, Comments list)
- [x] Register only logs the form and navigates; call the API, add a username field, check passwords match (also needs the backend fix below)
- [x] Login shows no error on failure; "Remember me" and "Forgot password?" do nothing ("Remember me" off now ends the session with the browser; the dead "Forgot password?" link is removed)
- [x] Logout doesn't remove `user` from localStorage
- [x] Drawer avatar uses a broken relative string path; mobile drawer has no button to open it
- [x] Settings menu item goes to the dashboard (removed from the menu until there is a settings page)
- [x] Dashboard crashes when `user` isn't in localStorage
- [x] `/user` calls 404: the frontend now calls the backend's existing `/users` route

### Backend fixes the frontend needs (separate branches)

- [x] `RegisterView` needs `permission_classes = [AllowAny]`, or registering returns 401
- [x] The like/unlike endpoint should use `request.user` instead of `user_id` from the body
- [x] Password reset endpoint, then add "Forgot password?" back to the login page

## 3. UI and UX

- [x] Pick a design direction: three columns on desktop (nav / feed ~600px / suggestions), single column on mobile
- [x] Landing page: hero, short pitch, Sign up / Log in calls to action (logged-in users go to the dashboard)
- [x] Login/Register polish: inline validation, loading state on submit, error messages (also the password reset pages; the server now checks password strength on register)
- [x] Post card: avatar, display name, `@username`, relative time, action row with counts, hover state (no display names yet, so only the username)
- [x] Composer: avatar, placeholder, character counter, disabled when empty, posting state (280-character limit, enforced in the frontend only)
- [x] Comments: threaded under the post, compact style, own composer
- [x] Profile page for one user (header, stats, posts, follow button) and a separate "who to follow" list (Profile currently lists all users) (`/users/:id`, new `GET /api/user/<id>/` and `GET /api/post?user_id=`)
- [x] Loading skeletons, empty states and error snackbars (first-load failures show an error with Try again; failed actions and refreshes show a snackbar)
- [x] Responsive layout: hamburger or bottom nav on mobile (phone: top bar + slide-in menu; small tablet: icon-only menu)
- [x] Settings page, then add it back to the menu (profile email and bio, theme, change password)
- [x] Dark mode toggle, remembered across visits (the theme already follows the system setting) (System / Light / Dark in Settings; applied before the app loads, so no white flash)
- [x] Accessibility: labels, `aria-label`s, keyboard focus, color contrast, one `h1` per page (axe-core: no violations on any page in either theme; skip link, focus moves to the heading after navigation, page titles, reduced motion)

## 4. Performance

- [x] Route-level code splitting with `React.lazy` + `Suspense` (keeps Tiptap and the app shell out of the Landing/Login bundle) (every page and the app shell are lazy; a delayed spinner while one loads, a Reload screen if its code can't be downloaded)
- [x] Load the Editor only when it's needed (comments composer when opened) (the feed's composer still needs it on the dashboard; on other pages it loads when replies are opened)
- [x] `React.memo` for `Post` and stable callbacks so liking one post doesn't re-render the whole feed (a like changes only that post's object in the cache, and no longer refetches the feed)
- [x] Optimistic updates for like/unlike and follow/unfollow (changed back with a snackbar on failure; quick repeated clicks are sent in order)
- [x] Read the user from context, not by parsing localStorage on every render (already done by `AuthProvider` in section 1: storage is read once at startup)
- [x] Pagination or infinite scroll for the feed (needs backend pagination) (cursor pagination, 20 posts a page, on the feed and profiles; profiles get `posts_count` from `GET /api/user/<id>/`)
- [x] Compress avatar images (WebP, smaller sizes) and lazy-load images (no images are shown: avatars are letters. Removed the three unused avatar photos, 7.3 MB)
- [x] Compare bundle size and Lighthouse with the baseline (e.g. `rollup-plugin-visualizer`) (bundle: `npm run analyze`; the landing page downloads 179 kB instead of 279 kB. Lighthouse 13, production builds, same 45 posts, median of 5 runs, pre-refactor `5e48e7b` → now:

  | Page                 | Performance | Largest Contentful Paint | Accessibility | SEO      |
  | -------------------- | ----------- | ------------------------ | ------------- | -------- |
  | `/` mobile           | 100 → 100   | 0.75 s → 0.60 s          | 96 → 100      | 82 → 100 |
  | `/` desktop          | 100 → 100   | 0.20 s → 0.16 s          | 96 → 100      | 82 → 100 |
  | `/dashboard` mobile  | 92 → 96     | 2.93 s → 2.22 s          | 96 → 100      | 82 → 100 |
  | `/dashboard` desktop | 100 → 100   | 0.67 s → 0.51 s          | 96 → 100      | 82 → 100 |

  The first measurement found lazy loading had made mobile slower (dashboard LCP 4.1 s): `React.lazy` loaded the app shell, then the page, then the data, one after another. Fixed with the router's `lazy` and loaders that prefetch each page's data, the landing page in the main file, and a `robots.txt`. The dashboard downloads more than before (351 kB vs 296 kB): the new features (TanStack Query, DOMPurify, more MUI components) and some overhead from splitting the code into files)

## 5. Quality and docs

- [x] `npm run lint` and `npm run build` pass with no errors or warnings (React and React Router now have their own chunk, which brings every chunk under Vite's 500 kB warning)
- [x] Vitest + React Testing Library tests for auth flow, Post, Composer (29 tests, `npm test`; a fake API replaces the Axios adapter, so the real request and token refresh code runs. Found and fixed: logging out could land on the login page instead of the landing page)
- [x] Update README and CLAUDE.md for the new folder structure and env variable
