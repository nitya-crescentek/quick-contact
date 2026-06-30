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

/**
 * Fill {customer_name} and {message} placeholders in the body/subject.
 */
function applyTemplate(text, { customerName, message }) {
  return (text || "")
    .replaceAll("{customer_name}", customerName || "there")
    .replaceAll("{message}", message || "");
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
 * @param {object} args.settings      - the shop's AutoReplySettings row
 * @param {string} args.toEmail       - the customer's email
 * @param {string} [args.customerName]
 * @param {string} [args.message]     - the customer's original message
 */
export async function sendAutoReply({ settings, toEmail, customerName, message }) {
  // Guard: if SMTP isn't configured yet, don't attempt to send.
  if (!settings.smtpHost || !settings.smtpUser || !settings.fromEmail) {
    return { ok: false, error: "Email not configured (missing SMTP host, user, or from address)." };
  }

  const vars = { customerName, message };

  try {
    const transport = buildTransport(settings);
    await transport.sendMail({
      from: settings.fromEmail,
      to: toEmail,
      subject: applyTemplate(settings.subject, vars),
      text: applyTemplate(settings.body, vars),
    });
    return { ok: true };
  } catch (error) {
    // Surface a readable reason; we store this on the submission for the merchant.
    return { ok: false, error: error?.message || "Failed to send email." };
  }
}
