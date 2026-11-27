// Status badge: label + glyph carry the meaning, colour only reinforces.
// Class names stay literal so Tailwind's static scan generates them.
const STATUSES = {
  new: {
    label: "New",
    glyph: "●",
    classes:
      "border-[color-mix(in_srgb,var(--st-new)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-new)_14%,transparent)] text-st-new",
  },
  paid: {
    label: "Paid",
    glyph: "◆",
    classes:
      "border-[color-mix(in_srgb,var(--st-paid)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-paid)_14%,transparent)] text-st-paid",
  },
  fulfilled: {
    label: "Fulfilled",
    glyph: "✓",
    classes:
      "border-[color-mix(in_srgb,var(--st-fulfilled)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-fulfilled)_14%,transparent)] text-st-fulfilled",
  },
  cancelled: {
    label: "Cancelled",
    glyph: "✕",
    classes:
      "border-[color-mix(in_srgb,var(--st-cancelled)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-cancelled)_14%,transparent)] text-st-cancelled",
  },
  on_hold: {
    label: "On hold",
    glyph: "◷",
    classes:
      "border-[color-mix(in_srgb,var(--st-on-hold)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-on-hold)_14%,transparent)] text-st-on-hold",
  },
  part_refunded: {
    label: "Part refunded",
    glyph: "↩",
    classes:
      "border-[color-mix(in_srgb,var(--st-part-refunded)_40%,transparent)] bg-[color-mix(in_srgb,var(--st-part-refunded)_14%,transparent)] text-st-part-refunded",
  },
};

export default function StatusBadge({ status, large = false }) {
  const s = STATUSES[String(status ?? "").trim().toLowerCase()] ?? {
    label: status,
    glyph: "•",
    classes: "border-border bg-surface-2 text-muted",
  };
  return (
    <span
      className={`inline-flex items-center gap-[0.45rem] whitespace-nowrap rounded-full border px-[0.6rem] py-[0.15rem] text-[0.8rem] font-semibold ${s.classes}${large ? " px-[0.8rem] py-[0.3rem] text-[0.95rem]" : ""}`}
    >
      <span aria-hidden="true" className="text-[0.7rem] leading-none">
        {s.glyph}
      </span>
      {s.label}
    </span>
  );
}
