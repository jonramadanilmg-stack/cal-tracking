# Sprig Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`days`, `coachMessages`, `coachMemory`, `savedSupplements`, `foodLibrary`, `pendingMeals`) is strictly private to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. Users cannot create or mutate records under another user's `uid`, nor inject oversized strings (`aiNotes > 2000`, `content > 6000`, `imageBase64 > 450000`, `description > 2000`), unbounded arrays (`calorieBlockers > 12`, `meals > 30`), or ghost fields outside strict schema allowlists.
3. Document IDs (`userId`, `dateKey`, `messageId`, `jobId`) must match strict regex and length boundaries.
4. Immutable ownership fields (`uid`, `userId`, `createdAt`) cannot be reassigned after creation, and `pendingMeals` documents require non-empty `description` or `imageBase64`.

## 2. Adversarial Payloads Covered
1. Unauthenticated read/write to `/users/{userId}`.
2. Unverified email (`email_verified == false`) attempting to write a profile or day log.
3. Cross-user read/write (`auth.uid != userId`).
4. Cross-user `list` query without `resource.data.userId == request.auth.uid`.
5. Shadow field injection (`isAdmin: true` or `ghostField: 1`) on `UserProfile` or `PendingMealLog` create/update.
6. Oversized `aiNotes` (> 2000 chars) or oversized `pendingMeals.imageBase64` (> 450000 chars) denial-of-wallet attack.
7. Oversized `calorieBlockers` array (> 12 items) or invalid first element type.
8. Invalid `dateKey` path ID (`../../evil` or 2KB string) on `days/{dateKey}` or `pendingMeals/{jobId}`.
9. Spoofed `userId` inside `DayLog` or `PendingMealLog` body (`data.userId != userId`).
10. Reassigning `uid`, `id`, or `createdAt` on update.
11. Invalid `role` or `status` enum in `coachMessages` / `pendingMeals`.
12. Unbounded `meals` array (> 30) in `DayLog` or empty `pendingMeals` record lacking both `description` and `imageBase64`.
