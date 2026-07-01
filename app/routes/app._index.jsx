import { useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getSettings, saveSettings } from "../lib/settings.server";

/**
 * LOADER — runs on the server for GET requests (page load).
 * 1. authenticate.admin() verifies the request is a real, logged-in
 *    merchant inside Shopify admin, and gives us their session.
 * 2. We read that shop's settings and hand them to the component.
 */
export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const settings = await getSettings(session.shop);
  return { settings };
};

/**
 * ACTION — runs on the server for POST requests (form submit).
 * 1. Re-authenticate (every server request must be verified).
 * 2. Read the submitted form fields.
 * 3. Save them, scoped to this shop.
 * 4. Return a result the page uses to show a success toast.
 *
 * After an action runs, React Router automatically re-runs the loader,
 * so useLoaderData() below stays in sync with what we just saved.
 */
export const action = async ({ request }) => {
  const { session } = await authenticate.admin(request);

  const form = await request.formData();
  const data = Object.fromEntries(form); // FormData -> plain object

  await saveSettings(session.shop, data);

  return { ok: true };
};

export default function SettingsPage() {
  const { settings } = useLoaderData();
  const fetcher = useFetcher();
  const shopify = useAppBridge();

  const isSaving =
    ["loading", "submitting"].includes(fetcher.state) &&
    fetcher.formMethod === "POST";

  // Show a toast once the save completes successfully.
  useEffect(() => {
    if (fetcher.data?.ok) {
      shopify.toast.show("Settings saved");
    }
  }, [fetcher.data?.ok, shopify]);

  return (
    <s-page heading="AutoReply Contact">
      <fetcher.Form method="post">
        <s-stack direction="block" gap="large">

        <s-section heading="Form Response">
          <s-stack direction="block" gap="base">
            <s-text-field
              label="Success message"
              name="successMessage"
              value={settings.successMessage}
              details="The message to display when the form is submitted successfully."
            />
            <s-text-field
              label="Error message"
              name="errorMessage"
              value={settings.errorMessage}
              details="The message to display when the form submission fails."
            />
    
          </s-stack>
        </s-section>

        <s-section heading="Auto-reply email">
          <s-stack direction="block" gap="base">
            <s-text-field
              label="From email address"
              name="fromEmail"
              type="email"
              value={settings.fromEmail}
              details="The address the auto-reply is sent from."
            />
            <s-text-field
              label="Subject"
              name="subject"
              value={settings.subject}
            />
            <s-text-area
              label="Body"
              name="body"
              value={settings.body}
              rows={8}
              details="Use {customer_name} and {message} as placeholders."
            />
          </s-stack>
        </s-section>

        <s-section heading="Email sending (SMTP)">
          <s-stack direction="block" gap="base">
            <s-text-field
              label="SMTP host"
              name="smtpHost"
              value={settings.smtpHost}
              placeholder="smtp.gmail.com"
            />
            <s-text-field
              label="SMTP port"
              name="smtpPort"
              type="number"
              value={String(settings.smtpPort)}
            />
            <s-text-field
              label="SMTP username"
              name="smtpUser"
              value={settings.smtpUser}
            />
            <s-text-field
              label="SMTP password"
              name="smtpPass"
              type="password"
              value={settings.smtpPass}
              details="For Gmail, use an App Password (not your login password)."
            />
          </s-stack>
        </s-section>
        </s-stack>

        <s-box paddingBlockStart="large">
          <div
            style={{
              display: "inline-block",
              transform: "scale(1.25)",
              transformOrigin: "left center",
            }}
          >
            <s-button
              variant="primary"
              {...(isSaving ? { loading: true } : {})}
              onClick={(e) => {
                // s-button is a web component, not a native submit button,
                // so we trigger the form submission manually.
                e.target.closest("form")?.requestSubmit();
              }}
            >
              Save
            </s-button>
          </div>
        </s-box>
      </fetcher.Form>
    </s-page>
    
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
