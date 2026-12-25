import { Link } from "@tanstack/react-router";
import { MapPin, Calendar, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface RequirementRowData {
  id: string;
  title: string;
  description?: string | null;
  category?: { name: string } | null;
  zone_preference?: string | null;
  city?: string | null;
  quantity?: string | null;
  budget_range?: string | null;
  is_urgent?: boolean;
  created_at: string;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Stacked mobile row for open requirements. */
export function RequirementMobileRow({
  r,
  onSendQuote,
}: {
  r: RequirementRowData;
  onSendQuote?: (r: RequirementRowData) => void;
}) {
  const zone = r.zone_preference ? `${r.zone_preference}${r.city ? `, ${r.city}` : ""}` : r.city || "Belagavi";
  return (
    <div className="border-b border-border bg-surface p-4 last:border-b-0">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-base font-semibold text-ink leading-snug">{r.title}</h3>
        {r.is_urgent && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-danger/30 bg-danger-bg px-2 py-0.5 text-[13px] font-semibold text-danger">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Urgent
          </span>
        )}
      </div>
      {r.description && <p className="mt-1 line-clamp-2 text-sm text-muted-text">{r.description}</p>}
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px]">
        {r.category?.name && (
          <div>
            <dt className="text-muted-text">Category</dt>
            <dd className="font-medium text-ink">{r.category.name}</dd>
          </div>
        )}
        <div>
          <dt className="text-muted-text">Zone</dt>
          <dd className="font-medium text-ink">{zone}</dd>
        </div>
        {r.quantity && (
          <div>
            <dt className="text-muted-text">Quantity</dt>
            <dd className="font-medium text-ink tabular-nums">{r.quantity}</dd>
          </div>
        )}
        <div>
          <dt className="text-muted-text">Posted</dt>
          <dd className="font-medium text-ink tabular-nums">{formatDate(r.created_at)}</dd>
        </div>
      </dl>
      <div className="mt-3">
        {onSendQuote ? (
          <Button variant="action" size="touch" className="w-full" onClick={() => onSendQuote(r)}>
            Send quote
          </Button>
        ) : (
          <Button asChild variant="action" size="touch" className="w-full">
            <Link to="/requirements" search={{ quote: r.id } as never}>Send quote</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

/** Desktop table row for open requirements. */
export function RequirementTableRow({
  r,
  onSendQuote,
}: {
  r: RequirementRowData;
  onSendQuote?: (r: RequirementRowData) => void;
}) {
  const zone = r.zone_preference ? `${r.zone_preference}${r.city ? `, ${r.city}` : ""}` : r.city || "Belagavi";
  return (
    <tr className="border-t border-border transition-colors hover:bg-[#F5F8FC]">
      <td className="px-4 py-3.5 align-top">
        <div className="flex items-start gap-2">
          <div className="min-w-0">
            <div className="font-semibold text-ink line-clamp-1">{r.title}</div>
            {r.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-muted-text">{r.description}</p>}
          </div>
          {r.is_urgent && (
            <span className="inline-flex shrink-0 items-center rounded-[4px] border border-danger/30 bg-danger-bg px-1.5 py-0.5 text-[13px] font-semibold text-danger">
              Urgent
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3.5 align-top text-sm whitespace-nowrap">
        {r.category?.name ? (
          <span className="inline-flex rounded-full border border-[#D4DFEE] bg-[#EEF3FA] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#245091]">
            {r.category.name}
          </span>
        ) : (
          <span className="text-muted-text">—</span>
        )}
      </td>
      <td className="px-4 py-3 align-top text-sm text-muted-text whitespace-nowrap">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {zone}
        </span>
      </td>
      <td className="px-4 py-3 align-top text-sm text-ink whitespace-nowrap tabular-nums">
        {r.quantity || r.budget_range || "—"}
      </td>
      <td className="px-4 py-3 align-top text-[13px] text-muted-text whitespace-nowrap tabular-nums">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {formatDate(r.created_at)}
        </span>
      </td>
      <td className="px-4 py-3 text-right align-top whitespace-nowrap">
        {onSendQuote ? (
          <Button variant="action" size="sm" onClick={() => onSendQuote(r)}>
            Send quote
          </Button>
        ) : (
          <Button asChild variant="action" size="sm">
            <Link to="/requirements" search={{ quote: r.id } as never}>Send quote</Link>
          </Button>
        )}
      </td>
    </tr>
  );
}
