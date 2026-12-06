import type { RequestEvent } from "@sveltejs/kit";
import { reject } from "../../_http";

const windowMs = 15 * 60_000;
const name = "shaxda-mobile-delete-reauth";
const path = "/api/v1/me/deletion";
export function recent(created: Date, now: number) {
  const age = now - created.getTime();
  return age >= 0 && age < windowMs;
}

async function key(event: RequestEvent) {
  const secret = event.platform?.env.BETTER_AUTH_SECRET;
  if (!secret) reject("service-unavailable");
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function message(start: number, id: string) {
  return new TextEncoder().encode(`shaxda:mobile:a3:${start}:${id}`);
}

// Retain the initiating account across the provider hop without exposing its id.
export async function startReauth(
  event: RequestEvent,
  id: string,
  now: number,
) {
  if (event.cookies.get(name)) return;
  const bytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", await key(event), message(now, id)),
  );
  event.cookies.set(
    name,
    `${now}.${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`,
    {
      path,
      maxAge: windowMs / 1000,
      httpOnly: true,
      sameSite: "strict",
      secure: event.url.protocol === "https:",
    },
  );
}

export async function checkReauth(
  event: RequestEvent,
  id: string,
  created: Date,
  now: number,
) {
  const binding = event.cookies.get(name);
  if (!recent(created, now)) {
    await startReauth(event, id, now);
    reject("reauth");
  }
  if (binding === undefined) return; // A recently signed-in owner can request directly.
  const parsed = /^(\d{1,16})\.([0-9a-f]{64})$/.exec(binding);
  if (!parsed) reject("differentAccount");
  const start = Number(parsed[1]);
  const bytes = Uint8Array.from(parsed[2]!.match(/../g)!, (pair) =>
    parseInt(pair, 16),
  );
  if (
    now < start ||
    now - start >= windowMs ||
    created.getTime() < start ||
    !(await crypto.subtle.verify(
      "HMAC",
      await key(event),
      bytes,
      message(start, id),
    ))
  )
    reject("differentAccount");
}

export function clearReauth(event: RequestEvent) {
  event.cookies.delete(name, { path, secure: event.url.protocol === "https:" });
}
