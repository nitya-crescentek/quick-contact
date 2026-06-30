import { authenticate } from "../shopify.server";
import { createSubmission, markReplyResult } from "../lib/submissions.server";
import { getSettings } from "../lib/settings.server";
import { parseFields } from "../lib/formFields";
import { sendAutoReply } from "../lib/mailer.server";

/**
 * APP PROXY ENDPOINT — receives the storefront contact form.
 *
 * Storefront URL:  https://<shop>/apps/autoreply-contact/submit
 * Shopify forwards it here (/proxy/submit) and signs it with an HMAC, which
 * authenticate.public.appProxy() verifies — so we can trust the `shop`.
 *
 * The form is data-driven: we read the shop's field config and collect exactly
 * the fields it defines (checkbox groups become arrays).
 */

function looksLikeEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const action = async ({ request }) => {
  // 1. Verify the request came from Shopify's proxy and learn which shop.
  const { session } = await authenticate.public.appProxy(request);
  const shop = session?.shop;
  if (!shop) return json({ ok: false, error: "Unknown shop" }, 401);

  // 2. Load this shop's field config + form values.
  const settings = await getSettings(shop);
  const fields = parseFields(settings.formFields);
  const form = await request.formData();

  // 3. Collect answers per the configured fields (checkbox -> array).
  const data = {};
  for (const f of fields) {
    if (f.type === "checkbox") {
      data[f.name] = form.getAll(f.name).map((v) => String(v));
    } else {
      data[f.name] = String(form.get(f.name) ?? "").trim();
    }
  }

  // 4. Server-side validation of required fields.
  for (const f of fields) {
    if (!f.required) continue;
    const v = data[f.name];
    const empty = Array.isArray(v) ? v.length === 0 : v === "";
    if (empty) {
      return json({ ok: false, error: `${f.label || f.name} is required.` }, 400);
    }
  }

  // 5. Reply-to address = the first email-type field's value.
  const emailField = fields.find((f) => f.type === "email");
  const replyTo = emailField ? String(data[emailField.name] || "") : "";
  if (emailField && replyTo && !looksLikeEmail(replyTo)) {
    return json({ ok: false, error: "Please enter a valid email address." }, 400);
  }

  // 6. Store first, so the message is never lost even if email fails.
  const submission = await createSubmission(shop, {
    name: data.name || "",
    email: replyTo,
    message: data.message || "",
    data: JSON.stringify(data),
  });

  // 7. Send the auto-reply if we have somewhere to send it, then record result.
  if (replyTo) {
    const result = await sendAutoReply({ settings, toEmail: replyTo, data });
    await markReplyResult(submission.id, {
      replied: result.ok,
      replyError: result.ok ? null : result.error,
    });
  } else {
    await markReplyResult(submission.id, {
      replied: false,
      replyError: "No email field configured to reply to.",
    });
  }

  // 8. Always tell the customer it was received.
  return json({ ok: true, message: "Thanks! We'll be in touch shortly." });
};

// If someone opens the proxy URL directly with a GET, don't 500 — just say no.
export const loader = async () => {
  return json({ ok: false, error: "Method not allowed" }, 405);
};
