import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function WhatsAppButton({
  phone,
  vendorId,
  vendorName,
  pageContext,
  label = "WhatsApp",
  message,
  className,
  size = "default",
}: {
  phone?: string | null;
  vendorId?: string;
  vendorName?: string;
  pageContext?: string;
  label?: string;
  message?: string;
  className?: string;
  size?: "sm" | "default" | "lg" | "touch" | "icon";
}) {
  if (!phone) return null;
  const cleaned = phone.replace(/\D/g, "");
  if (!cleaned) return null;
  const number = cleaned.startsWith("91") && cleaned.length > 10 ? cleaned : `91${cleaned.slice(-10)}`;

  const resolvedMessage =
    message ??
    (vendorName
      ? `Hi ${vendorName}, I found your listing${pageContext ? ` (${pageContext})` : ""} on IndustryResource (www.industryresource.in).`
      : `Hi, I found your listing${pageContext ? ` (${pageContext})` : ""} on IndustryResource (www.industryresource.in).`);

  const url = `https://wa.me/${number}?text=${encodeURIComponent(resolvedMessage)}`;

  const handleClick = () => {
    if (vendorId) {
      void supabase.from("analytics_events").insert({
        vendor_id: vendorId,
        event_type: "whatsapp_click",
      });
    }
  };

  return (
    <Button asChild variant="whatsapp" size={size} className={cn("font-semibold", className)}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        aria-label={label ? `${label}${vendorName ? ` ${vendorName}` : ""}` : `WhatsApp${vendorName ? ` ${vendorName}` : ""}`}
      >
        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        {label ? <span>{label}</span> : null}
      </a>
    </Button>
  );
}
