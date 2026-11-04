import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * The only place the app opens a database connection.
 *
 * `server-only` makes the build fail if any browser code imports this file,
 * so DATABASE_URL can never be bundled into JavaScript sent to customers.
 *
 * The runtime connection uses the restricted `coral_app` role, which can read
 * and write rows but cannot create, alter or drop tables. Schema changes go
 * through migrations with the owner role instead.
 *
 * The client is created on first use (not at import time) so that building
 * the app never needs database credentials.
 */
function createDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
  }
  return drizzle({ client: neon(databaseUrl), schema });
}

export type Database = ReturnType<typeof createDb>;

let instance: Database | undefined;

export function getDb(): Database {
  instance ??= createDb();
  return instance;
}

export { schema };
