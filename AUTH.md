# UniVerse Authentication and Google Login Setup

This guide explains how to configure Google Login credentials for UniVerse Workspace and how the current project authentication works.

> **Current-project note:** Google Login is wired into the login screen, but it stays disabled until `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` are configured and both development processes are restarted. Django and JWT are not used by this repository.

Google Login is wired into the login screen, but it stays disabled until `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` are configured and both development processes are restarted. Django and JWT are not used by this repository.

## 1. Current UniVerse Authentication Flow

The active flow is:

1. A user selects **Student** or **Teacher** on the login page.
2. The frontend sends this JSON request to the backend:

   ```json
   {
     "role": "student",
     "email": "student@example.com"
   }
   ```

3. The backend route `POST /api/auth/login` checks that the role is `student` or `teacher` and that an email was provided.
4. The backend queries the `students` table for students or the `instructors` table for teachers.
5. If a matching record exists, the backend returns the user profile and department.
6. The React app displays the authenticated workspace using in-memory state.
7. Dashboard data is loaded from `GET /api/dashboard?role=...&id=...`.

When Google Login is configured, the frontend sends the Google ID token and selected role to `POST /api/auth/google`. The Node backend verifies the token with `google-auth-library`, requires a verified email, and looks up that email in the matching MySQL table.

If the verified Google email is not found and the selected role is **Student**, the API returns `needsProfile`. UniVerse then asks for the student’s name, study branch, and enrollment year. Submitting that form calls `POST /api/auth/google/register`; the backend creates the student, assigns the branch’s course sections, creates attendance sessions and exam results, and calculates dashboard attendance, GPA, and credits from those records.

The email route is suitable for the demo but does not verify a password or issue a persistent session. Google ID tokens are verified server-side when configured, but the app currently keeps the returned user in React memory rather than issuing a persistent session or JWT.

## Project Folder Layout

The project keeps the two applications in separate folders:

```text
campus manage/
├─ frontend/
│  ├─ src/
│  ├─ index.html
│  ├─ vite.config.ts
│  └─ tsconfig.json
├─ backend/
│  ├─ server.mjs
│  └─ db/
├─ .env
└─ package.json
```

The frontend calls `/api/...` routes. Vite proxies those requests to the backend at `http://localhost:3001` during development. The backend reads the root `.env` file and connects to MySQL.

Run both parts from the project root in separate terminals:

```bash
npm run api
npm run dev
```

## 2. Google Cloud Console Setup

Use the official [Google Cloud Console](https://console.cloud.google.com/).

### Step 1: Open Google Cloud Console

1. Open <https://console.cloud.google.com/>.
2. Sign in with the Google account that will own the UniVerse project.

### Step 2: Create or select a project

1. At the top of the page, open the project selector.
2. Select an existing project, or click **New Project**.
3. Give it a recognizable name such as `UniVerse Campus Management`.
4. Click **Create** and make sure the new project is selected.

### Step 3: Open Google Auth Platform

1. In the Cloud Console search bar, search for **Google Auth Platform**.
2. Open **Google Auth Platform**.
3. If Google asks you to configure the platform, start the setup wizard.

See Google’s [Get your Google API client ID](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) guide.

### Step 4: Configure branding and the OAuth consent screen

1. Enter the application name: `UniVerse` or your final product name.
2. Select a support email.
3. Add an application logo if you have one.
4. Add the developer contact email address.
5. Save and continue through each consent-screen step.

Request only the minimum identity scopes needed for login. Do not request Drive, Gmail, or other Google APIs unless the application really needs them.

### Step 5: Configure the audience

1. Choose **Internal** only if the app is restricted to a supported Google Workspace organization.
2. Choose **External** if normal Google accounts may sign in.
3. If the app is in testing mode, add every tester under **Test users**.
4. Save the audience configuration.

### Step 6: Create the OAuth client

1. In Google Auth Platform, open **Clients**.
2. Click **Create client**.
3. Select **Web application** as the application type.
4. Give the client a name such as `UniVerse Web Development`.

### Step 7: Configure authorized JavaScript origins

Add the origin where the browser loads the UniVerse frontend. Example:

```text
http://localhost:5173
```

For production, an example is:

```text
https://your-domain.com
```

These are examples only. Use the actual URLs. An origin includes the scheme, hostname, and port when needed; it does not include `/login`, a query string, or a callback path.

### Step 8: Configure redirect URIs only if the code uses them

The current UniVerse implementation uses the Google Identity Services prompt/callback flow, not a redirect callback, so there is currently no callback URL to register.

If a future implementation uses a redirect-based OAuth flow, add the exact backend callback URL, for example:

```text
https://api.your-domain.com/auth/google/callback
```

Do not register this example unless the backend really implements that route. Google requires an exact match.

### Step 9: Save and copy the client ID

1. Save the Web application client.
2. Copy the generated client ID.
3. It normally ends with `apps.googleusercontent.com`.
4. Store it as `GOOGLE_CLIENT_ID` only after Google Login has been implemented in the application.

Never publish a client secret in frontend code or commit it to Git.

## 3. Credential Reference

| Credential | Purpose | Where to obtain it | Status in this project |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Identifies the web application to Google and verifies the backend token audience | Google Cloud Console → Google Auth Platform → Clients → Web application | Required for Google Login |
| `GOOGLE_CLIENT_SECRET` | Server-side secret for an authorization-code flow | The same Google OAuth Web client | Optional; not used currently |
| `DJANGO_SECRET_KEY` | Signs Django sessions and security values | Generate securely if using Django | Not applicable; this project uses Node.js |
| `DB_NAME` | MySQL database name | Database provider or administrator | Required now |
| `DB_USER` | MySQL username | Database provider or administrator | Required now |
| `DB_PASSWORD` | MySQL password | Database provider or administrator | Required now |
| `DB_HOST` | MySQL hostname | Database provider or administrator | Required now |
| `DB_PORT` | MySQL port, normally `3306` | Database provider or administrator | Required now |

The current `.env.example` also contains `API_PORT` for the Node API and `DB_EMAIL` as a local demo/reference setting. `DB_EMAIL` is not read by the current login route.

## 4. Google OAuth Configuration Explained

### Authorized JavaScript origins

This is the browser origin allowed to use Google Identity Services. It includes `http` or `https`, the hostname, and the port when needed. It must not include a path such as `/login`.

### Authorized redirect URIs

This is the exact URL Google may send the browser to after a redirect-based OAuth flow. It includes the complete callback path. The current project has no Google callback route.

### Development and production examples

These values are examples only:

```text
Development frontend: http://localhost:5173
Development backend:  http://localhost:8000

Production frontend:  https://your-domain.com
Production backend:   https://api.your-domain.com
```

This repository currently uses Vite on port `5173` and the Node API on port `3001`, not Django on port `8000`. Use the actual URLs from your deployment.

For a JavaScript callback flow, register the frontend origin. For a redirect flow, register the backend callback URL too. The frontend origin and backend callback URL are different settings.

### Localhost

Register the exact local origin, including the port. `http://localhost:5173` and `http://127.0.0.1:5173` are different origins and must be registered separately if both are used.

### Production

Register the exact HTTPS frontend origin. If the API is on another host, keep the frontend origin as the JavaScript origin and add a backend callback only when the selected OAuth flow actually uses one.

### Fix `redirect_uri_mismatch`

1. Read the URI shown in the Google error.
2. Compare it character-for-character with Google Console.
3. Check `http` versus `https`, hostname, port, callback path, and trailing slash.
4. Save the configuration and retry.

### Fix `origin_mismatch`

1. Compare the browser address bar with **Authorized JavaScript origins**.
2. Remove paths such as `/login` from the origin entry.
3. Register both development and production origins if both are used.
4. Confirm the client ID belongs to the selected Google Cloud project.

## 5. Configure the `.env` File

### Where `.env` is located

Create `.env` in the project root beside `package.json` and the `frontend/` and `backend/` folders:

```text
campus manage/
├─ .env
├─ .env.example
├─ package.json
├─ frontend/
└─ backend/
```

### Safe example

These are placeholders, not real credentials:

```dotenv
# MySQL settings used by the current Node API
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=replace_with_your_mysql_password
DB_NAME=campus_db

# API settings used by the current Node API
API_PORT=3001
DB_EMAIL=your_test_user@example.com

# Future Google Login settings; unused until Google Login is implemented
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
# GOOGLE_CLIENT_SECRET=your-server-side-secret-if-your-flow-requires-one

# Not used by this Node project; only relevant if migrated to Django
# DJANGO_SECRET_KEY=generate-a-new-long-random-value
```

### Replacing values safely

1. Copy `.env.example` to `.env`.
2. Replace placeholders with values from your own database or Google project.
3. Keep one variable per line.
4. Do not add spaces around `=`.
5. Avoid quotation marks unless your environment loader needs them.
6. Do not paste a Google Console URL into `GOOGLE_CLIENT_ID`.
7. Never put `GOOGLE_CLIENT_SECRET` in React source code.

The `npm run api` script loads `.env` with Node’s `--env-file=.env` option. Vite exposes the `VITE_GOOGLE_CLIENT_ID` value to the frontend during startup.

### Protect `.env`

1. Ensure `.env` is listed in `.gitignore`.
2. Commit only safe placeholders in `.env.example`.
3. Never commit passwords, client secrets, or private keys.
4. If a secret was committed, rotate it immediately and remove it from repository history.

### Development and production values

Use separate environment values for development and production. Local `.env` can point to local MySQL, while the production host should receive secrets through its secret manager. Separate Google clients for development and production are recommended.

After changing `.env`, stop and restart both the API and Vite development server. Variables are read when each process starts.

## 6. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen configured.
- [ ] Test users added if required.
- [ ] OAuth Client ID generated.
- [ ] Authorized JavaScript origins configured.
- [ ] Redirect URIs configured if the selected flow requires them.
- [ ] `GOOGLE_CLIENT_ID` added to `.env`.
- [ ] `GOOGLE_CLIENT_SECRET` added if required by the selected server-side flow.
- [ ] MySQL credentials configured.
- [ ] Database connectivity verified with `/api/health`.
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on the production domain.
- [ ] Backend Google ID-token verification implemented.
- [ ] Application session or JWT authentication verified.

## 7. Troubleshooting

### Error 400: `redirect_uri_mismatch`

The callback URL sent by the application does not exactly match a Google Console redirect URI. Compare the complete URL, port, path, scheme, hostname, and trailing slash. The current project has no Google callback route yet.

### Error 403: `access_denied`

The user may not be permitted to use the app. Check whether the OAuth app is external, whether it is in testing mode, and whether the account is listed under test users.

### Invalid Google Client ID

Confirm that the value is a Web application client ID from the selected project, ends in `apps.googleusercontent.com`, and was copied without spaces or quotes.

### OAuth consent screen not configured

Complete application branding, audience, contact information, and consent-screen settings in Google Auth Platform. Add test users for an external app in testing mode.

### App in testing mode or user not a test user

Add the exact Google email address under **Test users**, or publish the app after completing Google’s verification requirements.

### Invalid or expired Google ID token

The backend must verify the token signature, issuer, audience, expiry, and required claims. Do not trust a decoded email without signature verification. Confirm that the frontend sends a fresh credential to the correct endpoint.

### CORS errors

The current backend allows `http://localhost:5173`. If the frontend uses another origin, update the backend CORS configuration deliberately and add the exact production origin. Avoid `*` when credentials are used. Restart the API after changes.

### Django database connection errors

This project does not currently use Django. If Django is added later, verify `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`, confirm MySQL is running, install the MySQL driver, and run Django’s database checks or migrations.

### JWT authentication failures

The current project does not issue or verify JWTs. If JWT is added later, verify that the backend signs tokens with a server-only key, the frontend sends `Authorization: Bearer <token>`, the token has not expired, and issuer/audience settings match.

## 8. Official Documentation

- [Google Cloud Console](https://console.cloud.google.com/)
- [Get a Google API client ID](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
- [Google Identity Services JavaScript reference](https://developers.google.com/identity/gsi/web/reference/js-reference)
- [Integrate Sign in with Google](https://developers.google.com/identity/gsi/web/guides/integrate)
- [Display the Sign in with Google button](https://developers.google.com/identity/gsi/web/guides/display-button)
- [Google server-side sign-in flow](https://developers.google.com/identity/sign-in/web/server-side-flow)

## Credentials I Need to Configure Manually

The current application requires the MySQL values below to run the Node API. Google credentials are required when you want to activate the Google button.

| `.env` variable | Where to obtain it | Mandatory now? |
|---|---|---|
| `DB_HOST` | MySQL provider or database administrator | **Yes** |
| `DB_PORT` | MySQL provider; normally `3306` | **Yes** |
| `DB_USER` | MySQL provider or database administrator | **Yes** |
| `DB_PASSWORD` | MySQL provider or database administrator | **Yes** |
| `DB_NAME` | MySQL provider or database administrator | **Yes** |
| `API_PORT` | Choose the API port; current default is `3001` | Recommended |
| `DB_EMAIL` | Choose a safe demo/test email if needed | No; not read by the current login route |
| `GOOGLE_CLIENT_ID` | Google Cloud Console → Google Auth Platform → Clients → Web application; used by the Node token verifier | **Yes for Google Login** |
| `VITE_GOOGLE_CLIENT_ID` | Copy the same Web client ID into the Vite environment | **Yes for the visible Google flow** |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth Web client | No; only if a future flow requires it |
| `DJANGO_SECRET_KEY` | Generate securely if migrated to Django | No; Django is not used |

Never include real passwords, Google client secrets, Django keys, or other private values in this document or in `.env.example`.
