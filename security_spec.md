# Security Specification — MotoLens AI

## 1. Data Invariants
1. **Default-Deny Safety Net**: Seluruh jalur selain `/users/{userId}` dan `/users/{userId}/sessions/{sessionId}` wajib ditolak (`allow read, write: if false`).
2. **PII Isolation**: Dokumen `/users/{userId}` menyimpan `email` sehingga hanya `request.auth.uid == userId` yang boleh melakukan `get`, `create`, atau `update`. `list` dan `delete` dilarang.
3. **Master Gate & Ownership**: Subkoleksi `/users/{userId}/sessions/{sessionId}` hanya dapat diakses oleh pemilik terverifikasi (`request.auth.uid == userId && request.auth.token.email_verified == true`), dan `create`/`update` memeriksa keberadaan dokumen induk `/users/{userId}`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, dan `createdAt` tidak boleh berubah saat `update`. `createdAt` dan `updatedAt` wajib sama dengan `request.time`.
5. **Strict Keys & Volumetric Bounds**: Seluruh string memiliki batas `.size()`, `odometerKm` dalam `[0, 500000]`, `oilAgeKm` dalam `[0, 50000]`, `symptoms` maksimal 10 elemen (elemen pertama berupa `string` bila tidak kosong), dan tidak ada shadow field di luar daftar yang diizinkan.
6. **Path Variable Hardening**: `userId` dan `sessionId` wajib lolos `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 karakter) untuk operasi single-doc.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Profile Create**: User A menulis `/users/userB` dengan `uid: "userB"`.
2. **Shadow Field Injection on Profile Create**: Menambahkan `isAdmin: true` pada `/users/{userA}`.
3. **Unverified Email Write**: Menulis `/users/{userA}` saat `request.auth.token.email_verified == false`.
4. **Cross-User PII Read**: User B melakukan `get` pada `/users/userA`.
5. **Blanket User List Scrape**: User A melakukan `list` pada `/users`.
6. **Spoofed Owner on Session Create**: User A menulis `/users/userA/sessions/s1` dengan `ownerId: "userB"`.
7. **Orphaned Session Write**: User A menulis `/users/userA/sessions/s1` sebelum dokumen induk `/users/userA` ada.
8. **Shadow Field on Session Update**: Menambahkan `verifiedByMechanic: true` saat `update` sesi.
9. **Client Timestamp Tampering**: Menulis `createdAt` masa lalu/depan (tidak sama dengan `request.time`).
10. **Immutable Field Modification**: Mengubah `ownerId` atau `createdAt` saat `update` sesi.
11. **Oversized String / ID Poisoning**: `sessionId` 200 karakter atau `motorName` 1.000 karakter.
12. **Unbounded / Invalid Array & Enum**: `symptoms` berisi 15 item, `symptoms[0]` berupa angka, atau `brand: "ducati"` (di luar enum `universal|honda|yamaha|suzuki|kawasaki`).
