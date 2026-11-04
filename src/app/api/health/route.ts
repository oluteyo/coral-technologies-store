import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/lib/db";

/**
 * GET /api/health – confirms the deployed app can reach the database.
 *
 * Deliberately reveals nothing beyond ok/unavailable: no error messages,
 * hostnames or row data, because anyone on the internet can call it.
 */
export async function GET() {
  await connection(); // always run at request time, never prerender

  try {
    await getDb().execute(sql`select 1`);
    return Response.json(
      { status: "ok", database: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[health] database check failed", error);
    return Response.json(
      { status: "degraded", database: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
