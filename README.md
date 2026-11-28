# Vaultly

Vaultly is a responsive password vault built with Next.js, Express, and MongoDB. It stores account details in a personal vault, checks saved-password strength and reuse, and provides an administrator console for account management.

The site includes a dark dashboard, password health cards, a CSS 3D vault illustration, responsive layouts, and a footer credit linking to [Developer Rimon's portfolio](https://portfoliodesign2.vercel.app/).

## Features

- Register and sign in with an email address and master password.
- Save account title, username, website, category, notes, and favorite status.
- Search and filter saved entries, reveal or copy a password, and update or delete entries.
- Generate a random password in the browser with the Web Crypto API.
- Review weak and reused password indicators, recent activity, and an overall vault score.
- Use the admin sign-in page at `/admin/login` and account console at `/admin`.
- Search account emails, see account creation dates and saved-entry counts, and delete an account with its vault entries.
- View the site on desktop, tablet, and mobile layouts.

Administrators cannot view user master passwords. Master passwords are verified with bcrypt hashes, and saved vault passwords are encrypted at rest. Admin account listing responses contain account metadata and entry counts only.
This is the live link=https://password-sigma-fawn.vercel.app/
## Project layout

```text
.
├── backend/                 Express API and MongoDB models
│   └── src/
│       ├── routes/           Auth, vault, and admin routes
│       ├── middleware/       Session and admin access checks
│       ├── models/           User and encrypted vault-entry schemas
│       ├── config.js          Environment validation
│       ├── crypto.js          AES-GCM encryption and password checks
│       └── server.js          API server and health endpoint
├── frontend/                Next.js App Router website
│   ├── app/                  Dashboard, sign-in, and admin pages
│   ├── next.config.js         Render API proxy rewrite for production
│   └── vercel.json            Vercel build settings
├── render.yaml               Render API service blueprint
└── .env.example              Local backend environment template
```

## How the app is put together

### Frontend

The frontend uses Next.js App Router and React. `frontend/app/vault-app.js` contains the vault dashboard and sign-in flow. `frontend/app/admin-page.js` and `frontend/app/admin-login-page.js` implement the admin console and admin sign-in. Shared responsive styling and the CSS 3D illustration are in `frontend/app/globals.css`.

The browser calls the API with `credentials: "include"` so the HTTP-only session cookie is sent. During local development, API requests go to `http://localhost:4000`. In production, requests use `/api/...` on the Vercel site and Next.js rewrites them to Render. This keeps browser requests same-origin and avoids exposing the Render API URL in frontend JavaScript.

### Backend

The backend is an Express API connected to MongoDB with Mongoose. It uses Helmet security headers, CORS, JSON request limits, and rate limiting for sign-in and registration endpoints. The `/api/health` endpoint is used for Render health checks.

Sessions use a signed JWT in an HTTP-only cookie. Authenticated requests look up the current user and role in MongoDB. Deleting an account therefore invalidates its future authenticated requests as well as deleting its vault entries.

### Password and data protection

- User master passwords are hashed with bcrypt and are never returned from the API.
- Saved vault passwords are encrypted with AES-256-GCM before MongoDB stores them.
- The encryption key is provided through `ENCRYPTION_KEY`; the API decrypts an entry only when its owner requests reveal or copy.
- An HMAC fingerprint and a strength score are used for reuse and strength indicators. The raw saved passwords are not needed to render those indicators.
- Admin endpoints return account email, role, creation date, and entry count. They do not expose master-password hashes or vault-password fields.
- Deleting a user removes their account and associated vault entries.

The encryption key is required to decrypt saved vault entries. Keep it private and maintain a secure backup. Losing it makes existing encrypted entries unrecoverable. A compromised running API or stolen encryption key can expose vault data, so use HTTPS and protect the Render and MongoDB credentials.

## Requirements

- Node.js 24.x
- npm
- MongoDB, either local or MongoDB Atlas

Next.js 16 requires Node.js 20.9 or later; this project is configured for Node 24.x on Render and Vercel. See the [Next.js installation requirements](https://nextjs.org/docs/app/getting-started/installation), [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), and [Render Node.js version settings](https://render.com/docs/node-version).

## Run locally

1. Copy `.env.example` to `backend/.env`.
2. Set `MONGODB_URI` and `MONGODB_DB` for your MongoDB instance.
3. Set `JWT_SECRET` to a fresh random value of at least 32 bytes.
4. Set `ENCRYPTION_KEY` to a base64-encoded random 32-byte key. Generate one with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

5. Keep `WEB_ORIGIN=http://localhost:3000` for local use. `PORT` defaults to `4000`.
6. Install the root and app dependencies:

   ```sh
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   ```

7. Start the API and web app:

   ```sh
   npm run dev
   ```

8. Visit [http://localhost:3000](http://localhost:3000). Create a user account or use the admin credentials configured in `backend/.env` at `/admin/login`.

Admin setup is optional for local development. Set both `ADMIN_EMAIL=admin@gmail.com` and `ADMIN_PASSWORD` in `backend/.env`; the API provisions that address with the admin role when it starts. In production, the admin password must be at least 16 bytes. Never commit `.env` files.

## Deploy the API to Render

The root `render.yaml` defines a Node web service with `backend/` as its root, `npm ci` as the build command, `npm start` as the start command, and `/api/health` as the health check. It also asks Render to generate `JWT_SECRET` and `ENCRYPTION_KEY` and prompts for the private values it cannot generate, such as `MONGODB_URI`, `WEB_ORIGIN`, and `ADMIN_PASSWORD`. Render supports these settings in [Blueprint YAML](https://render.com/docs/blueprint-spec), and web services must listen on the assigned `PORT` and a public interface ([web service docs](https://render.com/docs/web-services)).

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Create or prepare a Vercel project for the `frontend/` directory and choose its production domain, for example `https://your-vault.vercel.app`.
3. In Render, create a Blueprint from the repository and review `render.yaml`.
4. Supply `MONGODB_URI` from MongoDB Atlas, the exact Vercel site URL as `WEB_ORIGIN`, and a unique admin password of at least 16 bytes. Keep Atlas network access limited to the service where possible.
5. Deploy the Render service. Copy its HTTPS origin, such as `https://vaultly-api.onrender.com`; do not add `/api` or a trailing slash.

The Blueprint selects Render's Free plan to avoid choosing a paid service for you. Free Render web services spin down after 15 minutes without traffic and can take about a minute to start again; see [Render's Free instance limits](https://render.com/docs/free). Choose a paid plan in Render if you need the API to stay warm for production use.

## Deploy the frontend to Vercel

Vercel supports deploying a subdirectory from a repository by setting a project root directory ([monorepo docs](https://vercel.com/docs/monorepos)). The included `frontend/vercel.json` declares the Next.js framework and npm build commands.

1. Import the same repository as a Vercel project.
2. Set **Root Directory** to `frontend` and select Node.js `24.x` in the project settings. Vercel detects the Next.js app and uses the frontend lockfile.
3. Add `API_PROXY_URL` to the Vercel project environment variables for Production and any Preview environment you use. Set it to the Render API origin, such as `https://vaultly-api.onrender.com`, without a trailing slash. Do not prefix it with `NEXT_PUBLIC_`.
4. Deploy or redeploy the frontend.

`frontend/next.config.js` rewrites `/api/:path*` to the `API_PROXY_URL` origin. Next.js rewrites proxy requests while keeping the browser URL on the Vercel site; see the [Next.js rewrites documentation](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites). The backend uses secure production cookies with `SameSite=None`, and CORS is restricted to the configured `WEB_ORIGIN` value(s). For multiple allowed origins, separate exact origins with commas.

For local frontend work, `frontend/.env.example` shows the `NEXT_PUBLIC_API_URL=http://localhost:4000` setting. Leave `NEXT_PUBLIC_API_URL` unset on Vercel so production uses the same-origin proxy.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Render/API | MongoDB connection string. |
| `MONGODB_DB` | Render/API | Database name. |
| `JWT_SECRET` | Render/API | Signs session tokens; at least 32 bytes. |
| `ENCRYPTION_KEY` | Render/API | Base64-encoded 32-byte AES key. Preserve it to read existing vault entries. |
| `WEB_ORIGIN` | Render/API | Exact allowed frontend origin(s), comma-separated if needed. |
| `PORT` | Render/API | HTTP port; Render supplies this automatically. |
| `NODE_ENV` | Render/API | Use `production` on Render. |
| `ADMIN_EMAIL` | Render/API | Admin account email; use `admin@gmail.com` for this setup. |
| `ADMIN_PASSWORD` | Render/API | Admin bootstrap password; use a private value of at least 16 bytes in production. |
| `API_PROXY_URL` | Vercel/Next build | Render API origin used by the Next.js rewrite. Keep this server-side. |
| `NEXT_PUBLIC_API_URL` | Local frontend | Optional direct API origin for local development; leave unset on Vercel. |

## API outline

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Render health check. |
| `POST /api/auth/register` | Create a user account. |
| `POST /api/auth/login` | Sign in to a personal vault. |
| `POST /api/auth/admin-login` | Sign in only to the configured admin account. |
| `POST /api/auth/logout` | Clear the session cookie. |
| `GET /api/auth/me` | Return the signed-in user's email and role. |
| `/api/vault` | List, add, update, and delete the signed-in user's vault entries. |
| `POST /api/vault/:id/reveal` | Decrypt one of the signed-in user's own entries. |
| `GET /api/admin/users` | Admin-only account metadata and entry counts. |
| `DELETE /api/admin/users/:id` | Admin-only account and vault-entry deletion. |

## Current limits

- Password reset, MFA, and account verification emails are not implemented.
- The server holds the vault encryption key, so this is not zero-knowledge encryption.
- Strength checks are local rules for guidance and do not replace a security audit.
- Admins can manage accounts but cannot read users' master passwords.
<<<<<<< HEAD
=======

>>>>>>> 3553ca617b209b08131dc29a431a8acd664d0f91
