# Board — Received

## Purpose
Received is the inbox-style Board tab where a user will see posts and tasks that other users have sent to them — distinct from the Home feed (everything) and My Posts (what I wrote). In V1 this is the counterpart to Sent: items routed to me as the recipient of a directed message, task, or document share. In V2 the route exists and the chrome is built, but no items are wired up yet.

## Business Workflow
1. Another user composes a directed post in the Sent tab (or via a future "Send to user" action on an article) and addresses the current user as a recipient.
2. The post is routed into the current user's Received inbox and (in the future) raises a notification.
3. Recipient opens `/board/received`, optionally filters by tab (General Tasks / Export-Import Documents / Others) and free-text search.
4. Recipient opens an item to read, comment, mark done, or archive (none wired in V2).
5. Completed / archived items move out of the active list.

## What's Implemented (V2)
- Route `/board/received` (`BoardReceivedPage`) with a `PageHeader` "Received Board".
- Local UI state for the active tab and the search query.
- Four tabs rendered with hard-coded counts of `0`:
  - All
  - General Tasks
  - Export/Import Documents
  - Others
- Search input (controlled, no filtering logic behind it yet — there are no items to filter).
- Empty state card with a file icon and the message "No post yet."

That is the full implementation — there is no list, no detail page, no data model, and no composer.

## Key Screens
- **`/board/received`** — Centered `max-w-3xl` column. Page header, tab row (counts all `0`), top-right search input, and a single empty-state card. No item rows, no row actions, no filters beyond the static tabs.

## Data Model / Fields
None implemented. There is no `received` array, no recipient field on `BoardPost`, and no routing logic that would populate this view. Planned (inferred from V1 / tab labels):
- Recipient(s) on a directed message.
- Category: General Task | Export/Import Document | Other.
- Status: Unread / Read / Done / Archived.
- Sender, sent date, due date.

## Integrations
- **Layout / `PageHeader`**: standard dashboard chrome.
- **Tailwind tokens**: same tab + pill styling used by Home and Custom Boards.
- No integration with `mockBoardPosts`, `mockApprovals`, employees, or auth — the page is fully static.

## Notes / Open Items
- This is a **skeleton / placeholder**. The route mirrors WABOOKS V1's Received Board and reserves the URL and tab structure so the navigation and IA do not change later.
- Once a recipient model is added to `BoardPost` (e.g. `recipients: string[]` or a separate `BoardMessage` entity), this page should:
  - Filter to posts where the current user is a recipient.
  - Sort unread-first.
  - Decrement an `unreadCount` shown on the sidebar.
- Tabs map cleanly to category buckets — the category field has not yet been added to the data model.
- No write actions live here (it is an inbox, not a composer); the Sent tab is the intended write surface.
- Empty-state copy and icon match Sent and Custom Board empty states for visual consistency.
