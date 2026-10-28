# Board — Custom Boards (`/board/c/[boardId]`)

## Purpose
The `c/` route serves WABOOKS' custom boards — the company-defined channels (e.g. "News", "Testing", "korean shop") that live alongside the global Home feed. Each custom board is an isolated post stream with its own membership, unread badge, and favorite flag. The `c` segment denotes a "channel" or "custom board" page; new boards are created from the left sidebar and instantly routable as `/board/c/<id>`.

## Business Workflow
1. User clicks **New Board** in the sidebar (`BoardSidebarSection`). The `NewBoardModal` collects a name (required) and a description (capped at 100 chars).
2. `useBoardsStore.createBoard` creates a `CustomBoard` (id `b-<timestamp>`, current user added as member), persists to localStorage (`wabooks_boards_store`), and the router navigates to `/board/c/<newId>`.
3. The board page loads, calls `clearUnread(boardId)` to zero the sidebar badge, and lists all posts whose `boardId` matches.
4. Members write new posts via the same composer (`ArticleComposerModal`) — new posts are stamped with the current `boardId` and stay scoped to this board only.
5. Existing articles from other boards (or from Home) can be cross-posted in via `PostToBoardModal` — each target board receives its own copy of the post.
6. Sidebar shows favorites at the top (gold star), then all other boards alphabetically, with unread-count badges and hover-revealed Settings / Favorite icons.

## What's Implemented (V2)
- Dynamic route `/board/c/[boardId]` (`CustomBoardPage`) — header, composer entry, date-range filter, tab bar, search, and feed.
- `NewBoardModal` triggered from the sidebar — creates a board and navigates to it.
- `BoardSidebarSection` — Favorites group, "WABOOKS Boards" group, "New board" button, hover-reveal Settings + Star (toggle favorite) buttons, unread count badge.
- Tabs: All / Article / Draft (Approval is excluded — approvals live on `/board/approval`, not on custom boards).
- Date-range filter via `AdvancedDateRangePicker`, persisted under `wabooks_board_channel_filter_date_*`.
- Cross-post into the board via `PostToBoardModal`; cross-post out via the FeedCard "Post to board" action.
- Empty state: "No post yet. Click 'Write a post' or press 'C' key to start."
- "Board not found" fallback when `boardId` resolves to no board.

## Key Screens
- **`/board/c/[boardId]`** — Header shows board name + description (inline, small text), member count, a small avatar button, a kebab menu (placeholder), and a primary **Invite** button (KOSIGN blue, `#0069B9`). Below: composer launcher, date-range picker, tabs with counts, search input, and the post feed (same `FeedCard` used on Home).
- **Sidebar** (`BoardSidebarSection`) — Favorites + WABOOKS Boards groups with `New board` action.
- **`NewBoardModal`** — name (required), description (100-char cap with counter), Create Board button.

## Data Model / Fields
`CustomBoard` (`useBoardsStore`):
- `id`, `name`, `description`
- `isFavorite` (sorts into the Favorites group)
- `unreadCount` (red badge in the sidebar; cleared on visit)
- `members[]` (string names)
- `createdAt` (DD-MM-YYYY)

Posts are stored in `mockBoardPosts` with `boardId` set to the custom board's id. Filter for a custom board feed: `mockBoardPosts.filter(p => p.boardId === params.boardId)`.

Seed boards: `News`, `Testing`, `我是` (unread = 1), `korean shop` (favorite).

## Integrations
- **Board Article**: posts created here are regular `BoardPost` rows; their detail view is `/board/article/[id]` with the board name as the breadcrumb root.
- **Boards store** persists across sessions via Zustand `persist` middleware (`wabooks_boards_store`, version 2 with re-seed migration).
- **Auth store**: current user is added as the first member of any new board.
- **Sidebar navigation**: `pathname === /board/c/<id>` highlights the active row.

## Notes / Open Items
- `c/` is the WABOOKS V1 URL convention carried over to V2; effectively a "channel" or "custom board" prefix. There is no UI label that uses the letter "c"; users see only the board name.
- Member management UI is a placeholder — the Invite button does not yet open an invite dialog, and the avatar/kebab buttons in the header are non-functional stubs.
- Per-board permissions are not modelled — any logged-in user can read and post to any board in V2.
- Unread counts are seeded mock values; there is no real diff between read and unread posts.
- The "Settings" icon on each sidebar row is a stub (does not open a board-settings dialog yet).
- Drafts are visible to all board members (no draft-privacy enforcement beyond `visibility: "Private"`).
