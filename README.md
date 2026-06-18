# Notifications App

My submission for the campus evaluation. It's a notifications page built with
React, TypeScript and Material UI, plus the priority-inbox algorithm and the
logging middleware the brief asked for.

The work is split into two folders, one per question:

- `logging-middleware/` — the reusable `Log()` utility (pre-test setup)
- `notification-app-fe/` — the actual app (Stage 1 algorithm + Stage 2 page)

## Running it

You'll need Node 18 or newer (I used Node 20) and the access token for the
evaluation service. Both the notifications endpoint and the logging endpoint
expect an `Authorization: Bearer <token>` header.

```bash
cd notification-app-fe
npm install
cp .env.example .env.local
# put your token in VITE_ACCESS_TOKEN inside .env.local
npm run dev
```

`npm run build` runs the type-check and a production build. `.env.local` is
gitignored so the token never ends up in the repo.

## How it's organised

```
notification-app-fe/src/
  api/          fetch wrapper (auth header, timeouts, error handling)
  components/   notification card, type filter, pagination, state views
  config/       reads + validates the env vars
  hooks/        useNotifications (list) and usePriorityNotifications
  middleware/   the logging middleware, wired into the app
  pages/        NotificationsPage
  services/     talks to the API and normalises the response shape
  state/        read/unread tracking (kept in localStorage)
  types/        the TypeScript interfaces
  utils/        priority scoring, the min-heap, date helpers
```

## Architecture

Layered flow from the UI down to the evaluation API, with the logging
middleware as a cross-cutting concern called from every layer.

<p align="center">
  <img src="images/campus_notifications_frontend_architecture.png" width="70%" alt="Frontend architecture diagram" />
</p>

## Logging

`Log(stack, level, packageName, message)` posts a structured record to the
logging service with the Bearer token. Levels are debug/info/warn/error/fatal,
and the package names match the ones in the brief. It doesn't throw and it
doesn't touch `console` — if a log fails it just reports that back through its
return value. There's a thin wrapper (`logInfo`, `logError`, …) so the app code
doesn't have to repeat the `"frontend"` stack every time.

I log fetch start/success/failure, filter and pagination changes, the priority
calculation, component mount/unmount and any unexpected errors.

## Priority inbox (Stage 1)

Each notification gets a score from its type and how recent it is. Type wins
first (Placement > Result > Event), and recency only breaks ties inside a type —
the weights are spaced far enough apart that a fresh Event can't jump ahead of
an old Placement. The Top 10 are picked with a size-10 min-heap so it stays
O(n) and doesn't re-sort the whole list, which also makes it fine for a feed
that keeps growing. The reasoning and complexity numbers are in
`Notification_System_Design.md`.

## Notifications page (Stage 2)

- All notifications + a separate priority section
- Pagination and a notification-type filter
- Read vs unread (unread items are highlighted, click to mark read)
- Loading / error / empty states
- Works on mobile and desktop

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="images/1.png" width="100%" style="border-radius:12px" alt="Priority inbox" /><br/>
      <sub><b>Priority Inbox — Top 10 (Placement &gt; Result &gt; Event)</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="images/2.png" width="100%" style="border-radius:12px" alt="All notifications" /><br/>
      <sub><b>All notifications</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="images/3.png" width="100%" style="border-radius:12px" alt="Pagination and read state" /><br/>
      <sub><b>Pagination + read / unread</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="images/4.png" width="100%" style="border-radius:12px" alt="Placement filter" /><br/>
      <sub><b>Placement filter</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="images/5.png" width="100%" style="border-radius:12px" alt="Result filter" /><br/>
      <sub><b>Result filter</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="images/6.png" width="100%" style="border-radius:12px" alt="Event filter" /><br/>
      <sub><b>Event filter</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="images/MB1.png" width="100%" style="border-radius:12px" alt="Mobile priority inbox" /><br/>
      <sub><b>Mobile — Priority Inbox</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="images/MB2.png" width="100%" style="border-radius:12px" alt="Mobile all notifications" /><br/>
      <sub><b>Mobile — All notifications + filters</b></sub>
    </td>
  </tr>
</table>
