import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { useMyVendor } from "@/lib/marketplace";
import { toast } from "sonner";
import { Send, Factory, LogIn } from "lucide-react";

export interface QuoteTargetRequirement {
  id: string;
  title: string;
  quantity?: string | null;
  budget_range?: string | null;
  zone_preference?: string | null;
}

export function SendQuoteDialog({
  requirement,
  onClose,
  onSubmitted,
}: {
  requirement: QuoteTargetRequirement;
  onClose: () => void;
  onSubmitted?: () => void;
}) {
  const { user, isAuthenticated } = useAuth();
  const { data: myVendor, isLoading: loadingVendor } = useMyVendor(user?.id);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [priceEstimate, setPriceEstimate] = useState("");
  const [deliveryEstimate, setDeliveryEstimate] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myVendor) return;
    if (!message.trim()) {
      toast.error("Please add a brief quote message.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("quotes").insert({
        requirement_id: requirement.id,
        vendor_id: myVendor.id,
        price_estimate: priceEstimate.trim() || null,
        delivery_estimate: deliveryEstimate.trim() || null,
        message: message.trim(),
      });
      if (error) throw error;

      toast.success("Quote sent to the buyer!");
      void qc.invalidateQueries({ queryKey: ["requirements-open"] });
      void qc.invalidateQueries({ queryKey: ["latest-requirements"] });
      void qc.invalidateQueries({ queryKey: ["vendor-matched-requirements"] });
      void qc.invalidateQueries({ queryKey: ["req-quotes", requirement.id] });
      void qc.invalidateQueries({ queryKey: ["my-requirements"] });
      onSubmitted?.();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not send quote");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-primary">
            Send quote
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-[4px] border border-border bg-page p-3 text-sm">
          <div className="font-semibold text-ink">{requirement.title}</div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted-text">
            {requirement.zone_preference && <span>Zone: {requirement.zone_preference}</span>}
            {requirement.quantity && <span>Qty: {requirement.quantity}</span>}
            {requirement.budget_range && <span>Budget: {requirement.budget_range}</span>}
          </div>
        </div>

        {!isAuthenticated ? (
          <div className="space-y-3 py-2 text-center">
            <p className="text-sm text-muted-text">
              Sign in with your workshop account to submit a quote directly to this buyer.
            </p>
            <Button
              size="touch"
              className="w-full"
              onClick={() => navigate({ to: "/auth", search: { redirect: `/requirements?quote=${requirement.id}` } as never })}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Login / sign up to quote
            </Button>
          </div>
        ) : loadingVendor ? (
          <p className="py-4 text-center text-sm text-muted-text">Checking your workshop profile…</p>
        ) : !myVendor ? (
          <div className="space-y-3 py-2 text-center">
            <p className="text-sm text-muted-text">
              You need a registered workshop profile before sending quotes to buyers.
            </p>
            <Button asChild size="touch" className="w-full">
              <Link to="/register-vendor">
                <Factory className="h-4 w-4" aria-hidden="true" />
                Register your business (Free)
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-[13px] text-muted-text">
              Quoting as <strong className="text-ink">{myVendor.business_name}</strong>
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sq-price">Price estimate</Label>
                <Input
                  id="sq-price"
                  placeholder="e.g. ₹18,500 or ₹180/pc"
                  value={priceEstimate}
                  onChange={(e) => setPriceEstimate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="sq-del">Delivery estimate</Label>
                <Input
                  id="sq-del"
                  placeholder="e.g. 5–7 working days"
                  value={deliveryEstimate}
                  onChange={(e) => setDeliveryEstimate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="sq-msg">Quote details *</Label>
              <Textarea
                id="sq-msg"
                required
                rows={4}
                placeholder="Share material/machining capability, GST terms, and next steps..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="touch" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="action" size="touch" loading={saving}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit quote
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
