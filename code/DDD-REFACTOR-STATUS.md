# DDD Refactor — Status & Handoff

> Companion to [DDD-REFACTORING-GUIDE.md](DDD-REFACTORING-GUIDE.md). This file is the source of truth for **what is done** and **what to do next**. Read it fully before making changes.

- **Guide:** [DDD-REFACTORING-GUIDE.md](DDD-REFACTORING-GUIDE.md) (target architecture + migration order §14)
- **Backend root:** `code/server/SocialMedia/`
- **Solution:** `SocialMedia.sln` (projects target `net9.0`; SDK 10.0.300 installed)

---

## How to work on this refactor

**Ground rules (follow these exactly):**

1. **Incremental only.** One phase (or slice) at a time. Do **not** do a big-bang rewrite or vertical-slice rewrite.
2. **No DB migration unless unavoidable.** Keep EF FK column names, cascade behaviors, and table/column names identical so no schema migration is required. Use `HasColumnName(...)` / `ToTable(...)` / shadow FKs to preserve the existing schema.
3. **Keep the build green and all tests passing after every step.** Never move to the next phase with a red build or failing tests.
4. **Grouping stays CQRS-by-entity.** Commands/Queries/Handlers are grouped by entity folder. Do not restructure into vertical slices.
5. **Pause at checkpoints.** After finishing a phase, report briefly (with file links) and ask before starting the next phase.
6. **Don't create markdown docs** unless explicitly asked. Update *this* file's checklist instead.

**Build:**
```powershell
cd C:\Users\ChristofferBrandt\Documents\GitHub\Social-Media\code\server\SocialMedia
dotnet build SocialMedia.sln -v q -clp:ErrorsOnly
```

**Test (run each project separately):**
```powershell
dotnet test SM.Application.IntegrationTests/SM.Application.IntegrationTests.csproj --nologo -v q
dotnet test SM.Application.UnitTests/SM.Application.UnitTests.csproj --nologo -v q
dotnet test SM.Domain.UnitTests/SM.Domain.UnitTests.csproj --nologo -v q
```

**Green baseline:** 14 integration + 34 application unit + 3 domain unit tests — all passing.

**Environment notes:**
- Windows PowerShell — chain commands with `;`, not `&&`.
- Integration tests use the EF Core **InMemory** provider (`IntegrationTestFixture`). Production uses `UseSqlServer`.
- `NU1900` warnings (TenstarAB feed) are benign / pre-existing — ignore.
- EF `ModelSnapshot` has known/accepted drift (still references old `SM.Domain.Messages.*` type strings). Runtime maps by CLR type + `ToTable`/`HasColumnName`, so it works. Regenerate the snapshot on the next `dotnet ef migrations add`.

---

## Target bounded contexts

`Identity` · `Content` · `Messaging` · `SocialGraph` · `Media` · `Notifications`

The `User` God Entity has been fully decomposed. Other contexts reference `User` **only by `Guid`** (no navigation properties into Identity).

---

## Progress checklist (migration order — guide §14)

| # | Phase | Status |
|---|-------|--------|
| 1 | Add tests | ✅ Pre-existing |
| 2 | Application / CQRS layer | ✅ Done |
| 3 | Extract Content (`SM.Domain.Content`) | ✅ Done |
| 3b| Remove navigation abuse (no Content→Identity navs) | ✅ Done |
| 4 | Extract Messaging (`SM.Domain.Messaging`) | ✅ Done (dormant) |
| 5 | Extract Social Graph (`SM.Domain.SocialGraph`) | ✅ Done |
| 6 | **Domain Events expansion** | ✅ Done (in-process) |
| 7 | Split DbContexts | ✅ Done |
| 8 | Split databases (handlers wired to split contexts) | ✅ Done |
| 9–12 | Extract Feed / Messaging / Search / Media services | 🟨 Feed persistence and in-process projection boundary + Messaging persistence, EF migration metadata, and conversation reads and writes + Media context slices complete |

---

## What's completed (detail)

### Phase 2 — Application / CQRS layer ✅
Commands / Queries / Handlers exist, grouped by entity folder under `SM.Application`.

Identity token lifecycle is now domain-owned: `Token.Create` and `Token.Rotate` encapsulate refresh-token state, while authentication handlers no longer assign token properties directly.

### Phase 3 — Extract Content ✅
- `Post`, `Comment`, `Reaction`, `ReactionType` moved to `SM.Domain.Content`.
- `Content` value object renamed → `ContentText` (`SM.Domain.Content.ValueObjects`).
- Old `SM.Domain/Reactions` folder removed.

### Phase 3b — Remove navigation abuse ✅
Content context has **no** navigation into Identity — only FK `Guid`s.
- Removed `User.AuthoredPosts` / `AuthoredComments` / `Reactions`.
- Removed child-side cross-context navs `Post.Author`, `Comment.Author`, `Reaction.User` (kept `AuthorId` / `UserId` `Guid`s).
- EF configs use `HasOne<User>().WithMany().HasForeignKey(...)` **shadow FKs** — same columns + cascade, no migration.
- Added profile lookup helpers; reaction/comment/feed handlers hydrate author display data via those helpers.

### Phase 4 — Extract Messaging ✅ (dormant)
- New `SM.Domain.Messaging`: `Conversation.cs`, `DirectMessage.cs`, `Events/MessageCreatedDomainEvent.cs`.
- `DirectMessage` inherits `SoftDeletableEntity<Guid>` directly and inlines `Content` / `TimeStamp` / `AuthorId` (no cross-context base sharing).
- `DirectMessage.Create` raises `MessageCreatedDomainEvent` with message, conversation, author, and creation timestamp.
- Shared base was Content-only afterward → moved to `SM.Domain/Content/AuthoredContent.cs` (renamed from `Message`, `[NotMapped]` abstract). `Post` / `Comment` now `: AuthoredContent(id)`.
- `ApplicationDbContext` does `Ignore<AuthoredContent>()`.
- **Deleted** `SM.Domain/Messages/` folder entirely (`SM.Domain.Messages` namespace is gone).
- ⚠️ Messaging is **dormant**: no EF config, no `DbSet`, no handlers yet. Wire up persistence + commands only if messaging is later required.

### Phase 5 — Extract Social Graph ✅
- New `SM.Domain.SocialGraph.Follow` entity (`FollowerId`, `FollowingId`; private ctor + `Follow.Create` factory).
- Removed `User.Following` / `User.Followers`. **`User` God Entity now holds only `Photos` + auth fields.**
- `FollowConfiguration` maps `Follow` onto the existing `Follows` table with the same schema: `FollowerId`→`FollowersId`, `FollowingId`→`FollowingId`; composite PK; `HasIndex(FollowingId)`; two `HasOne<User>().WithMany()` FKs. No migration required.
- `ApplicationDbContext` temporarily retained for EF migration compatibility and legacy seeding support; runtime code no longer depends on it.
- Rewrote `FollowCommandHandler`, `UnfollowCommandHandler`, `GetProfileQueryHandler`, `GetFeedQueryHandler`, the seeder, and follow integration tests.

### Phase 7 — Split DbContexts ✅
- Added `IdentityDbContext`, `ContentDbContext`, `SocialGraphDbContext`, all inheriting `SocialMediaDbContextBase`.
- Shared `SocialMediaDbContextBase` implements domain event dispatch in `SaveChanges` / `SaveChangesAsync`.
- Registered split contexts in `SM.WebApi.Extensions.ServiceCollectionExtensions` using a shared SQL Server connection string.
- Updated `SM.Application.IntegrationTests.IntegrationTestFixture` to register each split context with InMemory and removed legacy `ApplicationDbContext` registration.
- Rewired handler constructors and queries to use `IDbContextFactory<IdentityDbContext>`, `IDbContextFactory<ContentDbContext>`, and `IDbContextFactory<SocialGraphDbContext>`.
### Phase 6 — Domain Events expansion ✅
- `Post.Create` raises `PostCreatedDomainEvent` with post, author, and creation timestamp.
- `Comment.Create` raises `CommentAddedDomainEvent` with comment, post, author, and creation timestamp.
- `SocialMediaDbContextBase` publishes tracked entity events through MediatR after `SaveChanges` / `SaveChangesAsync`, then clears them.
- In-process application handlers currently process the events; the feed projection is implemented, while notification, search, analytics, and outbox infrastructure remain future work.
- Added domain tests covering both content event contracts in `SM.Domain.UnitTests/ContentDomainEventTests.cs`.

---

## Feed projection checkpoint reached

The first Feed slice is now in place, still in-process and without an outbox or distributed messaging.

- `SM.Domain.Feed.FeedItem` and `FeedDbContext` map the `UserFeedItems` projection table.
- `PostCreatedDomainEvent` fans out feed items to all current followers.
- `GetFeedQueryHandler` pages projection records, then hydrates post and profile data through their owning contexts.
- Integration coverage verifies follow → create post → projected feed read.
- Following an author now backfills the follower's feed with that author's existing, non-deleted posts.

**Decision:** include follow-time backfill in this in-process Feed slice. A later Feed service pass can move it behind an outbox/distributed workflow if needed.

**Schema note:** `UserFeedItems` is a new table. Existing migrations target the retired `ApplicationDbContext`; create a dedicated split-context migration or deployment schema step before enabling this projection against an existing SQL database.

**Persistence checkpoint:** Added `SM.Application/Migrations/Feed/20260824072923_FeedProjection.cs` and the `FeedDbContext` model snapshot. The migration creates only `UserFeedItems` with its composite key and feed paging index.

**In-process projection boundary checkpoint (phase 9):** Added `SM.Application/Feed/FeedProjection.cs` to own projection reads and writes. The feed query, post-created event handler, and follow backfill all use this boundary. Feed pages sort by projection timestamp descending and post ID ascending before pagination. Integration tests cover fan-out, follow-time backfill, and newest-first ordering. This slice uses the existing schema. Distributed delivery and an outbox remain future work.

## Media context slice reached

 Removed `User.Photos` and `Photo.User`; profile, search, post, feed, comment, reaction, and account deletion paths now hydrate or mutate photos through `MediaDbContext` explicitly.
 Updated seed and integration test data setup to write photos through Media.
 Media/profile cross-context hydration is complete for the current in-process application. A later service pass can replace these direct context joins with read models or distributed projections.

## Messaging persistence slice reached

 Added `MessagingDbContext` with `Conversations` and `DirectMessages` mappings, preserving the domain model without Identity navigation properties.
 Registered the context for SQL Server and integration-test InMemory hosting.
 Added dedicated `SM.Application/Migrations/Messaging/20260824000000_MessagingPersistence.cs` migration for the conversation, participant, and direct-message tables.
 Added the first CQRS use case, `SendMessageCommand`, with author and conversation existence checks, exposed through authenticated `POST /api/messages/send` endpoint that derives the author from the access token.
 Added integration coverage for message creation and persistence.
 Conversations now carry explicit participant IDs through `ConversationParticipant` join rows; sending is restricted to participants and returns `403 Forbidden` otherwise.
**Migration metadata checkpoint (phase 10):** EF Core now discovers the existing `20260824000000_MessagingPersistence` migration for `MessagingDbContext`. The designer and snapshot match the current SQL Server model, with the original migration ID and schema operations preserved. Generate the deployment SQL from the backend solution directory:

```sh
dotnet ef migrations script --idempotent --context MessagingDbContext --project SM.Application --startup-project SM.WebApi
```

Deploy this script as part of the SQL Server schema rollout. If the Messaging tables were created manually, reconcile their schema and migration history before running it.

**Conversation creation checkpoint (phase 10):** Authenticated `POST /api/messages/conversations` accepts a `participantIds` array and derives the creator from the access token. The command includes the creator, deduplicates IDs, requires at least one other participant, and checks that all participants exist before persisting the conversation in `MessagingDbContext`. The response contains the conversation ID and participant IDs. HTTP integration tests cover authentication, validation, persistence, and sending to the new conversation. The existing Messaging schema supports this slice.

**Conversation reads checkpoint (phase 10):** Authenticated `GET /api/messages/conversations` lists conversations for the token user. `GET /api/messages/conversations/{conversationId}/messages` returns non-deleted messages, sorted newest first with a message ID tie-breaker, and returns `404 Not Found` for missing conversations and non-members. Both endpoints accept a zero-based `pageNumber` and use the standard backend page size. HTTP integration tests verify membership filtering, pagination, and soft deletion. The existing Messaging schema supports both read queries.

**Read state checkpoint (phase 10):** Authenticated `PUT /api/messages/conversations/{conversationId}/read-through/{messageId}` advances only the token user's read cursor and returns `204 No Content`. Repeated or older updates leave the cursor in place. The command checks membership and requires a visible message from the same conversation. Conversation lists expose the caller's `lastReadMessageId` (null before the first update). The `MessagingReadState` migration adds two nullable columns to `ConversationParticipants` to store the cursor and its timestamp. Deploy it with the same Messaging migration script before enabling the updated API.



---

## Blockers / Open questions

- Feed projection consumes post-created events in-process. Define delivery and retry semantics before extracting a distributed feed worker or adding an outbox.
- Conversation creation, reads, and message sending are wired in-process. Per-participant read state is wired in-process. Messaging service extraction remains open.
- The runtime seed path is now split to `IdentityDbContext`, `ContentDbContext`, and `SocialGraphDbContext` — verify if any legacy `ApplicationDbContext` test project or preview seed logic still needs cleanup.
- Keep `SM.Application.Migration` / EF model snapshot drift as accepted until a later migration pass rather than regenerating now.
- The Media/profile path is now navigation-free: `Photo` exposes only `UserId`, and Identity-side profile hydration queries `MediaDbContext` explicitly.
