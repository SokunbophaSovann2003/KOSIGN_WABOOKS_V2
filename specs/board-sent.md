# Board — Sent

## Purpose
Sent is the outbound counterpart to Received — the user's record of directed posts, tasks, and document shares they have sent to specific recipients. It is distinct from My Posts (which lists self-authored articles on the public feed) because Sent items are addressed to one or more named users rather than published to the company at large. In V2 the page is a placeholder; the route, tabs, and composer affordance are scaffolded ahead of the data model.

## Business Workflow
1. User clicks **Sent** in the Board sidebar or "Write a post…" on `/board/sent`.
2. A directed-post composer (not yet wired) collects the recipients, category (General Task / Export-Import Document / Other), title, body, and optional attachments.
3. On submit, the post is recorded as a Sent item for the author and a Received item for each recipient.
4. Author opens `/board/sent` to track what was sent, filter by category tab or search, and see recipient read/done status (when implemented).
5. Author can re-open, edit, withdraw, or resend items (none wired in V2).

## What's Implemented (V2)
- Route `/board/sent` (`BoardSentPage`) with a `PageHeader` titled "Sent Board".
- Composer launcher button at the top: "Write a post…" with the `C` keyboard-shortcut hint (button is rendered but has no click handler in V2).
- Tab row with hard-coded counts of `0`:
  - All
  - General Tasks
  - Export/Import Documents
  - Others
- Search input (top-right, controlled, no underlying list to filter yet).
- Empty state card: file icon, "No post yet.", and the secondary line "Click 'Write a post' or press 'C' key to start."

That is the full implementation — no items, no list, no detail page, no composer wired.

## Key Screens
- **`/board/sent`** — Centered `max-w-3xl` column. `PageHeader` "Sent Board", composer-launcher row, tab bar (counts all `0`), search input, then the empty-state card. Layout matches Custom Board and Received pages so the IA stays consistent.

## Data Model / Fields
None implemented. Inferred fields (from V1 + tab labels):
- `recipients`: list of user ids/names the post was sent to.
- `category`: General Task | Export/Import Document | Other.
- `sentAt`, `sender`, `dueDate?`.
- Per-recipient state: Delivered / Read / Done / Archived.
- Reuses or extends the existing `BoardPost` shape (`title`, `body`, `attachments`, `visibility` → likely fixed to `Private`).

## Integrations
- **Layout / `PageHeader`**: standard dashboard chrome.
- **Tailwind tokens**: same tab + pill styling used elsewhere in the Board module.
- No integration with `mockBoardPosts`, `mockApprovals`, employees, or auth — the page is fully static.

## Notes / Open Items
- This is a **skeleton / placeholder**. The route and tab structure are reserved so that wiring it later does not change the navigation IA.
- The composer-launcher button has no `onClick` handler — clicking it does nothing in V2. When implemented, it should reuse `ArticleComposerModal` extended with a recipient picker and a category field.
- The `C` keyboard shortcut is advertised on this page but is not yet bound to anything.
- Tabs map cleanly to category buckets — the category field has not yet been added to the data model.
- Once recipients exist, Sent should display per-row recipient avatars and a "read by N / N" indicator. The receiver-side counterpart is `/board/received`.
- No archive / withdraw actions yet.
