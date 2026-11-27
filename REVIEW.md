# Review: Add the order panel with a packing note and the packing slip

## 1. `dangerouslySetInnerHTML` on `order.notes` — blocks

```tsx
<p dangerouslySetInnerHTML={{ __html: order.notes }} />
```

Fix: `<p>{order.notes}</p>` the same words render, just as text. If notes
ever genuinely need markup, sanitize through a whitelist (e.g. DOMPurify),
never inject raw HTML.

## 2. `lineTotal` is already the line total — blocks

```tsx
sum + l.lineTotal * l.qty
£{(l.lineTotal * l.qty).toFixed(2)}
```

The API's `lineTotal` already includes the quantity. For `2 × Olive oil
£140.45` this prints £280.90 and doubles the order's total. This is money
displayed wrong on screen *and* printed wrong on the slip that goes in the bag. It's invisible on qty=1 orders, which is why it slips through manual testing.

Fix: `sum + l.lineTotal` and `£{l.lineTotal.toFixed(2)}` and test on an order where a line has qty > 1.

## 3. `localStorage` for shared notes — blocks

```tsx
useState(localStorage.getItem('note-' + id) || '')
```

This runs during server-side rendering in Next.js, a `'use client'` component still renders once on the server for the initial HTML, where `localStorage` doesn't exist. `ReferenceError`, and the whole page fails to load. Reading browser-only APIs goes inside `useEffect`, never in a state initializer.

`saveNote()` saves without calling any API endpoint - the note is only stored in localStorage and is not persisted. SO other packers using different devices will not see the note.

## 4. The global keydown listener — blocks

```tsx
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') window.print()
  if (e.key === 'Escape') onClose()
})
```

Two bugs.
(a) No `removeEventListener` cleanup.
(b) `Enter` prints from *anywhere*, including inside the note `<textarea>` — where Enter should insert a newline. As written, a packer can't type a two-line note without the print dialog opening; the two
features in this same PR break each other.

Fix: move the handler to `onKeyDown` on the panel element (React scopes it for you), ignore events from `input`/`textarea`/`select` targets, and if you do add a `window` listener, always return the cleanup function from `useEffect`.

## 5. `order.phone` printed on the slip — blocks

```tsx
<p>{order.customerName} · {order.phone}</p>
```

The desk deliberately never renders phone numbers. It's customer PII we don't
need for packing. Name, address, and lines are all a packing slip needs.

Fix: drop `{order.phone}`.



## Conclusion

**Don't merge yet.** Each of the five independently blocks: a security breach, wrong money calculation, a server-render crash, plus a feature that still needs some fixing. The fixes are all small, happy to pair on any of them.
