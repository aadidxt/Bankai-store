import { parseTable } from "@/lib/catalog";

export function SizeTable({ label, table }: { label: string; table: string }) {
  const t = parseTable(table);
  if (!t.columns.length) return null;
  return (
    <div>
      <p className="mb-3 text-sm font-semibold">{label}</p>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-panel text-xs uppercase tracking-wider text-muted">
            <tr>{t.columns.map((c, i) => <th key={i} className="px-4 py-3 font-semibold">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {t.rows.map((r, ri) => (
              <tr key={ri}>{t.columns.map((_, i) => <td key={i} className={`px-4 py-3 ${i === 0 ? "font-semibold" : "text-muted"}`}>{r[i] ?? ""}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Garment measurements in inches. Between sizes? Size down for a regular fit.</p>
    </div>
  );
}
