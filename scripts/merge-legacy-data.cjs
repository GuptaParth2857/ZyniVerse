/**
 * Merge user-visible rows from the retired Supabase project into the current one.
 *
 * Read-only by default. Pass --commit to insert, --backup to write a compressed
 * JSON snapshot of the rows that would be inserted. Never writes credentials to
 * disk and never touches logs/cache/migrations tables.
 *
 * Usage:
 *   LEGACY_DB_URL=... CURRENT_DB_URL=... node scripts/merge-legacy-data.cjs --backup
 *   LEGACY_DB_URL=... CURRENT_DB_URL=... node scripts/merge-legacy-data.cjs --backup --commit
 */
const { Client } = require("pg");
const { mkdirSync, writeFileSync } = require("fs");
const { gzipSync } = require("zlib");
const { join } = require("path");

// Parent tables first, children after. Logs/caches/sessions/ad counters are
// deliberately excluded: they are stale, high-volume and not user content.
const TABLES = [
  "Achievement",
  "Activity",
  "UserActivity",
  "UserAchievement",
  "UserPoints",
  "EpisodeProgress",
  "Follow",
  "FriendRequest",
  "UserList",
  "UserListItem",
  "UserListLike",
  "ListEntry",
  "Review",
  "BlogPost",
  "BlogComment",
  "BlogPostLike",
  "ForumCategory",
  "ForumThread",
  "ForumPost",
  "ForumVote",
  "Club",
  "ClubMember",
  "ClubPost",
  "ClubPostComment",
  "ClubEvent",
  "ClubEventRSVP",
  "ClubPoll",
  "ClubPollOption",
  "ClubPollVote",
  "ClubReel",
  "ClubReelLike",
  "Conversation",
  "ConversationParticipant",
  "Message",
  "Moment",
  "MomentLike",
  "Notification",
  "Poll",
  "PollOption",
  "PollVote",
  "CommunityTag",
  "TagVote2",
  "ThemeSong",
  "Convention",
  "AnimeEvent",
  "ExternalAward",
  "Cosplay",
  "CosplayLike",
  "DoujinshiEntry",
  "TierList",
  "TierListItem",
  "TierListVote",
  "QuizScore",
  "Feedback",
  "FeedbackReply",
  "FeedbackLike",
  "FeedbackComment",
  "Reel",
  "ReelLike",
  "ReelComment",
  "ReelView",
];

const BATCH = 50;
const commit = process.argv.includes("--commit");
const makeBackup = process.argv.includes("--backup");

function client(url) {
  // Session pooler is IPv4. Local tooling needs the Supabase self-signed chain
  // accepted; no certificate or credential is written to disk.
  return new Client({ connectionString: url, connectionTimeoutMillis: 15000, ssl: { rejectUnauthorized: false } });
}

function normalise(value) {
  if (Buffer.isBuffer(value)) return { __buffer: value.toString("base64") };
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object") return JSON.stringify(value);
  return value;
}

function keyOf(row, columns) {
  // Column names are included so different unique indexes can never collide.
  return JSON.stringify([columns, columns.map((c) => normalise(row[c]))]);
}

function hasNull(row, columns) {
  return columns.some((c) => row[c] === null || row[c] === undefined);
}

async function columns(c, table) {
  const r = await c.query(
    `select column_name, is_nullable, column_default
       from information_schema.columns
      where table_schema='public' and table_name=$1
      order by ordinal_position`,
    [table]
  );
  return r.rows;
}

async function primaryKey(c, table) {
  const r = await c.query(
    `select kcu.column_name
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on tc.constraint_name=kcu.constraint_name and tc.table_schema=kcu.table_schema
      where tc.table_schema='public' and tc.table_name=$1
        and tc.constraint_type='PRIMARY KEY'
      order by kcu.ordinal_position`,
    [table]
  );
  return r.rows.map((row) => row.column_name);
}

/** Includes UNIQUE indexes that were created without a table constraint. */
async function uniqueKeys(c, table) {
  const r = await c.query(
    `select array_agg(a.attname::text order by k.ord) as columns
       from pg_index i
       join lateral unnest(i.indkey) with ordinality as k(attnum, ord) on true
       join pg_attribute a on a.attrelid=i.indrelid and a.attnum=k.attnum
      where i.indrelid=to_regclass($1) and i.indisunique
      group by i.indexrelid`,
    [`public."${table}"`]
  );
  return r.rows.map((row) => row.columns);
}

async function insertBatch(c, table, cols, rows) {
  const names = cols.map((col) => `"${col}"`).join(",");
  const values = rows
    .map((_, i) => `(${cols.map((__, j) => `$${i * cols.length + j + 1}`).join(",")})`)
    .join(",");
  const params = rows.flatMap((row) =>
    cols.map((col) => {
      const v = row[col];
      return typeof v === "bigint" ? v.toString() : v;
    })
  );
  await c.query(
    `insert into public."${table}" (${names}) values ${values} on conflict do nothing`,
    params
  );
}

(async () => {
  const oldC = client(process.env.LEGACY_DB_URL);
  const curC = client(process.env.CURRENT_DB_URL);
  const report = [];
  const backupRows = {};

  try {
    await Promise.all([oldC.connect(), curC.connect()]);

    for (const table of TABLES) {
      try {
        const [oldCols, curCols, pk] = await Promise.all([
          columns(oldC, table),
          columns(curC, table),
          primaryKey(curC, table),
        ]);
        if (!oldCols.length || !curCols.length || !pk.length) {
          report.push({ table, status: "skipped", reason: "missing table or primary key" });
          continue;
        }
        const oldNames = new Set(oldCols.map((c) => c.column_name));
        const requiredNew = curCols.filter(
          (c) => c.is_nullable === "NO" && !c.column_default && !oldNames.has(c.column_name)
        );
        if (requiredNew.length) {
          report.push({ table, status: "skipped", reason: "new required columns: " + requiredNew.map((c) => c.column_name).join(",") });
          continue;
        }
        const shared = oldCols.map((c) => c.column_name).filter((n) => curCols.some((c) => c.column_name === n));
        if (!shared.length) {
          report.push({ table, status: "skipped", reason: "no shared columns" });
          continue;
        }

        // ON CONFLICT DO NOTHING respects every UNIQUE index, not just the PK.
        // ThemeSong has a UNIQUE index on (mediaId,type,sequence) that is not
        // exposed as a table constraint, so include it when deciding what is
        // genuinely missing.
        const uniques = await uniqueKeys(curC, table);
        const keyColumns = [];
        for (const cols of [pk, ...uniques]) {
          if (!cols.length || !cols.every((c) => shared.includes(c))) continue;
          const signature = JSON.stringify(cols);
          if (!keyColumns.some((existing) => JSON.stringify(existing) === signature)) {
            keyColumns.push(cols);
          }
        }
        if (!keyColumns.length) {
          report.push({ table, status: "skipped", reason: "primary key not present in legacy table" });
          continue;
        }
        const selectedColumns = [...new Set(keyColumns.flat())];
        const [oldRows, curRows] = await Promise.all([
          oldC.query(`select ${shared.map((n) => `"${n}"`).join(",")} from public."${table}"`),
          curC.query(`select ${selectedColumns.map((n) => `"${n}"`).join(",")} from public."${table}"`),
        ]);

        const keySets = keyColumns.map((cols) => ({
          cols,
          // Postgres UNIQUE indexes allow multiple NULL combinations, so a key
          // containing NULL cannot be used to decide that a row is a duplicate.
          values: new Set(
            curRows.rows
              .filter((row) => !hasNull(row, cols))
              .map((row) => keyOf(row, cols))
          ),
        }));
        const oldSeen = new Set();
        const missing = [];
        for (const row of oldRows.rows) {
          const active = keySets.filter(({ cols }) => !hasNull(row, cols));
          // A row is already present if ANY current unique key matches it.
          if (active.some(({ cols, values }) => values.has(keyOf(row, cols)))) continue;
          // Skip logical duplicates inside the legacy side too; the database
          // would reject them on the same UNIQUE index.
          const rowKeys = active.map(({ cols }) => keyOf(row, cols));
          if (rowKeys.some((k) => oldSeen.has(k))) continue;
          for (const k of rowKeys) oldSeen.add(k);
          missing.push(row);
        }
        if (!missing.length) {
          report.push({ table, status: "ok", missing: 0 });
          continue;
        }

        if (makeBackup) backupRows[table] = missing.map((row) => {
          const out = {};
          for (const [k, v] of Object.entries(row)) out[k] = normalise(v);
          return out;
        });

        if (commit) {
          await curC.query("begin");
          try {
            for (let i = 0; i < missing.length; i += BATCH) {
              await insertBatch(curC, table, shared, missing.slice(i, i + BATCH));
            }
            await curC.query("commit");
          } catch (e) {
            await curC.query("rollback");
            throw e;
          }
        }
        report.push({ table, status: commit ? "merged" : "dry", missing: missing.length });
      } catch (e) {
        report.push({ table, status: "error", message: String(e.message).slice(0, 140) });
      }
    }

    if (makeBackup) {
      const dir = join(process.cwd(), "backups");
      mkdirSync(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const file = join(dir, `legacy-user-data-${stamp}.json.gz`);
      writeFileSync(file, gzipSync(JSON.stringify(backupRows, null, 2), { level: 9 }));
      console.log("backup=" + file);
    }

    console.log("mode=" + (commit ? "COMMIT" : "dry-run"));
    for (const r of report) {
      console.log(
        `${r.table}: ${r.status}` +
          (r.missing !== undefined ? ` missing=${r.missing}` : "") +
          (r.reason ? ` reason=${r.reason}` : "") +
          (r.message ? ` message=${r.message}` : "")
      );
    }
    const total = report.reduce((n, r) => n + (r.missing || 0), 0);
    console.log("total_missing_rows=" + total);
  } catch (e) {
    console.error("fatal=" + String(e.message).slice(0, 200));
    process.exitCode = 1;
  } finally {
    await Promise.all([oldC.end().catch(() => {}), curC.end().catch(() => {})]);
  }
})();
