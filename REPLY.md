# Reply to Hannah

Short answer: yes, they can keep packing this afternoon, but still can't trust the printed slips. Tell them to pack from the desk as normal and
leave slips out of the bags today. Notes can't be shared between packers for now, so need to communicate via phone or paper.

## What the log shows

All three of Marcus's reports are true, and each traces to a known issue in
the deployed panel build. None of them have an effect on the orders themselves. The damage is in what the panel displays, prints, and stores.

**1. Four copies of the same slip — confirmed.**

The panel adds a keyboard handler every time it opens and never removes it, so the handlers pile up. The log shows it plainly: `window.print()` fired ×1 on the first order, ×2 on the second, ×3 on the third, ×4 on the fourth, and
Escape fired ×4 too. One Enter keypress prints the slip four
times. It also explains why scanning prints a slip immediately. The scanner
ends with Enter, which hits every piled-up print handler.

*Short-term fix:* if slips multiply, reload the page, that should clear the
pile.

**2. Slip says £132, customer paid £88 — confirmed.**

The API returned `total £88.00` for order 2273; the panel rendered `£132.00`.
The panel calculates the total itself and multiplies each line by its quantity twice, so any order where a customer bought more than one of an item shows an inflated total. Both on screen and on the slip. The customer was charged the correct £88; only the displayed/printed number is wrong.

*Short-term fix:* Packers should trust the order list totals, never the panel or the slip.

**3. The birthday-card note — confirmed.**

Notes save only to the laptop's own browser storage. They never reach the
server. The log shows the note saved on the laptop, and a packer's phone
opening the same order found the box empty. Notes need an API endpoint to
be shared between devices.
