const STATUSES = {
  new: { label: "New", glyph: "●" },
  paid: { label: "Paid", glyph: "◆" },
  fulfilled: { label: "Fulfilled", glyph: "✓" },
  cancelled: { label: "Cancelled", glyph: "✕" },
};

export default function StatusBadge({ status, large = false }) {
  const s = STATUSES[status] ?? { label: status, glyph: "•" };
  return (
    <span className={`badge badge-${status}${large ? " badge-lg" : ""}`}>
      <span className="glyph" aria-hidden="true">
        {s.glyph}
      </span>
      {s.label}
    </span>
  );
}
