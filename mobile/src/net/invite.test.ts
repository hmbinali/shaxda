import { responseFixtures } from "@shaxda/shared/api";
import { setAuthTokenSource } from "./session";
import { readIdentity, requestTicket } from "./identity";
import { createInvite, inviteUrl } from "./invite";
import { requestApi } from "./web";

const wire = jest.fn();
const originalFetch = globalThis.fetch;
function response(body: unknown, status = 200) {
  wire.mockResolvedValueOnce({
    status,
    ok: status < 300,
    json: async () => body,
  });
}
function signedIn() {
  const source = {
    getToken: jest.fn(async () => "private-session"),
    clear: jest.fn(async () => {}),
  };
  setAuthTokenSource(source);
  return source;
}
const roomCode = "ABCDEFGH";
beforeEach(() => {
  globalThis.fetch = wire;
  wire.mockReset();
});
afterEach(() => {
  setAuthTokenSource(null);
  globalThis.fetch = originalFetch;
});

test("a local guest can create and share without an identity call or challenge token", async () => {
  expect(await readIdentity()).toEqual({ status: "signedOut" });
  response({ v: 1, type: "roomCreated", roomCode });
  expect(await createInvite({ kind: "guest", displayName: "Marti" })).toBe(
    roomCode,
  );
  expect(wire).toHaveBeenCalledTimes(1);
  expect(wire.mock.calls[0][1].body).toBe("{}");
  expect(inviteUrl(roomCode)).toBe(
    "http://localhost:5173/online?room=ABCDEFGH",
  );
});

test("only the web Worker receives the bearer, only tickets and the widget token go to the game Worker", async () => {
  signedIn();
  response({ ticket: "fresh.create", expiresAt: Date.now() + 90000 });
  response({ v: 1, type: "roomCreated", roomCode });
  await createInvite({ kind: "account" }, "challenge", true);
  expect(wire.mock.calls[0][0]).toBe(
    "http://localhost:5173/api/online/identity",
  );
  expect(wire.mock.calls[0][1].headers.Authorization).toBe(
    "Bearer private-session",
  );
  expect(JSON.parse(wire.mock.calls[0][1].body)).toEqual({ action: "create" });
  expect(JSON.stringify(wire.mock.calls[1])).not.toContain("private-session");
  expect(JSON.parse(wire.mock.calls[1][1].body)).toEqual({
    turnstileToken: "challenge",
    identityTicket: "fresh.create",
    options: { ratedRequest: true },
  });
});

test("pending deletion, expired tickets and a revoked session fail closed", async () => {
  const source = signedIn();
  response({ error: "account-pending-deletion" }, 403);
  expect(await readIdentity()).toEqual({ status: "pendingDeletion" });
  response({ error: "account-pending-deletion" }, 403);
  await expect(createInvite({ kind: "account" })).rejects.toThrow(
    "account-pending-deletion",
  );
  response({ ticket: "old.ticket", expiresAt: 1 });
  await expect(requestTicket("reconnect", roomCode)).rejects.toThrow(
    "identityExpired",
  );
  response({ error: "signed-out" }, 401);
  await expect(requestTicket("join", roomCode)).rejects.toThrow("signed-out");
  expect(source.clear).toHaveBeenCalledTimes(1);
  expect(
    wire.mock.calls.every(([url]) => url.endsWith("/api/online/identity")),
  ).toBe(true);
});

test("v1 validates request components, strips additions and reads machine errors", async () => {
  await expect(
    requestApi("matchRating", { params: { id: "bad" } }),
  ).rejects.toThrow();
  expect(wire).not.toHaveBeenCalled();
  const params = { id: "ABCDEFGHJKLMNPQRST24" };
  response({ ...responseFixtures.matchRating, extra: true });
  expect(await requestApi("matchRating", { params })).toEqual(
    responseFixtures.matchRating,
  );
  expect(wire.mock.calls[0][1].body).toBeUndefined();
  response({ error: { code: "match-not-found" } }, 404);
  await expect(requestApi("matchRating", { params })).rejects.toMatchObject({
    status: 404,
    code: "match-not-found",
  });
});
