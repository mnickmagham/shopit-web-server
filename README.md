# ShopIt

An e-commerce shopping website built with **Next.js** (frontend) and **Express + MongoDB** (backend), all running together through Docker.

## What you need

1. **Docker Desktop** — install from <https://www.docker.com/products/docker-desktop/>
   - Windows: after installing, keep Docker Desktop **running** (whale icon in the system tray) before starting.
2. **Git** (optional, only if you clone instead of downloading the folder) — <https://git-scm.com/downloads>

That's it. No Node.js, no MongoDB, no configuration required.

## Run it

Open a terminal **in this project folder** (the one containing `docker-compose.yml`), then:

```bash
docker compose up -d --build
```

- First run downloads images and builds — it can take several minutes.
- `-d` runs everything in the background.
- `--build` builds the apps from source — include it on the first run.

Wait ~15 seconds after the command finishes, then open:

| What                   | URL                     |
| ---------------------- | ----------------------- |
| **Shop (the website)** | <http://localhost:3000> |
| API (backend)          | <http://localhost:5000> |

The store comes pre-filled with demo products, categories and sample users — no database setup needed.

> **Internet required for product images:** demo products use placeholder pictures from `picsum.photos`. Without internet, the layout works but pictures won't load.

## Admin panel

The admin area lives on the same site. Default login (dev only):

- **Username:** `admin`
- **Password:** `admin12345`

> These are development defaults baked into `.env.example`. For anything public-facing, set real values in a `.env` file (see below).

## Optional: customize with a `.env` file

You do **not** need a `.env` file — the project runs with built-in development defaults. But if you want your own settings (recommended before sharing publicly):

1. Copy `shopit-backend/.env.example` to `shopit-backend/.env`
2. Edit it — at minimum change:
   - `JWT_SECRET` — generate one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (needs Node.js) or any long random string
   - `ADMIN_PASSWORD` — your own password (must be at least 8 characters)
3. Apply it:

```bash
docker compose up -d --force-recreate backend
```

If `.env` exists it overrides the defaults automatically. If it doesn't, the defaults are used. **Never commit `.env`** — it's already git-ignored.

## Troubleshooting

| Problem                                         | Fix                                                                                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `docker compose up` fails / hangs               | Make sure Docker Desktop is running (whale icon), then retry                                                                             |
| Port 3000 or 5000 already in use                | Close the other app using that port, or change the port in `docker-compose.yml`                                                          |
| Page won't load after starting                  | Wait ~15 seconds — the backend takes a moment to connect to the database. Check with `docker compose ps` (all should say `running`/`Up`) |
| Pictures missing                                | You're offline — demo images come from the internet                                                                                      |
| Admin login says "Invalid username or password" | You (or someone) changed `ADMIN_PASSWORD` in `shopit-backend/.env`. Use that value instead                                               |
| Changed `.env` but nothing happened             | Containers only read `.env` at startup — run `docker compose up -d --force-recreate backend`                                             |

## Tech stack (for the curious)

- **Frontend:** Next.js 15, React 19, Tailwind CSS, Redux Toolkit, Axios
- **Backend:** Node.js 20, Express, TypeScript, Mongoose, JWT auth, bcrypt
- **Database:** MongoDB 7
- **Packaging:** Docker Compose (3 services: frontend, backend, database)
