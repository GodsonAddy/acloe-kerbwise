"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";
import { canFulfill, fulfillBlockReason } from "@/lib/order-rules";
import StatusBadge from "./StatusBadge";

const CHANNELS = { web: "Website", whatsapp: "WhatsApp", pos: "Till" };
const FOCUSABLE =
  'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function OrderPanel({
  detail,
  fulfill,
  onClose,
  onFulfill,
  onRetryLoad,
}) {
  const { order, phase } = detail;
  const [armed, setArmed] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current?.querySelector("[data-autofocus]")?.focus();
  }, []);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  const [prevFulfillPhase, setPrevFulfillPhase] = useState(fulfill.phase);
  if (fulfill.phase !== prevFulfillPhase) {
    setPrevFulfillPhase(fulfill.phase);
    if (fulfill.phase !== "idle") setArmed(false);
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null,
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const fulfiable = canFulfill(order);
  const blockReason = fulfillBlockReason(order);
  // itemCount counts lines; packers count units, so sum the quantities.
  const unitCount =
    (order.lines ?? []).reduce((n, l) => n + (l.qty ?? 0), 0) ||
    order.itemCount;

  return (
    <>
      <div
        className="fixed inset-0 z-30 hidden bg-black/45 sm:block"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-title"
        className="fixed inset-0 z-40 flex flex-col bg-surface motion-safe:animate-sheet-in sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[min(28rem,92vw)] sm:border-l sm:border-border sm:shadow-[-18px_0_50px_rgba(0,0,0,0.45)]"
        onKeyDown={onKeyDown}
      >
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 id="panel-title" className="text-xl font-semibold tracking-tight">
            Order #{order.number}
          </h2>
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label="Close order"
            className="cursor-pointer inline-flex min-h-0! items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-3! py-2! font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55 ml-auto min-h-0! px-3! py-2!"
          >
            Close
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} large />
            <span className="text-muted text-sm">
              {CHANNELS[order.channel] ?? order.channel} ·{" "}
              {formatDateTime(order.createdAt)}
            </span>
          </div>
          <p className="mt-2 text-lg font-medium">
            {order.customerName?.trim() || "Unnamed customer"}
          </p>

          <section aria-labelledby="items-heading" className="mt-5">
            <h3
              id="items-heading"
              className="text-muted text-sm font-semibold uppercase tracking-wide"
            >
              Items
            </h3>
            {phase === "loading" ? (
              <div
                className="mt-2 flex flex-col gap-2"
                aria-label="Loading items"
              >
                <div className="relative h-[3.4rem] overflow-hidden rounded-lg border border-border bg-surface after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--foreground)_7%,transparent),transparent)] motion-safe:after:animate-shimmer" />
                <div className="relative h-[3.4rem] overflow-hidden rounded-lg border border-border bg-surface after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--foreground)_7%,transparent),transparent)] motion-safe:after:animate-shimmer" />
              </div>
            ) : phase === "error" ? (
              <div className="mt-2">
                <p className="text-danger text-sm">{detail.message}</p>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55 mt-2"
                  onClick={onRetryLoad}
                >
                  Retry
                </button>
              </div>
            ) : (
              <ul className="mt-1 divide-y divide-border">
                {(order.lines ?? []).map((line, i) => (
                  <li
                    key={`${line.name}-${i}`}
                    className="flex items-baseline gap-3 py-2"
                  >
                    <span className="text-muted w-8 shrink-0 text-right tabular-nums">
                      {line.qty}&times;
                    </span>
                    <span className="min-w-0 flex-1">{line.name}</span>
                    <span className="tabular-nums">
                      {formatMoney(line.lineTotal)}
                    </span>
                  </li>
                ))}
                <li className="flex items-baseline gap-3 py-2 font-semibold">
                  <span className="min-w-0 flex-1">
                    Total · {unitCount} item{unitCount === 1 ? "" : "s"}
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(order.total)}
                  </span>
                </li>
              </ul>
            )}
          </section>

          <section aria-labelledby="address-heading" className="mt-5">
            <h3
              id="address-heading"
              className="text-muted text-sm font-semibold uppercase tracking-wide"
            >
              Deliver to
            </h3>
            {order.address ? (
              <p className="mt-1">
                {order.address.line1}
                <br />
                {order.address.area}
              </p>
            ) : (
              <p className="text-muted mt-1">Till order, no delivery address</p>
            )}
          </section>

          {order.notes ? (
            <section aria-labelledby="notes-heading" className="mt-5">
              <h3
                id="notes-heading"
                className="text-muted text-sm font-semibold uppercase tracking-wide"
              >
                Order notes
              </h3>
              <p className="mt-1 whitespace-pre-wrap">{order.notes}</p>
            </section>
          ) : null}
        </div>

        <footer className="border-t border-border px-4 py-3 sm:px-5">
          {fulfill.message ? (
            <p
              className={`mb-2 rounded-md px-3 py-2 text-sm ${
                fulfill.phase === "done"
                  ? "border border-[color-mix(in_srgb,var(--st-fulfilled)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-fulfilled)_14%,transparent)] text-st-fulfilled"
                  : "border border-transparent bg-surface-2 text-danger"
              }`}
              role={fulfill.phase === "done" ? "status" : "alert"}
            >
              {fulfill.message}
            </p>
          ) : null}
          {fulfiable ? (
            <button
              type="button"
              className={`cursor-pointer inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-[0.55rem] font-semibold disabled:opacity-55 w-full ${
                armed
                  ? "border-danger bg-[color-mix(in_srgb,var(--danger)_16%,var(--surface-2))] text-danger"
                  : "border-accent-strong bg-accent-strong text-white enabled:hover:border-accent enabled:hover:bg-accent enabled:hover:text-[#06121f]"
              }`}
              disabled={fulfill.phase === "pending"}
              onClick={() => {
                if (armed) onFulfill();
                else setArmed(true);
              }}
            >
              {fulfill.phase === "pending"
                ? "Marking fulfilled…"
                : armed
                  ? "Tap again to confirm"
                  : "Mark fulfilled"}
            </button>
          ) : (
            <div>
              <button
                type="button"
                className="cursor-not-allowed inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55 w-full"
                disabled
              >
                Mark fulfilled
              </button>
              <p className="text-muted mt-1.5 text-sm">{blockReason}</p>
            </div>
          )}
        </footer>
      </div>
    </>
  );
}
