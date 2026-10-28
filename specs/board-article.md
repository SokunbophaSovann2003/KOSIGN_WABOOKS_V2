# Board — Article

## Purpose
Article is the free-form post type on the Board — the company's internal feed where employees publish announcements, knowledge-base entries, drafts, and updates that do not require an approval workflow. Each article is authored once and can be cross-posted to one or many custom boards, pinned as important, and discussed in a per-article comments rail.

## Business Workflow
1. User clicks "Write a post…" on `/board`, `/board/my-posts`, or any custom board (`/board/c/[boardId]`), or presses the `C` keyboard shortcut.
2. `ArticleComposerModal` opens in `Article` mode (toggle to `Approval` is available). The author writes a title, body (with `@mention` autocomplete against the Employees store), and optional attachments.
3. Author chooses Visibility: `Public` (everyone) or `Private`, and may mark the post as Important (pinned) with an optional expiry date.
4. On submit: the post is added via `addBoardPost` and persisted to localStorage under `wabooks-board-posts`. If created from a custom board page, `boardId` is recorded; otherwise the post belongs to the main feed (Home).
5. Article appears at the top of the feed it belongs to (Home if `boardId` is undefined, otherwise its custom board). Pinned posts sort above non-pinned regardless of date.
6. Any reader can open the detail page, read the body with rendered mentions, and add comments. Author (and admins) can edit, delete, pin/unpin, or cross-post to additional boards via `PostToBoardModal`.

## What's Implemented (V2)
- `ArticleComposerModal` — full-screen-capable composer with title, body, mentions, attachments, visibility toggle, Important + pin-until date picker, and a side panel that converts the composer into Approval-creation mode.
- Article detail page at `/board/article/[id]` (two-column: main content + Comments rail).
- Post listing as `FeedCard` on `/board`, `/board/my-posts`, and `/board/c/[boardId]`.
- `PostToBoardModal` for cross-posting an existing article to one or more custom boards (creates new `BoardPost` rows per target board via `crossPostToBoards`).
- Pin / Unpin from the detail-page kebab menu; pin badge on cards shows days since pinned ("today" or "N days").
- Edit and Delete (with confirmation) via `useConfirmStore`.
- Mentions: `@<name>` typed in the body opens a popup of matching employees; rendered as styled spans through `renderMentions`.
- Visibility icons: globe (Public), lock (Private).

## Key Screens
- **`/board/article/[id]`** — Detail. Breadcrumb derived from `boardId` (`Home > <title>` for main, `<Board name> > <title>` for custom-board articles). Author avatar, name, created date + time, post type (Article / Draft), visibility. Kebab menu: Post to board, Pin/Unpin, Edit, Delete. Title (H1), body with mentions rendered, optional pin badge (red, in days). Right rail is the per-article Comments thread.
- The composer modal (`ArticleComposerModal`) — reused across all post-entry points on the Board.

## Data Model / Fields
`BoardPost`:
- `id`, `authorId`, `author`
- `type`: `Article` | `Draft`
- `title`, `body`
- `createdDate` (DD-MM-YYYY), `createdTime` (e.g. "10:03 am")
- `boardId?` — undefined for the main board (Home), otherwise the target custom board id
- `visibility`: `Public` | `Private`
- `pinnedAt` (epoch ms or null), `pinnedUntil` (epoch ms, null = forever)
- `attachments?`: `{ name, size }[]`
- `commentsCount`

Helpers in `boardPosts.mock.ts`: `addBoardPost`, `updateBoardPost`, `deleteBoardPost`, `togglePinBoardPost`, `setImportantBoardPost`, `crossPostToBoards`.

Mapped to a `FeedItem` by `postToFeedItem` for unified rendering with approvals.

## Integrations
- **Employees store (`useEmployeesStore`)**: powers `@mention` autocomplete and rendering.
- **Auth store (`useAuthStore`)**: current user becomes the post `author` / `authorId`.
- **Boards store (`useBoardsStore`)**: the list of custom boards available for cross-posting and for breadcrumbs.
- **Approval workflow**: the same composer modal switches into Approval mode and writes via `addApproval` / `nextApprovalDocNo`.
- **Comments**: persisted in localStorage under `wabooks_board_comments_article-<postId>`.

## Notes / Open Items
- `Draft` is a sub-type of `BoardPost` (`type === "Draft"`), not a separate entity — drafts share the same composer and storage.
- Cross-posting copies the source post; subsequent edits to the original do not sync to the copies (each copy has its own id).
- Pinned-until expiry is checked client-side via `isPinActive`; expired pins are still stored but no longer treated as pinned by the feed.
- Attachments are metadata only — `{ name, size }`; no file blobs are stored.
- The "boards" / channels list, including unread counts and favorites, is owned by `useBoardsStore` (persisted via Zustand persist, key `wabooks_boards_store`).
- No real-time notifications; "unread" counts on the sidebar are seeded mock values cleared on visit (`clearUnread`).
