// The same migrations and SQL used by the Workers pool, with an in-memory database
// for the SvelteKit handler tests. Requests enter with a signed local session.
import { vi } from "vitest";
import { createHmac, randomUUID } from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { resolveAccountSession } from "$lib/server/auth/deletion";
import type { RequestEvent, RequestHandler } from "@sveltejs/kit";

vi.mock("$app/server", () => ({ getRequestEvent: () => undefined }));

const migrations = import.meta.glob<string>(
  "../../../../../packages/db/migrations/*.sql",
  {
    eager: true,
    query: "?raw",
    import: "default",
  },
);

export function testStore() {
  const sql = new DatabaseSync(":memory:");
  for (const path of Object.keys(migrations).sort())
    sql.exec(migrations[path]!);

  function prepare(query: string, args: SQLInputValue[] = []) {
    const stmt = sql.prepare(query);
    const readRows = () => ({ success: true, results: stmt.all(...args) });
    return {
      readRows,
      bind: (...values: SQLInputValue[]) => prepare(query, values),
      first: async () => stmt.get(...args) ?? null,
      all: async () => readRows(),
      run: async () => ({ meta: stmt.run(...args) }),
      raw: async () => {
        stmt.setReturnArrays(true);
        return stmt.all(...args);
      },
    };
  }
  const DB = {
    prepare,
    async batch(stmts: ReturnType<typeof prepare>[]) {
      sql.exec("BEGIN");
      try {
        // SQLite transactions must finish before another section starts its D1 batch.
        const rows = stmts.map((stmt) => stmt.readRows());
        sql.exec("COMMIT");
        return rows;
      } catch (err) {
        sql.exec("ROLLBACK");
        throw err;
      }
    },
  } as unknown as App.Platform["env"]["DB"];

  const env: App.Platform["env"] = {
    DB,
    AUTH_BASE_URL: "http://localhost",
    BETTER_AUTH_SECRET: randomUUID(),
    GOOGLE_CLIENT_ID: "local-client",
    GOOGLE_CLIENT_SECRET: "local-secret",
  };
  function account(id: string, username: string | null = null) {
    sql
      .prepare(
        "INSERT INTO user(id, name, email, username) VALUES (?, ?, ?, ?)",
      )
      .run(id, username ?? "pending_test", id + "@example.test", username);
    if (username)
      sql
        .prepare(
          "INSERT INTO username_claim(username,user_id,claimed_at) VALUES (?,?,0)",
        )
        .run(username, id);
  }

  function session(id: string, created = Date.now()) {
    const token = randomUUID();
    sql
      .prepare(
        "INSERT INTO session(id,user_id,token,created_at,updated_at,expires_at) VALUES (?,?,?,?,?,?)",
      )
      .run(
        randomUUID(),
        id,
        token,
        created,
        created,
        Date.now() + 14 * 86_400_000,
      );
    const signature = createHmac("sha256", env.BETTER_AUTH_SECRET)
      .update(token)
      .digest("base64");
    return (
      "better-auth.session_token=" + encodeURIComponent(token + "." + signature)
    );
  }

  const jar = new Map<string, string>();
  async function call(
    handler: RequestHandler,
    path: string,
    options: {
      cookie?: string;
      body?: unknown;
      method?: string;
      params?: Record<string, string>;
      origin?: string;
    } = {},
  ) {
    const headers = new Headers();
    if (options.cookie) headers.set("cookie", options.cookie);
    if (options.origin) headers.set("origin", options.origin);
    if (options.body !== undefined)
      headers.set("content-type", "application/json");
    const url = new URL(path, env.AUTH_BASE_URL);
    const resolved = await resolveAccountSession(env, headers);
    const event = {
      url,
      request: new Request(url, {
        method: options.method ?? (options.body === undefined ? "GET" : "POST"),
        headers,
        body: JSON.stringify(options.body),
      }),
      params: options.params ?? {},
      platform: { env },
      cookies: {
        get: (k: string) => jar.get(k),
        set: (k: string, v: string) => jar.set(k, v),
        delete: (k: string) => jar.delete(k),
      },
      locals: {
        user: resolved?.user ?? null,
        session: resolved?.session ?? null,
        pendingDeletion:
          resolved?.dueAt == null ? undefined : { dueAt: resolved.dueAt },
      },
    };
    return handler(event as unknown as RequestEvent);
  }
  return { sql, env, account, session, call };
}
