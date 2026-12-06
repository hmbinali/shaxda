import { env, reset, runInDurableObject } from "cloudflare:test";
import { afterEach, expect, it } from "vitest";
import { QueueRooms } from "./queue-rooms";
import { internalPost } from "./queue-protocol";
import { ACTIVE_MAX_GLOBAL } from "./room-coordinator";
const bindings = env as {
  MATCH_ROOM: DurableObjectNamespace;
  MATCH_COORDINATOR: DurableObjectNamespace;
};
const rooms = new QueueRooms(bindings);
const id = "AAAAAAAAAAAAAAAAAAAAAA",
  other = "BBBBBBBBBBBBBBBBBBBBBQ",
  code = "ABCDEFGH";
const coordinator = () =>
  bindings.MATCH_COORDINATOR.get(
    bindings.MATCH_COORDINATOR.idFromName("global"),
  );
afterEach(async () => {
  await reset();
});
it("reserves once per pair and fences releases against invite rooms and other pairs", async () => {
  await expect(rooms.reserve(code, id)).resolves.toEqual({ ok: true });
  await expect(rooms.reserve(code, id)).resolves.toEqual({ ok: true });
  for (const [room, pair] of [
    [code, other],
    ["JKLMNPQR", id],
  ] as const)
    await expect(rooms.reserve(room, pair)).resolves.toEqual({
      ok: false,
      code: "roomCodeTaken",
    });
  await rooms.release(code, other);
  await coordinator().fetch(
    internalPost("/internal/coordinator/release", { roomCode: code }),
  );
  await expect(rooms.reserve(code, other)).resolves.toEqual({
    ok: false,
    code: "roomCodeTaken",
  });
  await rooms.release(code, id);
  const invite = await coordinator().fetch(
    internalPost("/internal/coordinator/reserve", {
      roomCode: code,
      ip: "local",
    }),
  );
  expect(await invite.json()).toEqual({ ok: true });
  await rooms.release(code, id);
  await expect(rooms.reserve(code, id)).resolves.toEqual({
    ok: false,
    code: "roomCodeTaken",
  });
});
it("enforces global capacity, including invite reservations, without charging IP quotas", async () => {
  await runInDurableObject(coordinator(), async (_instance, { storage }) => {
    await storage.put("coordinator", {
      activeRooms: Object.fromEntries(
        Array.from({ length: ACTIVE_MAX_GLOBAL }, (_, i) => [
          String(i),
          { ip: "local", createdAt: Date.now() },
        ]),
      ),
      createAttemptsByIp: {},
    });
  });
  await expect(rooms.reserve(code, id)).resolves.toEqual({
    ok: false,
    code: "capacityFull",
  });
});

it("retains the quick owner fence when an unsaved-room hold outlives its original reservation", async () => {
  const created = Date.now();
  const hold = {
    roomCode: code,
    quickPairId: id,
    roomCreatedAt: created,
    holdsUnsaved: true,
  };
  expect(
    (
      await coordinator().fetch(
        internalPost("/internal/coordinator/hold", hold),
      )
    ).ok,
  ).toBe(true);
  const stale = await coordinator().fetch(
    internalPost("/internal/coordinator/hold", {
      ...hold,
      quickPairId: other,
      holdsUnsaved: false,
    }),
  );
  expect(stale.status).toBe(409);
  await rooms.release(code, id);
  await expect(rooms.reserve(code, other)).resolves.toEqual({
    ok: false,
    code: "roomCodeTaken",
  });
  const released = await coordinator().fetch(
    internalPost("/internal/coordinator/release", {
      roomCode: code,
      quickPairId: id,
      roomCreatedAt: created,
    }),
  );
  expect(released.ok).toBe(true);
  await expect(rooms.reserve(code, other)).resolves.toEqual({ ok: true });
});
