import nodemailer from "nodemailer";

/**
 * Email sender — a thin wrapper around nodemailer.
 *
 * Deliberately knows nothing about Shopify. It just takes a shop's SMTP
 * settings + the customer's details and sends one email. That isolation
 * makes it easy to reason about and test.
 *
 * ".server.js" keeps this (and the SMTP password it handles) out of the
 * browser bundle.
 */

// Render a single answer (arrays — e.g. checkbox groups — become "a, b").
function valueToString(value) {
  if (Array.isArray(value)) return value.join(", ");
  return value == null ? "" : String(value);
}

/**
 * Replace {field_name} placeholders in the text with the submitted answers.
 *
 * Every key in `data` is available as {key}. For backwards compatibility with
 * the default template, {customer_name} is aliased to the `name` field.
 */
function applyTemplate(text, data) {
  let out = text || "";
  const vars = { ...data };
  if (vars.customer_name == null && data.name != null) {
    vars.customer_name = data.name;
  }
  for (const key of Object.keys(vars)) {
    // split/join = literal replace-all, no regex surprises from field names.
    out = out.split("{" + key + "}").join(valueToString(vars[key]));
  }
  return out;
}

/**
 * Build a nodemailer transport from a shop's SMTP settings.
 *
 * `secure` must be true ONLY for implicit-TLS port 465. Ports like
 * 587 / 2525 / 8025 (SMTP2GO, Gmail, etc.) use STARTTLS, which means
 * secure: false — nodemailer upgrades the connection automatically.
 */
function buildTransport(settings) {
  const port = Number(settings.smtpPort) || 587;
  return nodemailer.createTransport({
    host: settings.smtpHost,
    port,
    secure: port === 465,
    auth: {
      user: settings.smtpUser,
      pass: settings.smtpPass,
    },
  });
}

/**
 * Send the auto-reply to a customer.
 *
 * Returns { ok: true } on success, or { ok: false, error } on failure —
 * we never throw, so a mail problem can't break the form submission flow.
 *
 * @param {object} args
 * @param {object} args.settings - the shop's AutoReplySettings row
 * @param {string} args.toEmail  - the customer's email (reply-to)
 * @param {object} args.data     - the submitted answers, keyed by field name
 */
export async function sendAutoReply({ settings, toEmail, data }) {
  // Guard: if SMTP isn't configured yet, don't attempt to send.
  if (!settings.smtpHost || !settings.smtpUser || !settings.fromEmail) {
    return { ok: false, error: "Email not configured (missing SMTP host, user, or from address)." };
  }

  const answers = data || {};

  try {
    const transport = buildTransport(settings);
    await transport.sendMail({
      from: settings.fromEmail,
      to: toEmail,
      subject: applyTemplate(settings.subject, answers),
      text: applyTemplate(settings.body, answers),
    });
    return { ok: true };
  } catch (error) {
    // Surface a readable reason; we store this on the submission for the merchant.
    return { ok: false, error: error?.message || "Failed to send email." };
  }
}
