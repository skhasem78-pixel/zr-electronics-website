# Security Specification — ZR Electronics Firestore Rules

## 1. Data Invariants
1. Public visitors can ONLY read `sections` and `products` where `isPublished == true`.
2. Public visitors can ONLY `create` documents in `inquiries` with `status == 'Pending'` and valid bounded fields; they can NEVER `get`, `list`, `update`, or `delete` any document in `inquiries`.
3. Every `id`, `sectionId`, and `productId` must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars).
4. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time` on write, and `createdAt` + `id` + `sectionId` remain immutable on update.
5. `settings/admin` and `admins/*` are strictly inaccessible to non-admins, and client writes to `admins/*` are permanently blocked.
6. Admin privilege verification checks `request.auth.token.email_verified == true` before evaluating allowed admin email addresses or `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Inquiry List**: Public visitor queries `list` on `/inquiries` -> DENIED (`allow list: if isAdmin()`).
2. **Unauthenticated Inquiry Get**: Public visitor fetches `/inquiries/inq-1` -> DENIED.
3. **Spoofed Inquiry Status**: Visitor submits inquiry with `status: 'Completed'` -> DENIED (`incoming().status == 'Pending'`).
4. **Shadow Field Injection on Inquiry**: Visitor submits inquiry with extra key `isAdminApproved: true` -> DENIED (`keys().hasOnly(...)`).
5. **Orphaned Section Inquiry**: Visitor submits inquiry referencing non-existent `sectionId: 'fake-section-999'` -> DENIED.
6. **Resource Exhaustion / Oversized Requirement**: Visitor submits 10KB string in `requirement` -> DENIED (`size() <= 1500`).
7. **ID Poisoning**: Visitor creates inquiry with `id: '../../admins/hack'` -> DENIED (`isValidId`).
8. **Unverified Admin Email Spoof**: User with `email: 'skhasem78@gmail.com'` and `email_verified: false` tries to read `/inquiries` -> DENIED.
9. **Public Reads Draft Section**: Visitor tries to `get` a section where `isPublished: false` -> DENIED.
10. **Public Writes Product**: Non-admin tries to `create` or `update` `/products/prod-1` -> DENIED.
11. **Admin Client Self-Promotion**: Authenticated non-admin writes `/admins/{uid}` -> DENIED (`allow write: if false`).
12. **Client Timestamp Forgery**: Inquiry or update sends custom past/future `createdAt` instead of `serverTimestamp()` (`request.time`) -> DENIED.
