# BriefReady Security Specification & Threat Model

## 1. Data Invariants
1. **Private User Isolation**: Every document in `users/{userId}` and `userSettings/{userId}` belongs strictly to the matching authenticated UID (`request.auth.uid == userId`). Cross-user reads, writes, or collection listing are forbidden.
2. **Project Ownership**: Every document in `projects/{projectId}` requires `userId == request.auth.uid` on creation, `existing().userId == request.auth.uid` on read/list/update/delete, and `userId` is immutable across updates.
3. **Evidence Preservation**: `originalRequest` in `projects/{projectId}` is immutable after creation so original client evidence cannot be silently altered.
4. **Verified Writer Requirement**: Standard writes require `request.auth.token.email_verified == true`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `createdAt` is immutable on update.
6. **Bounded Payloads**: All IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), all strings and arrays enforce strict `.size()` limits, and `keys().hasOnly(...)` blocks shadow/ghost fields.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated read on `/projects/proj_1` -> `PERMISSION_DENIED`
2. Authenticated User B reading `/projects/proj_A` owned by User A -> `PERMISSION_DENIED`
3. Authenticated User B listing `/projects` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`
4. Spoofed `userId` on create (`incoming().userId != request.auth.uid`) -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true` or `extraField: 1`) on `users` or `projects` -> `PERMISSION_DENIED`
6. Unverified email write (`email_verified == false`) -> `PERMISSION_DENIED`
7. Client-forged `createdAt` timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`
8. Mutating immutable `originalRequest` or `userId` on update -> `PERMISSION_DENIED`
9. Oversized document ID (`1500` chars) or invalid characters (`../evil`) -> `PERMISSION_DENIED`
10. Oversized `projectName` (> 200 chars) or `originalRequest` (> 20000 chars) -> `PERMISSION_DENIED`
11. Unbounded deliverables/requirements array (> 50 items) -> `PERMISSION_DENIED`
12. Cross-user `users` collection listing (`list /users`) -> `PERMISSION_DENIED`
