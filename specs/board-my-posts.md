# Board — My Posts

## Purpose
My Posts is the personalized Board view that filters the company-wide feed down to items the current user authored — both articles and approvals they raised. It is the user's "outbox + drafts + own approvals" tab, useful for quickly finding something you wrote, tracking the status of approvals you submitted, and editing your drafts before publishing.

## Business Workflow
1. User clicks **My Posts** in the Board sidebar to reach `/board/my-posts`.
2. The page reads the logged-in user from `useAuthStore` and filters two sources:
   - `mockApprovals` where `requestor === me` → mapped to feed items via `approvalToFeedItem`.
   - `mockBoardPosts` where `author === me` and `boardId` is undefined (main board only — custom-board posts stay on their board page).
3. The user filters by tab (All / Article / Approval / Draft), date range, or free-text search (title / body).
4. From each card the author can Edit (opens `ArticleComposerModal` for posts, or routes to the approval detail page for approvals), Delete (with confirmation), or Post to board (articles only — opens `PostToBoardModal`).
5. Finalized approvals (`Completed` or `Rejected`) are read-only: their Edit and Delete actions are hidden.
6. Writing a new post launches the same composer used on Home; the new article appears immediately in this view because the current user is the author.

## What's Implemented (V2)
- `/board/my-posts` page (`BoardMyPostsPage`) with composer launcher, date-range filter, tabs, search, and feed.
- Filter combining own approvals and own main-board posts.
- Tabs: All / Article / Approval / Draft, with live counts derived from `FeedItem.kind`.
- `AdvancedDateRangePicker` persisted under `wabooks_board_myposts_filter_date_*`.
- Search across title, body (case-insensitive).
- Edit / Delete actions wired identically to the Home feed; cross-post available for articles.
- Empty state: "No posts yet."

## Key Screens
- **`/board/my-posts`** — `PageHeader` titled "My Posts", composer launcher with the `C` keyboard-shortcut hint, `AdvancedDateRangePicker`, tab bar with counts, search input (top-right), and a stack of `FeedCard`s sorted by pinned-first then date-desc.

## Data Model / Fields
This screen does not introduce its own model — it reuses:
- `BoardPost` (from `boardPosts.mock.ts`) — see Board Article spec for the full shape.
- `Approval` (from `approvals.mock.ts`) — see Board Approval spec.

Filtering rule:
- Articles/Drafts: `p.author === currentUser.name && !p.boardId`.
- Approvals: `a.requestor === currentUser.name` (any status).

Sorted by `sortFeed` (pinned posts first, then `sortKey` = parsed DD-MM-YYYY ms, desc).

## Integrations
- **Auth store (`useAuthStore`)**: provides `user.name` used for the filter. If no user is logged in, the list is empty.
- **Board Home** and **Board Approval**: same data sources, same edit/delete actions, same composer — My Posts is a filtered view.
- **Boards store**: not consulted directly (custom-board posts are intentionally excluded; visit the specific board to see them).
- **Confirm dialog (`useConfirmStore`)**: used for Delete confirmation.
- **Success dialog (`SuccessDialog`)**: shown after a successful cross-post ("Posted to N boards.").

## Notes / Open Items
- Cross-posted copies of an article are owned by the same author on the target board; they will appear under My Posts only if their `boardId` is undefined, which is not the case post-copy — so cross-posts do **not** show here. This matches the intent that My Posts is a Home-feed personal view.
- No archive / hide action — old approvals stay listed indefinitely.
- "My" is determined by display name (`user.name`), not a stable user id; renaming an employee would orphan their history.
- Drafts and Completed approvals both appear here; only finalized approvals are read-only.
