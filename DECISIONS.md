When I moved to the realtime database - node orders-server.js --real, This is what I realised

## 1. Some items rows have a total of NaN pounds - fixed
Some items rows have a total of NaN pounds, but I get the correct total when I clicked the row to get the details on the order panel.The list feed mixes `total: 280.9` (number) and `total: "£280.90"` (string). `formatMoney` now parses strings, so rows show real values. Unparseable values displays `£--` rather than `NaN`. The panel was unaffected because the detail feed sends numbers.

## 2. Some items rows show wrong dates - fixed
Some rows show 21st January, but shows the crrect date, 27th November when I click on the row to get the details on the order panel. Some rows send `createdAt` as epoch **seconds** (e.g. `1795785720`), which `new Date()` reads as milliseconds = 21 Jan 1970. `formatDateTime` now treats bare numbers below 1e12 as seconds. ord_2345 correctly shows `27 Nov, 13:22`, matching the detail feed's ISO timestamp.

## 3. Item counts do not align - fixed on the panel
The row's `itemCount` counts **lines**, not units (verified: ord_2345 has
`itemCount: 3` for 1+2+1 = 4 units). The row keeps the API's number; the
panel's "Total · N items" now sums line quantities, since that's the number a
packer actually needs. Row and panel can therefore differ on purpose.

## 4. Search by code - left as it is
When I search by code, writing all the 4 digits, I get 2 item rows instead of 1. I get both the correct row and a row from the same customer with a different code. The API itself fuzzy/prefix-matches (`q=2344` returns #2344 and #2320 for the same customer). The desk shows the API's result set; Enter still opens the exact-number match, so scanning still lands on the right order. Server-side matching is Kerbwise's call to tighten.

## 5. Some rows do not have customer names - fixed
Some rows customer names are empty. `customerName: null` rows now render "Unnamed customer" in the list and the panel, instead of a blank gap.

## 6. Some customer names contains scripts/HTML tags - left as it is
Some customer names contains scripys/HTML tags like, Mo <script>alert(document.cookie)</script> . It renders as literal text. The desk does not sanitize the text because the string is the data.

## 7. Some status display differently - fixed
Some status badges display differently, for example, "paid" is displayed as "• paid" in the table, but "◆ Paid" in the order panel. The status with its colours should be consistent in both places. Two root causes. (a) The feed sends `"paid "`, `"fulfilled "` etc. with whitespace. Every status is now trimmed + lowercased before lookup, so the badge, the filter, and `canFulfill` all agree. (b) The feed has statuses the desk never knew: `on_hold` and `part_refunded`. Both now get a real badge (orange `◷ On hold`, purple `↩ Part refunded`), a filter option, and a fulfil block reason ("On hold, so it cannot be packed" / "Partly refunded, so it cannot be fulfilled"). Unknown statuses also get a generic block reason instead of an empty one.

## 8. Some customer names contains emoji - left as it is
Some customer names contains emoji. It renders as literal text. The API shows it as it is, so did not change anything.

---

## What I would ask Kerbwise

1. Should the search do exact-only matching on order numbers? `q=2344`
   returning #2320 is surprising; a packer may open the wrong order.
2. What does `itemCount` mean — lines or units? The list and detail feeds
   should agree.
3. Can the list feed stop sending `phone`? We never render it (PII decision
   from the brief), and shipping it to the browser at all is needless exposure.
4. Is the status enum fixed? `new`, `paid`, `fulfilled`, `cancelled`,
   `on_hold`, `part_refunded` are covered. Are there other statuses we should know about?
5. Why does the feed mix `"£280.90"` strings with `280.9` numbers, and ISO
   timestamps with epoch seconds? If it normalizes server-side, the desk's
   tolerances can be removed.
6. `customerName: null` rows should not empty or null