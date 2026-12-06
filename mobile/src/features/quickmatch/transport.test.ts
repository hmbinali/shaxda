import { openQueueSocket, readQueueEntry } from "./transport";
const status = {
  status: "complete",
  quickMatch: true,
  account: {
    username: "player_a",
    avatar: { mode: "initial", imageUrl: null, color: "#123", initial: "P" },
  },
};
const source = () => ({
  getToken: jest.fn(async () => "session-secret" as string | null),
  clear: jest.fn(async () => {}),
});
function reply(body: unknown, code = 200) {
  return { ok: code === 200, status: code, json: async () => body } as Response;
}

it("keeps the bearer on the web Worker and validates a new queue ticket for each connection", async () => {
  const session = source();
  const http = jest
    .fn<Promise<Response>, [string, RequestInit]>()
    .mockResolvedValueOnce(reply(status))
    .mockResolvedValueOnce(
      reply({ ticket: "first.signature", expiresAt: Date.now() + 90000 }),
    )
    .mockResolvedValueOnce(
      reply({ ticket: "second.signature", expiresAt: Date.now() + 90000 }),
    );
  const entry = await readQueueEntry(session, http);
  if (entry.kind !== "eligible") throw Error();
  expect(http).toHaveBeenCalledTimes(1);
  expect(await entry.ticket()).toBe("first.signature");
  expect(await entry.ticket()).toBe("second.signature");
  for (const [url, init] of http.mock.calls) {
    expect(url).toBe("http://localhost:5173/api/online/identity");
    expect(init).toMatchObject({
      credentials: "omit",
      redirect: "error",
      headers: { Authorization: "Bearer session-secret" },
    });
    if (init?.method === "POST") expect(init.body).toBe('{"action":"queue"}');
  }
  session.getToken.mockResolvedValue("different-token");
  await expect(entry.ticket()).rejects.toMatchObject({ code: "signedOut" });
  expect(http).toHaveBeenCalledTimes(3);
});

it.each([
  [reply({ ...status, quickMatch: undefined }), "disabled"],
  [reply({ status: "signedOut" }), "signedOut"],
  [reply({ status: "incomplete" }), "incomplete"],
  [reply({ status: "complete" }), "unavailable"],
  [reply({ error: "account-pending-deletion" }, 403), "pending"],
])("gates the search on the server identity %#", async (response, kind) => {
  expect(
    await readQueueEntry(source(), jest.fn().mockResolvedValue(response)),
  ).toEqual({ kind });
});
it("clears only a current rejected session and rejects expired or malformed tickets", async () => {
  for (const [response, code] of [
    [reply({ error: "signed-out" }, 401), "signedOut"],
    [reply({ error: "quick-match-disabled" }, 403), "queueDisabled"],
    [reply({ ticket: "a.b", expiresAt: 1 }), "identityExpired"],
    [
      reply({ ticket: "malformed", expiresAt: Date.now() + 90000 }),
      "identityInvalid",
    ],
  ] as const) {
    const session = source();
    const http = jest
      .fn()
      .mockResolvedValueOnce(reply(status))
      .mockResolvedValueOnce(response);
    const entry = await readQueueEntry(session, http);
    if (entry.kind !== "eligible") throw Error();
    await expect(entry.ticket()).rejects.toMatchObject({ code });
    expect(session.clear).toHaveBeenCalledTimes(code === "signedOut" ? 1 : 0);
  }
});
it("opens only the queue path with the allowed Origin", () => {
  const original = global.WebSocket;
  const socket = jest.fn();
  Object.assign(global, { WebSocket: socket });
  try {
    openQueueSocket();
    expect(socket).toHaveBeenCalledWith("ws://localhost:8787/queue/ws", [], {
      headers: { Origin: "http://localhost:5173" },
    });
  } finally {
    global.WebSocket = original;
  }
});
