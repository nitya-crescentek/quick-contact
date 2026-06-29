import { authenticate } from "../shopify.server";
import { createSubmission } from "../lib/submissions.server";

/**
 * APP PROXY ENDPOINT — receives the storefront contact form.
 *
 * Storefront URL:  https://<shop>/apps/autoreply-contact/submit
 * Shopify forwards it here (/proxy/submit) and signs it with an HMAC.
 *
 * authenticate.public.appProxy() verifies that signature. If the request
 * didn't really come through Shopify's proxy, it throws — so we can trust
 * the `shop` it gives us and never accept a shop value from the browser.
 *
 * This file has only an `action` (no default export) — it's a pure
 * server endpoint, not a page.
 */

// A very small email sanity check. Not bulletproof, just rejects obvious junk.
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

  if (!shop) {
    return json({ ok: false, error: "Unknown shop" }, 401);
  }

  // 2. Read the submitted fields.
  const form = await request.formData();
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim();
  const message = String(form.get("message") || "").trim();

  // 3. Basic validation — a real email is the one thing we truly need.
  if (!looksLikeEmail(email)) {
    return json({ ok: false, error: "Please enter a valid email address." }, 400);
  }

  // 4. Store it. (Sending the auto-reply email comes in the next step.)
  await createSubmission(shop, { name, email, message });

  // 5. Tell the storefront form it worked.
  return json({ ok: true, message: "Thanks! We'll be in touch shortly." });
};

// If someone opens the proxy URL directly with a GET, don't 500 — just say no.
export const loader = async () => {
  return json({ ok: false, error: "Method not allowed" }, 405);
};
