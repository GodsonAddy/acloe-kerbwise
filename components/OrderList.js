import { formatDateTime, formatMoney } from "@/lib/format";
import StatusBadge from "./StatusBadge";

export default function OrderList({ orders, selectedId, onOpen }) {
  return (
    <ul className="flex flex-col gap-1" aria-label="Orders">
      {orders.map((order) => (
        <li key={order.id}>
          <button
            type="button"
            className="order-row"
            data-order-id={order.id}
            aria-current={order.id === selectedId}
            onClick={() => onOpen(order)}
          >
            <span className="o-num">#{order.number}</span>
            <span className="o-customer">
              {order.customerName}
              <span className="text-muted"> · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}</span>
            </span>
            <span className="o-badge">
              <StatusBadge status={order.status} />
            </span>
            <span className="o-total">{formatMoney(order.total)}</span>
            <span className="o-date">{formatDateTime(order.createdAt)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
