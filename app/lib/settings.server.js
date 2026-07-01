import db from "../db.server";

/**
 * Data-access helpers for the AutoReplySettings table.
 *
 * This is the ONLY module that should read/write AutoReplySettings.
 * Keeping all DB access in one place means if the schema changes,
 * we only fix it here.
 *
 * The ".server.js" suffix guarantees this file is never bundled into
 * the browser build — important because it touches the database and
 * (indirectly) SMTP passwords.
 */

/**
 * Fetch the settings row for a shop. If the shop has never saved
 * settings, Prisma's column defaults (see schema.prisma) give us a
 * sensible starting row, so we create one on first access.
 *
 * @param {string} shop - the *.myshopify.com domain, e.g. "demo.myshopify.com"
 */
export async function getSettings(shop) {
  let settings = await db.autoReplySettings.findUnique({ where: { shop } });

  if (!settings) {
    settings = await db.autoReplySettings.create({ data: { shop } });
  }

  return settings;
}

/**
 * Create or update the settings for a shop in a single query (upsert).
 *
 * @param {string} shop
 * @param {object} data - the editable fields from the settings form
 */
export async function saveSettings(shop, data) {
  const fields = {
    successMessage: data.successMessage ?? "",
    errorMessage: data.errorMessage ?? "",
    fromEmail: data.fromEmail ?? "",
    subject: data.subject ?? "",
    body: data.body ?? "",
    smtpHost: data.smtpHost ?? "",
    smtpPort: Number(data.smtpPort) || 587,
    smtpUser: data.smtpUser ?? "",
    smtpPass: data.smtpPass ?? "",
  };

  return db.autoReplySettings.upsert({
    where: { shop },
    create: { shop, ...fields },
    update: fields,
  });
}

/**
 * Save just the form-field definition (a JSON string). Kept separate from
 * saveSettings so saving the email/SMTP form never disturbs the form builder
 * config, and vice versa.
 *
 * @param {string} shop
 * @param {string} formFieldsJson - already-normalized JSON string
 */
export async function saveFormFields(shop, formFieldsJson) {
  return db.autoReplySettings.upsert({
    where: { shop },
    create: { shop, formFields: formFieldsJson },
    update: { formFields: formFieldsJson },
  });
}
