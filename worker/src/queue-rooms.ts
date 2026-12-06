import {
  internalPost,
  quickInitSchema,
  quickReserveResultSchema,
  quickReserveSchema,
  quickResolveResultSchema,
  quickResolveSchema,
  okSchema,
  type QuickSeat,
} from "./queue-protocol";

export interface QueueRoomEnv {
  MATCH_COORDINATOR: DurableObjectNamespace;
  MATCH_ROOM: DurableObjectNamespace;
}

export class QueueRooms {
  constructor(private readonly env: QueueRoomEnv) {}
  private coordinator() {
    return this.env.MATCH_COORDINATOR.get(
      this.env.MATCH_COORDINATOR.idFromName("global"),
    );
  }
  private room(roomCode: string) {
    return this.env.MATCH_ROOM.get(this.env.MATCH_ROOM.idFromName(roomCode));
  }
  async reserve(roomCode: string, pairId: string) {
    const body = quickReserveSchema.parse({ roomCode, quickPairId: pairId });
    const result = await this.coordinator().fetch(
      internalPost("/internal/coordinator/reserve", body),
    );
    if (!result.ok) throw new Error("reserve failed");
    return quickReserveResultSchema.parse(await result.json());
  }
  async release(roomCode: string, pairId: string) {
    const body = quickReserveSchema.parse({ roomCode, quickPairId: pairId });
    const result = await this.coordinator().fetch(
      internalPost("/internal/coordinator/release", body),
    );
    if (!result.ok) throw new Error("release failed");
    okSchema.parse(await result.json());
  }
  async init(
    roomCode: string,
    pairId: string,
    seats: { A: QuickSeat; B: QuickSeat },
  ) {
    const body = quickInitSchema.parse({ roomCode, quick: { pairId, seats } });
    const result = await this.room(roomCode).fetch(
      internalPost("/internal/rooms/init", body),
    );
    if (result.status === 409) return "collision";
    if (!result.ok) return "failed";
    okSchema.parse(await result.json());
    return "ready";
  }
  async resolve(roomCode: string, pairId: string) {
    const result = await this.room(roomCode).fetch(
      internalPost(
        "/internal/rooms/quick-resolve",
        quickResolveSchema.parse({ pairId }),
      ),
    );
    if (!result.ok) throw new Error("resolve failed");
    return quickResolveResultSchema.parse(await result.json());
  }
}
