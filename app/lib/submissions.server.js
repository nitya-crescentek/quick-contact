import db from "../db.server";

/**
 * Data-access helpers for the ContactSubmission table.
 * Same idea as settings.server.js: the only place that touches this table.
 */

/**
 * Store an incoming contact-form submission.
 *
 * `name`/`email`/`message` are kept as first-class columns for convenient
 * display and indexing; `data` is the full JSON of every answered field.
 *
 * @param {string} shop
 * @param {{name?: string, email?: string, message?: string, data?: string}} fields
 */
export async function createSubmission(shop, fields) {
  return db.contactSubmission.create({
    data: {
      shop,
      name: fields.name ?? "",
      email: fields.email ?? "",
      message: fields.message ?? "",
      data: fields.data ?? "{}",
    },
  });
}

/**
 * Record the outcome of the auto-reply attempt for a submission.
 *
 * @param {number} id
 * @param {{replied: boolean, replyError?: string|null}} result
 */
export async function markReplyResult(id, { replied, replyError = null }) {
  return db.contactSubmission.update({
    where: { id },
    data: { replied, replyError },
  });
}

/**
 * List a shop's submissions, newest first. Capped so the admin page
 * stays fast even with thousands of rows.
 *
 * @param {string} shop
 */
export async function listSubmissions(shop, take = 100) {
  return db.contactSubmission.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take,
  });
}
