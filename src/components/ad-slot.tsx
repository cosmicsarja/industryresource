import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: object[];
  }
}

const AD_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined;

export type AdFormat = "auto" | "rectangle" | "leaderboard" | "vertical";

const FORMAT_SIZES: Record<AdFormat, { w: number; h: number }> = {
  auto: { w: 0, h: 90 },
  rectangle: { w: 300, h: 250 },
  leaderboard: { w: 728, h: 90 },
  vertical: { w: 160, h: 600 },
};

interface AdSlotProps {
  slot: string;
  format?: AdFormat;
  className?: string;
  label?: string;
}

/**
 * AdSlot renders nothing until VITE_ADSENSE_CLIENT_ID is configured.
 * This prevents broken third-party requests and empty placeholder boxes.
 */
export function AdSlot({ slot, format = "auto", className = "" }: AdSlotProps) {
  const adRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!AD_CLIENT) return;
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // ignore duplicate push errors
    }
  }, []);

  if (!AD_CLIENT) return null;

  const { w, h } = FORMAT_SIZES[format];
  return (
    <div className={`overflow-hidden ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{
          display: "block",
          width: w ? `${w}px` : "100%",
          height: h ? `${h}px` : undefined,
        }}
        data-ad-client={AD_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format === "auto" ? "auto" : undefined}
        data-full-width-responsive={format === "auto" ? "true" : undefined}
      />
    </div>
  );
}

export function FooterBannerAd({ className = "" }: { className?: string }) {
  return <AdSlot slot="1111111111" format="auto" className={`mx-auto w-full max-w-4xl ${className}`} />;
}

export function SidebarRectAd({ className = "" }: { className?: string }) {
  return <AdSlot slot="2222222222" format="rectangle" className={`w-full ${className}`} />;
}

export function SidebarVerticalAd({ className = "" }: { className?: string }) {
  return <AdSlot slot="3333333333" format="vertical" className={`w-full ${className}`} />;
}
