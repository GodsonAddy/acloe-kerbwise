# Kerbwise order desk

One screen where the shop team at Fern & Thistle sees today's orders, finds one
fast, checks what is in it, and marks it packed. Built with Next.js 16, React 19
and Tailwind CSS 4 against the platform's orders API v1.

## Run it

You need Node 18+ and npm. Two processes, two terminals:

```bash
# terminal 1: the mock orders API (in-memory, restart to reset; port 4000)
node orders-server.js

# terminal 2: the desk (install once, then dev server)
npm install
npm run dev
```

Open http://localhost:3000. If port 3000 is taken, Next prints the port it
picked. `node orders-server.js --real` simulates a busy day with orders
arriving on their own; `POST http://localhost:4000/dev/new-order` forces one.

```bash
# tests (Vitest) and production build
npm test
npm run build && npm start
```

The browser only ever calls same-origin `/api/*` routes. Those route handlers
add `Authorization: Bearer $ORDERS_API_KEY` server-side, so the shared platform
key never ships in the client bundle.

| Env var          | Default                 | Purpose                    |
| ---------------- | ----------------------- | -------------------------- |
| `ORDERS_API`     | `http://localhost:4000` | platform API base URL      |
| `ORDERS_API_KEY` | `desk-demo-key`         | bearer token sent upstream |

## What the desk does

- Lists every order (148 in the demo data) in pages of 50: number, customer,
  total, status, date. Refreshes itself about every 15 s while the tab is
  visible, so a new or changed order appears without a reload.
- Toolbar: search by customer name or order number, filter by status, sort by
  newest/oldest or highest/lowest total.
- Open an order for its lines, address (till orders have none), notes and
  total. Press Escape or Close to go back.
- "Mark fulfilled" on a paid order arms a second tap to confirm, then sends
  the loaded order `version`. An order that is not paid keeps the button
  disabled and says why. If the order changed on another screen in the
  meantime, the desk shows the latest version instead of overwriting it.
- Keyboard-first: everything works without a mouse, and the packers' barcode
  scanner fits the same path. Type or scan an order number and press Enter to
  open that order; Enter with a single search result opens it too.

## Decisions from the brief

- **No phone numbers on screen.** They are personal data for the owner and
  customer care, not for the packing floor. The desk never renders them.
- **Always dark.** The packing room is dim, so the desk is dark-mode only;
  it does not follow the OS light theme. Statuses use a text label plus a
  distinct glyph, with colour only as reinforcement (one packer is colour
  blind).
- **Absolute dates** ("26 Nov, 11:38"), never relative, because some packer
  phones have the wrong clock. Times render in Europe/London.
- **390 px and up.** Rows fold to two lines on phones and open to columns on
  larger screens; the detail panel is a full-screen sheet on mobile and a
  right-hand sheet elsewhere.
- **`lineTotal` is already the whole line price** (quantity multiplied
  upstream); the desk shows it as-is and never multiplies it again.

## Layout

```text
app/page.js                  shell + header
app/api/orders/...           same-origin proxy (adds the bearer key)
components/OrderDesk.js      list state, search/filter/sort, polling, fulfil flow
components/OrderList.js      order rows
components/OrderPanel.js     detail dialog with focus management
components/StatusBadge.js    labelled status badges
lib/                         pure helpers (query building, rules, formatting)
                             with Vitest coverage next to them
```
