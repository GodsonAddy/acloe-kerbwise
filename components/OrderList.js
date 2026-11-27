import { formatDateTime, formatMoney } from "@/lib/format";
import StatusBadge from "./StatusBadge";

export default function OrderList({ orders, selectedId, onOpen }) {
  return (
    <>
      {/* Column labels: hidden while rows stack on two lines, shown from sm
          up where the row becomes one real grid line, like the shop admin. */}
      <div
        aria-hidden="true"
        className="hidden grid-cols-[5.5rem_minmax(0,1fr)_8rem_6rem_8.5rem] gap-x-4 px-[0.9rem] py-[0.3rem] text-[0.8rem] font-semibold uppercase tracking-[0.04em] text-muted sm:grid"
      >
        <span>Order</span>
        <span>Customer</span>
        <span>Status</span>
        <span className="text-right">Total</span>
        <span>Date</span>
      </div>
      <ul className="flex flex-col gap-1" aria-label="Orders">
        {orders.map((order) => {
          
          return (
            <li key={order.id}>
              <button
                type="button"
                className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-lg px-[0.9rem] py-[0.7rem] text-left hover:bg-surface-2 aria-current:bg-surface-2 aria-current:shadow-[inset_0_0_0_1px_var(--border)] sm:grid-cols-[5.5rem_minmax(0,1fr)_8rem_6rem_8.5rem] sm:gap-x-4"
                data-order-id={order.id}
                aria-current={order.id === selectedId}
                onClick={() => onOpen(order)}
              >
                <span className="col-start-1 row-start-1 font-semibold tabular-nums">
                  #{order.number}
                </span>
                <span className="col-start-2 row-start-1 truncate whitespace-nowrap">
                  {order.customerName?.trim() || "Unnamed customer"}
                  <span className="text-muted">
                    {" "}
                    · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="col-start-3 row-start-1">
                  <StatusBadge status={order.status} />
                </span>
                <span className="col-start-3 row-start-2 text-right font-semibold tabular-nums sm:col-start-4 sm:row-start-1">
                  {formatMoney(order.total)}
                </span>
                <span className="col-span-2 col-start-1 row-start-2 text-[0.85rem] text-muted sm:col-span-1 sm:col-start-5 sm:row-start-1">
                  {formatDateTime(order.createdAt)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
