-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AutoReplySettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "fromEmail" TEXT NOT NULL DEFAULT '',
    "subject" TEXT NOT NULL DEFAULT 'Thanks for contacting us!',
    "body" TEXT NOT NULL DEFAULT 'Hi {customer_name},

Thank you for reaching out! We will get back to you within 1-2 business days.

Best regards,
The Team',
    "smtpHost" TEXT NOT NULL DEFAULT '',
    "smtpPort" INTEGER NOT NULL DEFAULT 587,
    "smtpUser" TEXT NOT NULL DEFAULT '',
    "smtpPass" TEXT NOT NULL DEFAULT '',
    "formFields" TEXT NOT NULL DEFAULT ''
);
INSERT INTO "new_AutoReplySettings" ("body", "fromEmail", "id", "shop", "smtpHost", "smtpPass", "smtpPort", "smtpUser", "subject") SELECT "body", "fromEmail", "id", "shop", "smtpHost", "smtpPass", "smtpPort", "smtpUser", "subject" FROM "AutoReplySettings";
DROP TABLE "AutoReplySettings";
ALTER TABLE "new_AutoReplySettings" RENAME TO "AutoReplySettings";
CREATE UNIQUE INDEX "AutoReplySettings_shop_key" ON "AutoReplySettings"("shop");
CREATE TABLE "new_ContactSubmission" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "data" TEXT NOT NULL DEFAULT '{}',
    "replied" BOOLEAN NOT NULL DEFAULT false,
    "replyError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_ContactSubmission" ("createdAt", "email", "id", "message", "name", "replied", "replyError", "shop") SELECT "createdAt", "email", "id", "message", "name", "replied", "replyError", "shop" FROM "ContactSubmission";
DROP TABLE "ContactSubmission";
ALTER TABLE "new_ContactSubmission" RENAME TO "ContactSubmission";
CREATE INDEX "ContactSubmission_shop_idx" ON "ContactSubmission"("shop");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
