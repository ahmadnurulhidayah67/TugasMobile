import { createSimulatedClient } from "../../src/services/realtime/simulatedClient";
import type { ConnectionState, RealtimeEvent } from "../../src/types/realtime";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function watch() {
  const client = createSimulatedClient();
  const states: ConnectionState[] = [];
  const events: RealtimeEvent[] = [];
  const subs = [client.connection$.subscribe((s) => states.push(s)), client.events$.subscribe((e) => events.push(e))];
  return { client, states, events, stop: () => subs.forEach((s) => s.unsubscribe()) };
}

describe("simulatedClient", () => {
  it("connect: connecting lalu online setelah 600 ms", () => {
    const { client, states } = watch();
    client.connect();
    expect(states.at(-1)).toBe("connecting");
    jest.advanceTimersByTime(600);
    expect(states.at(-1)).toBe("online");
    client.disconnect();
  });

  it("kurir bergerak setiap 2 detik saat online", () => {
    const { client, events } = watch();
    client.connect();
    jest.advanceTimersByTime(600 + 2000 * 3);
    expect(events.filter((e) => e.type === "courier_moved").length).toBeGreaterThanOrEqual(3);
    client.disconnect();
  });

  it("send() saat online dikonfirmasi server (surplus_claimed) setelah 400 ms", () => {
    const { client, events } = watch();
    client.connect();
    jest.advanceTimersByTime(600);
    expect(client.send({ type: "claim", id: "x" })).toBe(true);
    jest.advanceTimersByTime(400);
    expect(events).toContainEqual({ type: "surplus_claimed", id: "x" });
    client.disconnect();
  });

  it("send() saat offline mengembalikan false (pemanggil memakai outbox)", () => {
    const { client } = watch();
    client.connect();
    jest.advanceTimersByTime(600);
    client.setNetworkUp(false);
    expect(client.send({ type: "claim", id: "x" })).toBe(false);
    client.disconnect();
  });

  it("putus lalu sambung: reconnecting -> online setelah 1,5 detik", () => {
    const { client, states } = watch();
    client.connect();
    jest.advanceTimersByTime(600);
    client.setNetworkUp(false);
    expect(states.at(-1)).toBe("reconnecting");
    jest.advanceTimersByTime(5000);
    expect(states.at(-1)).toBe("reconnecting");
    client.setNetworkUp(true);
    jest.advanceTimersByTime(1500);
    expect(states.at(-1)).toBe("online");
    client.disconnect();
  });

  it("tidak ada event kurir saat koneksi terputus", () => {
    const { client, events } = watch();
    client.connect();
    jest.advanceTimersByTime(600);
    client.setNetworkUp(false);
    events.length = 0;
    jest.advanceTimersByTime(10000);
    expect(events).toEqual([]);
    client.disconnect();
  });

  it("ZERO LEAK: disconnect() menghapus semua timer dan menghentikan event", () => {
    const { client, events, states } = watch();
    client.connect();
    jest.advanceTimersByTime(600);
    client.send({ type: "claim", id: "x" }); // timer 400 ms tertunda
    client.disconnect();
    expect(jest.getTimerCount()).toBe(0);
    const count = events.length;
    jest.advanceTimersByTime(60000);
    expect(events.length).toBe(count);
    expect(states.at(-1)).toBe("offline");
  });

  it("disconnect() aman dipanggil berulang; connect() ganda diabaikan", () => {
    const { client } = watch();
    client.connect();
    client.connect();
    client.disconnect();
    expect(() => client.disconnect()).not.toThrow();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("bisa connect lagi setelah disconnect (React StrictMode menjalankan efek dua kali)", () => {
    const { client, states } = watch();
    client.connect();
    client.disconnect();
    client.connect();
    jest.advanceTimersByTime(600);
    expect(states.at(-1)).toBe("online");
    client.disconnect();
    expect(jest.getTimerCount()).toBe(0);
  });
});
