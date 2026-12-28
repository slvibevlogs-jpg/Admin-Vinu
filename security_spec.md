# Security Specification — Vinu Store

## 1. Data Invariants
1. **Public Catalog, Admin-Only Mutations (`/accounts/{accountId}`)**: Anyone may browse listed Free Fire accounts (`get`, `list`), but only a verified admin (`email_verified == true` and bootstrapped admin emails `slvibevlogs@gmail.com`, `pasindugilhara40@gmail.com`, `kenujapasandul24@gmail.com`, an approved `/adminEmails/{emailKey}` entry, or an existing `/admins/{uid}` document) may create, update, or delete accounts. No public account-submission path exists.
2. **PII Isolation on Orders (`/orders/{orderId}`)**: Orders contain buyer phone numbers and emails. Read/list access is strictly restricted to the owning buyer (`resource.data.buyerUid == request.auth.uid`) or a verified admin.
3. **Referential & Price Integrity**: On order creation, `accountId` must reference an existing `/accounts/{accountId}` document whose `status != 'sold'`, and `incoming().accountPriceLkr` must match that live document's `priceLkr`.
4. **Immutable Ownership & Timestamps**: `createdAt`, `createdBy`, `buyerUid`, `buyerEmail`, `accountId`, and `accountPriceLkr` cannot change after creation. Timestamps must equal `request.time`.
5. **Terminal State Protection**: Once an order reaches `completed` or `cancelled`, non-admins cannot modify it. Buyers may only transition their own `pending` order to `cancelled`.
6. **Privilege Escalation Prevention (`/admins/{adminUid}` & `/adminEmails/{emailKey}`)**: Users cannot self-assign admin records or overwrite existing admin documents. Only existing verified admins (or the project owner via Firebase Console) can add, update, or remove `/admins/{adminUid}` and `/adminEmails/{emailKey}`. Non-admins can only `get` their own email record and cannot `list` admin rosters.
7. **Strict Keys & Bounds**: Every create validates both `keys().hasAll(...)` and `keys().hasOnly(...)`; every update validates `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`. Every string and list has an explicit `.size()` bound.
8. **Gallery Media Assets (`/media/{mediaId}`)**: Compressed screenshots uploaded from device gallery are stored write-once with strict MIME/base64 prefix checks and a 200KB size cap. Only verified admins may create or delete media documents; public visitors may `get` individual media docs by ID while blanket `list` scraping is denied.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Anonymous Account Injection**: Unauthenticated `POST /accounts/fake1` attempting to list an account.
2. **Non-Admin Account Creation**: Verified regular buyer `POST /accounts/fake2` attempting to post an account from the client SDK.
3. **Unverified Admin Email Spoof**: Signed-in user with `email: "slvibevlogs@gmail.com"` and `email_verified: false` attempting `POST /accounts/fake3`.
4. **Shadow Field Injection on Order**: Verified buyer submitting `/orders/ord1` with extra ghost field `"isPaid": true`.
5. **Price Tampering on Order**: Verified buyer submitting `/orders/ord2` with `accountPriceLkr: 1` when the referenced account costs `18500`.
6. **Ordering a Sold Account**: Verified buyer submitting `/orders/ord3` referencing an account with `status: "sold"`.
7. **Identity Spoofing on Order**: Verified buyer submitting `/orders/ord4` with `buyerUid: "someone-elses-uid"`.
8. **Blanket Order List Scraping**: Regular buyer executing unfiltered `collection('orders')` query without `where('buyerUid', '==', auth.uid)`.
9. **Non-Owner Order Read**: Buyer A calling `getDoc(doc(db, 'orders', buyerBOrderId))`.
10. **Status Shortcutting on Order**: Buyer updating their `pending` order to `status: "completed"`.
11. **ID Poisoning**: Creating `/accounts/` with a 200-char ID or invalid characters (`foo$bar`).
12. **Self-Admin Escalation**: Verified regular buyer writing `/admins/{ownUid}` to grant themselves Admin Panel access.
