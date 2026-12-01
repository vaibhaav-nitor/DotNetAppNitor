# Electric Equipment

Inventory app for electrical equipment, organised as **Category → Group → Equipment**.

| | |
|---|---|
| Backend | ASP.NET Core 10 Web API, EF Core 10 (SQL Server; SQLite for local dev), JWT auth, BCrypt password hashing |
| Frontend | Angular 22 (standalone components, signals), Bootstrap 5.3 |
| Packaging | Docker (non-root images), docker compose, Kubernetes manifests |

```
Browser ──► nginx / ng-serve ──/api──► ASP.NET Core API ──► SQL Server
            (serves the UI)            (JWT, EF Core)
```

The browser only ever talks to one origin. `/api` is forwarded to the backend by `ng serve` (dev) or by nginx
(Docker / Kubernetes), so **there is no backend URL baked into the UI** and no CORS to configure.

## Run locally (no Docker, no SQL Server needed)

Prerequisites: [.NET 10 SDK](https://dotnet.microsoft.com/download) and Node.js 22+.

```powershell
# terminal 1 - API on http://localhost:5000  (SQLite file, sample data, admin user)
cd backend
dotnet run

# terminal 2 - UI on http://localhost:4200
cd frontend
npm install
npm start
```

Open http://localhost:4200 and sign in with **admin / Admin@12345** (seeded by the `local` profile in
`Properties/launchSettings.json`), or create your own account on the register page.

## Run with Docker Compose (bundled or managed database)

```powershell
copy .env.example .env      # then edit .env, see the two database options below
docker compose up -d --build
```

Pick **one** database option in `.env`:

| Option | Set in `.env` |
|---|---|
| **A. Bundled SQL Server container** (local / demo) | `COMPOSE_PROFILES=local-db` and a complex `DB_PASSWORD` |
| **B. Managed database** (RDS, Azure SQL, ...) | comment out `COMPOSE_PROFILES` and set `DB_CONNECTION_STRING=Server=...;Database=...;User Id=...;Password=...` |

With option B no database container is started. In both cases also set `JWT_KEY` (>= 32 chars) and `ADMIN_PASSWORD`.

Open http://localhost (or `WEB_PORT` from `.env`). The API is not published on the host; it is only reachable
through the UI container at `/api`.

## Deploy to Kubernetes

```powershell
# 1. build and push the images (change the repository to yours and keep the manifests in sync)
docker build -t <registry>/electric-equipment-api:1.0.0 ./backend
docker build -t <registry>/electric-equipment-ui:1.0.0  ./frontend
docker push <registry>/electric-equipment-api:1.0.0
docker push <registry>/electric-equipment-ui:1.0.0

# 2. secrets (never commit real values - see manifest/secret.example.yaml)
kubectl create secret generic backend-secrets `
  --from-literal=ConnectionStrings__Database='Server=<host>,1433;Database=<db>;User Id=<user>;Password=<pw>;TrustServerCertificate=True' `
  --from-literal=jwtConfig__Key='<random string, at least 32 characters>' `
  --from-literal=Seed__AdminUserName='admin' --from-literal=Seed__AdminPassword='<strong password>'

# 3. apply (edit the image names in backend.yaml / frontend.yaml first)
kubectl apply -f manifest/configmap.yaml -f manifest/backend.yaml -f manifest/backend-service.yaml `
              -f manifest/frontend.yaml -f manifest/frontend-service.yaml -f manifest/NetworkPolicy.yaml
kubectl get svc frontend-service        # public address of the UI
```

The API creates / migrates its own schema on start-up (with retries while the database comes up), exposes
`/health/live` and `/health/ready` for probes, and is stateless, so it can run with several replicas.

## Configuration (environment variables)

| Variable | Purpose | Default |
|---|---|---|
| `ConnectionStrings__Database` | Database connection string | required |
| `Database__Provider` | `SqlServer` or `Sqlite` | `SqlServer` |
| `Database__AutoMigrate` | Create / migrate the schema at start-up | `true` |
| `jwtConfig__Key` | Token signing key, **≥ 32 characters** | required |
| `jwtConfig__Duration` | Token lifetime (minutes) | `60` |
| `Auth__AllowRegistration` | Allow self sign-up | `true` |
| `Seed__AdminUserName` / `Seed__AdminPassword` | Create this user at start-up if missing | – |
| `Seed__SampleData` | Insert demo categories / equipment into an empty DB | `false` |
| `Cors__AllowedOrigins` | Comma separated origins, only if the UI is on another origin | – |
| `ForwardedHeaders__Enabled` | Trust `X-Forwarded-*` from the proxy (needed for per-client rate limits) | `false` |
| `BACKEND_URL` *(UI container)* | Where nginx forwards `/api` | `http://dotnetcoreapi:8080` |

## API overview

All endpoints except `auth/login` and `auth/register` require `Authorization: Bearer <token>`.
Errors are RFC 7807 JSON (`title`, `detail`, or `errors` for validation) with proper status codes (400/401/404/409/429).

| Method & path | |
|---|---|
| `POST /api/auth/register`, `/login` | returns `{ token, expiresAtUtc, userName }` (rate limited) |
| `POST /api/auth/change-password`, `GET /api/auth/me` | |
| `GET/POST /api/categories`, `GET/PUT/DELETE /api/categories/{id}` | delete is refused while it has groups |
| `GET/POST /api/groups?categoryId=`, `GET/PUT/DELETE /api/groups/{id}` | delete is refused while it has equipment |
| `GET /api/equipment?search=&categoryId=&groupId=&page=&pageSize=`, `POST`, `GET/PUT/DELETE /{id}` | paged, name and part ID are unique |
| `GET /api/dashboard` | totals, equipment per category, recent items |
| `GET /health/live`, `/health/ready` | probes |

## Database changes

Schema changes use EF Core migrations (generated for SQL Server):

```powershell
cd backend
dotnet ef migrations add <Name> -o Data/Migrations
```

> The data model was redesigned (hashed passwords, unique names, one Group per equipment). It is **not** schema-compatible
> with the previous version of this app, so point it at a new, empty database.
