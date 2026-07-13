// scripts/migrate-data.cjs
const Database = require('better-sqlite3');
const { PrismaClient } = require('@prisma/client');

const sqlite = new Database('./prisma/dev.sqlite');
const pg = new PrismaClient();

// SQLite (via Prisma) stores DateTime as epoch milliseconds.
// better-sqlite3 reads the raw integer, so convert manually.
function toDate(value) {
  if (value === null || value === undefined) return null;
  return new Date(Number(value));
}

async function run() {
  const sessions = sqlite.prepare('SELECT * FROM Session').all();
  for (const s of sessions) {
    await pg.session.create({
      data: {
        ...s,
        isOnline: !!s.isOnline,
        accountOwner: !!s.accountOwner,
        collaborator: !!s.collaborator,
        emailVerified: !!s.emailVerified,
        expires: toDate(s.expires),
        refreshTokenExpires: toDate(s.refreshTokenExpires),
      },
    });
  }
  console.log(`Migrated ${sessions.length} sessions`);

  const submissions = sqlite.prepare('SELECT * FROM ContactSubmission').all();
  for (const c of submissions) {
    await pg.contactSubmission.create({
      data: {
        ...c,
        replied: !!c.replied,
        data: JSON.parse(c.data || '{}'),
        createdAt: toDate(c.createdAt),
      },
    });
  }
  console.log(`Migrated ${submissions.length} contact submissions`);

  const settings = sqlite.prepare('SELECT * FROM AutoReplySettings').all();
  for (const a of settings) {
    await pg.autoReplySettings.create({
      data: {
        ...a,
        formFields: a.formFields ? JSON.parse(a.formFields) : {},
      },
    });
  }
  console.log(`Migrated ${settings.length} auto-reply settings`);

  // The rows above keep their original SQLite ids, which leaves each table's
  // SERIAL sequence still sitting at 1 — the next app insert would collide on
  // the primary key. Advance every sequence past the highest id we copied.
  for (const table of ['ContactSubmission', 'AutoReplySettings']) {
    await pg.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'),
         COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1, false)`,
    );
  }
  console.log('Resynced id sequences');

  console.log('Migration done.');
}

run()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(() => pg.$disconnect());