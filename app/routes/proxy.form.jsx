import { authenticate } from "../shopify.server";
import { getSettings } from "../lib/settings.server";
import { parseFields } from "../lib/formFields";

/**
 * APP PROXY (GET) — returns the shop's contact-form field definition as JSON.
 *
 * Storefront URL:  https://<shop>/apps/autoreply-contact/form
 * The theme block fetches this on page load and renders the inputs from it.
 *
 * We only ever return the *form structure* here — never SMTP creds or any
 * other setting. parseFields() guarantees the output is normalized/sanitized.
 */
export const loader = async ({ request }) => {
  const { session } = await authenticate.public.appProxy(request);
  const shop = session?.shop;

  if (!shop) {
    return new Response(JSON.stringify({ fields: [] }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const settings = await getSettings(shop);
  const fields = parseFields(settings.formFields);

  return new Response(JSON.stringify({ 
    fields,
    successMessage: settings.successMessage,
    errorMessage: settings.errorMessage,
   }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      // Small cache so repeated page views don't re-hit the app every time.
      "Cache-Control": "public, max-age=30",
    },
  });
};
