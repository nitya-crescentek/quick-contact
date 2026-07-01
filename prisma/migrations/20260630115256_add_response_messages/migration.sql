-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AutoReplySettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "successMessage" TEXT NOT NULL DEFAULT 'Thanks! We''ll be in touch shortly.',
    "errorMessage" TEXT NOT NULL DEFAULT 'Something went wrong, please try again later.',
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
INSERT INTO "new_AutoReplySettings" ("body", "formFields", "fromEmail", "id", "shop", "smtpHost", "smtpPass", "smtpPort", "smtpUser", "subject") SELECT "body", "formFields", "fromEmail", "id", "shop", "smtpHost", "smtpPass", "smtpPort", "smtpUser", "subject" FROM "AutoReplySettings";
DROP TABLE "AutoReplySettings";
ALTER TABLE "new_AutoReplySettings" RENAME TO "AutoReplySettings";
CREATE UNIQUE INDEX "AutoReplySettings_shop_key" ON "AutoReplySettings"("shop");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
