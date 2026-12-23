import { cn } from "@/lib/utils";

export interface SpecPlateRow {
  label: string;
  value: string;
  /** Optional quantity / condition / secondary cell */
  meta?: string;
}

/**
 * Signature industrial nameplate component.
 * Renders real database fields inside a crisp bordered table — never invents values.
 */
export function SpecPlate({
  rows,
  caption,
  maxRows = 3,
  className,
}: {
  rows: SpecPlateRow[];
  caption?: string;
  maxRows?: number;
  className?: string;
}) {
  const visible = rows.filter((r) => r.label && r.value).slice(0, maxRows);
  if (visible.length === 0) return null;

  const hasMeta = visible.some((r) => Boolean(r.meta));

  return (
    <div className={cn("overflow-hidden rounded-[4px] border border-border bg-page", className)}>
      {caption && (
        <div className="border-b border-border bg-secondary px-2.5 py-1.5 text-[12px] font-semibold text-muted-text">
          {caption}
        </div>
      )}
      <table className="w-full border-collapse text-[13px] leading-snug">
        <tbody>
          {visible.map((row, i) => (
            <tr key={`${row.label}-${i}`} className="border-t border-border first:border-t-0">
              <th
                scope="row"
                className={cn(
                  "whitespace-nowrap px-2.5 py-1.5 text-left font-medium text-muted-text align-top",
                  hasMeta ? "w-[1%]" : "w-[36%]",
                )}
              >
                {row.label}
              </th>
              <td className="px-2.5 py-1.5 font-semibold text-ink align-top break-words tabular-nums">
                {row.value}
              </td>
              {hasMeta && (
                <td className="w-[1%] whitespace-nowrap border-l border-border px-2.5 py-1.5 text-right font-medium text-muted-text align-top tabular-nums">
                  {row.meta ?? "—"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Convert a vendor's real `machine_list` JSON array into spec plate rows. */
export function vendorMachinesToSpecRows(machineList: unknown): SpecPlateRow[] {
  if (!Array.isArray(machineList) || machineList.length === 0) return [];
  const rows: SpecPlateRow[] = [];
  for (const item of machineList) {
    if (!item || typeof item !== "object") continue;
    const m = item as { name?: string; count?: number | string; brand?: string; capacity?: string };
    const name = typeof m.name === "string" ? m.name.trim() : "";
    if (!name) continue;
    const valueParts = [name, m.brand ? String(m.brand).trim() : "", m.capacity ? String(m.capacity).trim() : ""].filter(
      Boolean,
    );
    rows.push({
      label: "Machine",
      value: valueParts.join(" · "),
      meta: m.count !== undefined && m.count !== null && String(m.count).trim() !== "" ? `Qty ${m.count}` : undefined,
    });
  }
  return rows;
}

/** Convert a machine listing's real columns & `specifications` JSONB into spec plate rows. */
export function machineSpecsToSpecRows(input: {
  machine_type?: string | null;
  brand?: string | null;
  model?: string | null;
  manufacture_year?: number | null;
  condition?: string | null;
  quantity_available?: number | null;
  specifications?: Record<string, unknown> | null;
}): SpecPlateRow[] {
  const rows: SpecPlateRow[] = [];
  if (input.machine_type) {
    rows.push({ label: "Type", value: input.machine_type });
  }
  const brandModel = [input.brand, input.model].filter(Boolean).join(" ");
  if (brandModel) {
    rows.push({ label: "Make / model", value: brandModel });
  }
  if (input.manufacture_year) {
    rows.push({ label: "Year", value: String(input.manufacture_year) });
  }
  if (input.specifications && typeof input.specifications === "object") {
    for (const [k, v] of Object.entries(input.specifications)) {
      if (v === null || v === undefined || String(v).trim() === "") continue;
      rows.push({
        label: k.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
        value: String(v),
      });
    }
  }
  if (input.quantity_available && input.quantity_available > 1) {
    rows.push({ label: "Available", value: `${input.quantity_available} units` });
  }
  return rows;
}
