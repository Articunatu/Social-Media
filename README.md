# Social Media

A full-stack social media application built as a personal project to explore clean architecture patterns, CQRS, and modern web development practices.

## Features

- Create, view, and delete posts
- Comment on posts
- React to posts
- User profiles with post history, user search, and follow/unfollow
- Photo uploads and profile pictures
- Personalized, paginated feed and an Explore view
- Direct messages with conversation history and read status
- JWT-based authentication with refresh tokens

## Tech Stack

### Backend (.NET 11 / C#)
| Concern | Choice |
|---|---|
| Framework | ASP.NET Core 11 — Minimal API |
| Architecture | Clean Architecture + DDD + CQRS (MediatR) |
| Database | Microsoft SQL Server via Entity Framework Core 11 |
| Authentication | JSON Web Tokens (custom, no Identity package) |
| Validation | FluentValidation + EF Core configurations |
| Testing | xUnit, FluentAssertions, EF Core InMemory |

### Frontend (Next.js 15 / TypeScript)
| Concern | Choice |
|---|---|
| Framework | React 19 via Next.js 15 |
| Styling | Tailwind CSS + DaisyUI |
| Server state | TanStack Query v5 |
| HTTP client | Axios |

## Project Structure

```
code/
├── client/          # Next.js frontend
└── server/
    └── SocialMedia/
        ├── SM.Domain/                      # Entities, value objects, domain logic
        ├── SM.Application/                 # CQRS handlers, EF Core contexts, migrations
        ├── SM.Infrastructure/              # Cross-cutting concerns (auth, behaviors)
        ├── SM.Persistence/                 # EF Core persistence project
        ├── SM.WebApi/                      # Minimal API endpoints, middleware
        ├── SM.Domain.UnitTests/
        ├── SM.Application.UnitTests/
        └── SM.Application.IntegrationTests/
```

## Getting Started

### Prerequisites
- [.NET 11 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)
- Microsoft SQL Server (local or Docker)

### Backend

The steps below assume a SQL Server database with the existing application schema. The original schema migrations target the legacy `ApplicationDbContext`, which is no longer registered by the API. Provisioning a blank database still requires a separate baseline setup.

From `code/server/SocialMedia`, configure the connection string and a development-only JWT signing key with user secrets:

```bash
dotnet user-secrets set "ConnectionStrings:EfcoreSocials" "<SQL Server connection string>" --project SM.WebApi
dotnet user-secrets set "JwtSettings:TokenKey" "<locally generated signing key of at least 32 bytes>" --project SM.WebApi
dotnet dev-certs https --trust
```

With the EF Core 11 CLI (`dotnet-ef`) installed, apply the messaging migrations and start the HTTPS profile:

```bash
ASPNETCORE_ENVIRONMENT=Development dotnet ef database update --project SM.Application --startup-project SM.WebApi --context MessagingDbContext
dotnet run --project SM.WebApi --launch-profile https
```

The API applies the feed migrations at startup. Swagger is available at `https://localhost:7018/swagger` in development.

### Frontend

```bash
cd code/client
npm install
npm run dev
```

The app starts on `http://localhost:3000` and expects the API at `https://localhost:7018/api`.

## Architecture Notes

The backend follows Clean Architecture with four layers: **Domain**, **Application**, **Infrastructure**, and **Persistence** (presentation is the Web API project).

The API registers EF Core contexts for identity, content, the social graph, the feed, media, and messaging. They share a SQL Server connection string. Handlers use EF Core context factories, and the feed has its own projection.

CQRS is implemented via **MediatR**. The pipeline runs validation and caches queries that explicitly opt in. HTTP request logging runs in Web API middleware, and selected handlers log application events.

Integration tests use **EF Core InMemory**, so coverage of SQL Server constraints and transactions requires testing against SQL Server. Run the test suite with `dotnet test SocialMedia.sln` from `code/server/SocialMedia`.
