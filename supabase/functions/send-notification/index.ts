// Supabase Edge Function: send-notification
// Dispatches pending rows from public.notifications to WhatsApp Business Cloud API.
//
// Deploy later when you add Meta credentials:
//   supabase secrets set WHATSAPP_TOKEN=... WHATSAPP_PHONE_NUMBER_ID=... NOTIFICATION_DISPATCH_SECRET=...
//   supabase functions deploy send-notification
//
// Invoke via Supabase Cron (pg_cron + pg_net) or Database Webhook with header:
//   Authorization: Bearer <NOTIFICATION_DISPATCH_SECRET>

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface PendingNotification {
  id: string;
  recipient_phone: string | null;
  title: string;
  body: string;
  link_url: string | null;
  channel: "in_app" | "whatsapp" | "sms";
}

const SITE_URL = "https://www.industryresource.in";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const dispatchSecret = Deno.env.get("NOTIFICATION_DISPATCH_SECRET");
  if (dispatchSecret) {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (authHeader !== `Bearer ${dispatchSecret}`) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase env vars" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const waToken = Deno.env.get("WHATSAPP_TOKEN");
  const waPhoneId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  const waTemplate = Deno.env.get("WHATSAPP_TEMPLATE_NAME"); // Optional approved Meta template

  const admin = createClient(supabaseUrl, serviceKey);

  const { data: rows, error: fetchErr } = await admin
    .from("notifications")
    .select("id,recipient_phone,title,body,link_url,channel")
    .eq("delivery_status", "pending")
    .eq("channel", "whatsapp")
    .not("recipient_phone", "is", null)
    .order("created_at", { ascending: true })
    .limit(25);

  if (fetchErr) {
    return new Response(JSON.stringify({ error: fetchErr.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const pending = (rows ?? []) as PendingNotification[];

  // Gracefully report when WhatsApp Cloud API secrets haven't been configured yet.
  if (!waToken || !waPhoneId) {
    return new Response(
      JSON.stringify({
        configured: false,
        pending: pending.length,
        message:
          "WhatsApp Cloud API secrets are not set yet. In-app notifications work now; add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to start sending outbound WhatsApp alerts.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  let sent = 0;
  let failed = 0;

  for (const n of pending) {
    const to = (n.recipient_phone ?? "").replace(/\D/g, "");
    if (!to) {
      await admin
        .from("notifications")
        .update({ delivery_status: "skipped", provider_error: "Missing recipient phone" })
        .eq("id", n.id);
      continue;
    }

    const fullLink = n.link_url ? `${SITE_URL}${n.link_url}` : SITE_URL;
    const textBody = `${n.title}\n${n.body}\n${fullLink}`;

    const payload = waTemplate
      ? {
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: waTemplate,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: n.title },
                  { type: "text", text: n.body },
                  { type: "text", text: fullLink },
                ],
              },
            ],
          },
        }
      : {
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: textBody, preview_url: false },
        };

    try {
      const res = await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${waToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        failed++;
        await admin
          .from("notifications")
          .update({
            delivery_status: "failed",
            provider_error: JSON.stringify(json).slice(0, 400),
          })
          .eq("id", n.id);
        continue;
      }

      const msgId = json?.messages?.[0]?.id ?? null;
      sent++;
      await admin
        .from("notifications")
        .update({
          delivery_status: "sent",
          provider_message_id: msgId,
          provider_error: null,
          sent_at: new Date().toISOString(),
        })
        .eq("id", n.id);
    } catch (err) {
      failed++;
      await admin
        .from("notifications")
        .update({
          delivery_status: "failed",
          provider_error: err instanceof Error ? err.message : "Network error",
        })
        .eq("id", n.id);
    }
  }

  return new Response(
    JSON.stringify({ configured: true, processed: pending.length, sent, failed }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
