# Shared UI package

A React package, built on MUI, with the theme and UI templates that all my React projects share. The goal is to work like a software company with its own design system: every project is built from the same parts in the same way, but has its own look, and a new one doesn't start from zero.

This is a rough outline. Items marked "suggested" are not decided yet.

## Decisions

- Projects share structure and behaviour, not their look. Each one brings its own brand.
- The first project to use it is wechirp. The second will be an online car dealership, where manufacturers sell directly to customers (React, probably with FastAPI). It hasn't been started.

## Requirements

### Components

Each has a few templates (variants) to choose from, and props to adjust it further:

- [ ] Side navigation, collapsible
- [ ] Buttons
- [ ] Cards
- [ ] Modals
- [ ] More as projects need them, such as page headers, and empty and error states

### Theme

The theme has two layers:

| Shared, in the package | Set by each project |
|---|---|
| Spacing, screen sizes, light and dark mode support, focus styles, "reduce motion", defaults for MUI components | Colours, fonts, corner radius, logo, and which template of each component it uses |

- [ ] A function that makes the theme from a project's brand, such as `createAppTheme({ colors, font, radius })`
- [ ] A neutral default brand, so a new project works before it has a design
- [ ] A check that a brand's colours have enough contrast (WCAG AA), since every project picks its own

### Use in projects

- [ ] Installed with npm, with versions, so each project updates when it's ready
- [ ] wechirp uses it
- [ ] Documentation with a live example of every template

## Design rules (suggested)

- **No brand in the components.** They take colours, fonts and corner radius from the theme, never fixed values. Storybook shows every template in at least two very different brands, which makes mistakes easy to see.
- **Theme before components.** Where MUI can do it through the theme (`MuiButton`, `MuiCard`), use the theme and its custom variants, not a new component. Projects then keep using MUI's own `<Button>`. A component is only worth making when it adds structure or behaviour, like the side navigation or a confirmation dialog.
- **Few props.** Offer a `variant` for the big choices, and pass `sx`, `slotProps` and other props on to MUI for the rest. A prop for every detail ends up harder to use than MUI itself.
- **No app logic.** The backends differ (Django, FastAPI), so no API calls, login state or routes in the package. The project passes in the data, for example the menu items and the current user.
- **Not tied to a router.** The project passes in its link component.
- **Accessible by default.** Keep what wechirp already does: labels, keyboard use, focus, contrast and "reduce motion".
- **Added when needed.** A component goes in once a project really uses it, not because it might be useful.

## What wechirp can contribute

| Now | What has to change |
|---|---|
| `theme.js` | Split into the shared layer and wechirp's brand (sky blue, round buttons), which stays in wechirp |
| `SideNav` | Has fixed menu items, and uses `useAuth` and React Router directly. These become props. It already has a compact mode, chosen by screen width; a button to collapse it is new |
| `AppLayout` | The phone menu and columns are reusable; `WhoToFollow` and the feed width are not |
| `Logo` | Name and icon become props |
| `PageHeader` | Uses React Router for the back button |
| `EmptyState`, `PasswordField` | Almost nothing |
| `ErrorState` | Takes a message and a retry function instead of a TanStack Query result |

wechirp has no modals and only one card, so those would be designed from scratch.

## Where it lives (suggested)

The code and the registry are two different things, and go in two places:

| What | Where | Why |
|---|---|---|
| The package's code | Its own repository next to the projects: `~/Projects/ui` | It has its own versions, tests and history |
| The registry (Verdaccio) | A service in `~/Projects/infra`, next to Postgres | It's a shared local service, which is what `infra` is for |

`infra` keeps its name. It holds services that run, while the package is code that gets built and installed. Renaming it to `shared` would mix the two, and `infra` is not a git repository now, which the package needs to be.

The package differs from the shared database in one way: a change to the database reaches every project at once, but a new version of the package only reaches a project when that project updates. That is the reason to use a registry rather than a shared folder.

## Where to publish

| Option | Good | Less good |
|---|---|---|
| **Verdaccio in `infra`** (suggested to start) | Private, fits the existing setup, easy to experiment with | Only works on this machine unless it is hosted somewhere |
| **npm, public** (suggested later) | Free, nothing to run, installs anywhere without a login | Anyone can see the code |
| **GitHub Packages** | Can be private, next to the code on GitHub | Every install needs a token, even for public packages, including in Docker and CI |
| **Folder or git dependency** | No registry | No version ranges. A folder outside the project is also not visible to its Docker build |

Start with Verdaccio, and move to npm (or GitHub Packages, if it must be private) before a project using the package is deployed, gets CI, or has to be installed on another computer. Until then, someone who clones wechirp from GitHub can't install its frontend. With a scoped name such as `@name/ui`, moving means publishing there, changing one line in each project's `.npmrc`, and updating its `package-lock.json`.

What Verdaccio needs:

- [ ] A service in `infra/docker-compose.yml`, with a volume for its data, open to this machine only (`127.0.0.1:4873`)
- [ ] An `.npmrc` in each project that sends only the package's scope to Verdaccio, so everything else still comes from npm
- [ ] In wechirp, the frontend's Docker build must reach it. `npm ci` runs inside the build, where `localhost` is not this machine, so the build needs `network: host`, and the `Dockerfile` has to copy `.npmrc` before `npm ci`
- [ ] A section in the `infra` README, including backups

## Technical setup (suggested)

- [ ] Its own repository, `~/Projects/ui`
- [ ] React, MUI and Emotion as `peerDependencies`. Two copies of React break hooks, and two copies of Emotion or MUI can break the theme
- [ ] Vite in library mode, as ES modules, with each component importable without loading the rest
- [ ] Type definitions, by writing it in TypeScript. JavaScript projects like wechirp can still use it, and get autocompletion for the props
- [ ] Storybook for the live examples
- [ ] Vitest and React Testing Library, as in wechirp
- [ ] Semantic versioning with a changelog. Stay on `0.x` until two projects use it

## Steps

1. [ ] Settle the open questions, and set up the repository and Verdaccio
2. [ ] Theme only: publish it and use it in wechirp. This tests the whole path (build, publish, install, Docker) with very little code
3. [ ] Side navigation and page layout, moved out of wechirp
4. [ ] Modals and cards, as the advertiser portal in [its plan](advertiser-portal.md) needs them
5. [ ] Start the dealership with the package, and fix what turns out to be specific to wechirp. It will probably need things wechirp doesn't have, such as product cards, filters, tables and forms in several steps. Build those in the dealership first, and move them here if they turn out to be general
6. [ ] More templates, then version `1.0`

### Later

- [ ] A starter project (Vite, routing, the package, tests, linting, Docker), so a new frontend is set up the same way each time. Best made from the dealership's setup, once it works
- [ ] Shared ESLint and Prettier settings

## Open questions

- Can the code be public? This decides between npm and GitHub Packages later
- What is the package called? It needs a scope, such as `@name/ui`
- TypeScript or JavaScript?
- Which side navigation templates are needed: full width, icons only, floating?
