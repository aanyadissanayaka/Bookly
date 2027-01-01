# REST API and database reference

Base: http://127.0.0.1:4173/api
Session cookie is set by register/login. All endpoints below except health/register/login require authentication. Use JSON bodies for writes.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Startup health |
| POST | /register | name, email, password |
| POST | /login | email, password |
| POST | /logout | End session |
| GET/PATCH/DELETE | /me | Profile, name change, delete (password) |
| POST | /password | current, password |
| GET | /state | All private records, user, preferences, companion and garden |
| PATCH | /preferences | theme, daily, annual, reminder, favorite_genre |
| GET/PATCH | /reading-space | Companion settings, earned rewards and garden arrangement |
| GET | /notifications | History and unread count |
| POST | /notifications/:id/read | Mark an owned notification read |
| POST | /notifications/read-all | Mark all owned notifications read |
| POST | /demo | Add demo data once to empty library |
| GET/POST | /books, /journal, /goals, /tasks, /study_sessions, /loans, /posts | List own records, create |
| PATCH/DELETE | /books/:id etc. | Update/delete own record |
| POST | /reading_sessions | book_id, minutes, page, day, mood |
| GET | /discover?q=title | Open Library metadata search |
| GET | /community | Shared local posts, excluding blocked/reported |
| POST | /block | user_id |
| POST | /report | post_id, reason |

Validation returns 400; unauthenticated 401; unauthorized 403; missing/non-owned 404; duplicate 409; search unavailable 503.

## Data model
```
users 1 ── 1 preferences
users 1 ── N auth_sessions
users 1 ── N books
books 1 ── N reading_sessions (cascade)
books 1 ── N loans (cascade)
books 1 ── N journal (nullable; book deleted -> NULL)
users 1 ── N goals
users 1 ── N tasks
users 1 ── N study_sessions
users 1 ── N posts
users N ── N users via blocks
users N ── N posts via reports
```
All private child rows carry user_id; API queries scope by authenticated user, and foreign book references are ownership checked. SQLite uses foreign keys, check constraints, and transactions for session progress updates. Base table definitions are in backend/database.mjs; additive tables are in backend/migrations.mjs.

## Example book payload
```json
{"title":"Example Book","author":"Example Author","genre":"Fiction","pages":250,"page":0,"status":"Want to read","format":"Physical","owned":true,"price":1200}
```

## Example reading session
```json
{"book_id":1,"minutes":25,"page":20,"day":"2027-01-01","mood":"Calm"}
```
The book must belong to the current user. Current page must be at least the previous page and no more than total pages. A session ending at the final page sets Completed.

## Attachments, profile and backup
- GET /api/health returns the current application release.
- PATCH /api/me accepts name, bio, and avatar ('preset:0'–'preset:8', 'file:<owned id>', or empty).
- POST /api/files accepts kind (pdf, avatar, cover, journal), name, and base64 data. Authenticated GET /api/files/:id serves owner-only bytes.
- Books accept pdf_file, cover_file and bookmark; these fields are scoped and validated. Journal accepts image_file, sticker, color. Tasks accept priority. Preferences accept focus_minutes, break_minutes, budget.
- GET /api/backup gives a complete portable private-account backup; POST /api/restore accepts it only for an empty account. IDs are remapped in an atomic transaction. Neither includes account credentials or community records.
- POST /api/community/:post_id/reaction accepts emoji or empty string to remove.
- POST /api/community/:post_id/comment accepts content.
- POST /api/community/:post_id/save accepts saved boolean.
- POST /api/follow accepts user_id and follow boolean.
- POST /api/posts supports spoiler boolean.

## Scoped community media and comments
- POST /api/files accepts kind post (PNG/JPEG/WebP, up to 3 MB). Raw /api/files/:id remains owner-only.
- POST/PATCH /api/posts accepts image_file (own post image ID), book_tag, content, topic, spoiler. PATCH preserves the original day and sets edited; image_file=null removes the picture reference.
- GET /api/community/media/:postId returns the currently attached image only for signed-in readers who can see that post.
- GET /api/community/avatar/:readerId returns the current uploaded avatar only for eligible signed-in readers.
- GET /api/community/reader/:id returns display name, avatar, short bio and followers/following; no email.
- POST /api/community/:postId/comment accepts a content string up to 500 characters and optional parent_id belonging to the accessible post.
- PATCH/DELETE /api/comments/:id is restricted to the comment owner; deleting a parent keeps replies with parent_id=null.
- GET /api/community includes current avatars, comment IDs, parent IDs and edited dates. Blocking/reporting restricts media visibility. Community remains local.

## Reading space and notifications
- GET /api/reading-space returns settings, rewards (earned, value, target), earned keys, available accessories and ordered layout.
- PATCH /api/reading-space accepts any subset of kind, name, personality, accessory, animate, visible, messages, layout and notifications. Invalid choices and locked accessories are rejected. For notification preferences send category keys mapped to booleans.
- GET /api/notifications returns {unread, items}; it evaluates achievements and due reminders. Records include kind, message, actor_name, actor_avatar, post_id, comment_id, created and read_at where relevant. Only accessible records for the authenticated account are returned.
- POST /api/notifications/:id/read and /api/notifications/read-all return the updated snapshot. Foreign account IDs return 404.
- New tables: reading_space (one per user), earned_rewards (unique user/reward), notifications (unique user/event). All are additive and use foreign keys. Account deletion cascades owned records. Blocked/reported content is excluded.
- Complete account backups contain optional readingSpace and earnedRewards; earlier backups without those fields remain accepted. Notification history is only retained in a full data-folder backup.
