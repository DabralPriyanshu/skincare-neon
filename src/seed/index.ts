/**
 * Fills an empty database with the shop's 45 products, categories, photos list and homepage, and creates the admin.
 *   npm run seed
 *
 * Safe to run any time: existing products are never touched, and an existing admin keeps their password.
 */
import config from "@payload-config";
import { sql } from "@payloadcms/db-postgres";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPayload } from "payload";

import { ensureAdmin } from "./ensureAdmin";

const payload = await getPayload({ config });
const log = (msg: string) => payload.logger.info(`[seed] ${msg}`);

async function seedCatalogue() {
  const counts = await Promise.all(
    (["products", "categories", "media"] as const).map((collection) => payload.count({ collection, overrideAccess: true })),
  );
  if (counts.some((c) => c.totalDocs > 0)) {
    log("Products, categories or photos already exist, so the catalogue was left as it is.");
    return;
  }

  const file = path.resolve(process.cwd(), "seed-data/catalog.json");
  // Tables are listed in the order they must be inserted.
  const tables = JSON.parse(await readFile(file, "utf8")) as Record<string, Record<string, unknown>[]>;
  const q = (name: string) => sql.identifier(name);

  // One transaction: either the whole catalogue is saved or nothing is.
  await payload.db.drizzle.transaction(async (tx) => {
    // The homepage is only filled in here if nobody has saved it yet.
    const home = await tx.execute(sql`select 1 from home limit 1`);
    for (const [table, rows] of Object.entries(tables)) {
      if (!rows.length || (table.startsWith("home") && home.rows.length)) continue;
      const columns = sql.join(Object.keys(rows[0]).map(q), sql`, `);
      await tx.execute(
        sql`insert into ${q(table)} (${columns}) select ${columns} from json_populate_recordset(null::${q(table)}, ${JSON.stringify(rows)}::json)`,
      );
      // Continue numbering after the seeded rows.
      if (typeof rows[0].id === "number") {
        await tx.execute(sql`select setval(pg_get_serial_sequence(${table}::text, 'id'), (select max(id) from ${q(table)}))`);
      }
    }
  });
  log(`Added ${tables.products.length} products, ${tables.categories.length} categories and ${tables.media.length} photos.`);
}

try {
  await seedCatalogue();
  await ensureAdmin(payload);
  log("Done.");
  process.exit(0);
} catch (err) {
  payload.logger.error({ err, msg: "[seed] Failed" });
  process.exit(1);
}
