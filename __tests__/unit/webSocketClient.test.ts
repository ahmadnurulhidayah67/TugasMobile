import { createWebSocketClient } from "../../src/services/realtime/webSocketClient";
import type { ConnectionState, RealtimeEvent } from "../../src/types/realtime";

// WebSocket palsang: kita yang mengendalikan kapan open/message/close terjadi.
class FakeSocket {
  static instances: FakeSocket[] = [];
  static OPEN = 1;
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((m: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: (() => void) | null = null;
  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close = jest.fn(() => {
    this.readyState = 3;
  });
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  message(data: unknown) {
    this.onmessage?.({ data });
  }
  drop() {
    this.readyState = 3;
    this.onclose?.();
  }
}

const last = () => FakeSocket.instances[FakeSocket.instances.length - 1]!;

beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.instances = [];
  (global as unknown as { WebSocket: unknown }).WebSocket = FakeSocket;
  jest.spyOn(Math, "random").mockReturnValue(0); // jitter 0 agar jeda deterministik
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function setup() {
  const client = createWebSocketClient("wss://contoh.test/ws");
  const states: ConnectionState[] = [];
  const events: RealtimeEvent[] = [];
  client.connection$.subscribe((s) => states.push(s));
  client.events$.subscribe((e) => events.push(e));
  return { client, states, events };
}

describe("webSocketClient", () => {
  it("connecting -> online saat socket terbuka", () => {
    const { client, states } = setup();
    client.connect();
    expect(last().url).toBe("wss://contoh.test/ws");
    expect(states.at(-1)).toBe("connecting");
    last().open();
    expect(states.at(-1)).toBe("online");
    client.disconnect();
  });

  it("pesan valid masuk sebagai event; pesan sampah dibuang tanpa crash", () => {
    const { client, events } = setup();
    client.connect();
    last().open();
    last().message('{"type":"surplus_claimed","id":"a"}');
    last().message("{{rusak");
    last().message('{"type":"aneh"}');
    expect(events).toEqual([{ type: "surplus_claimed", id: "a" }]);
    client.disconnect();
  });

  it("send() hanya saat OPEN; selain itu false", () => {
    const { client } = setup();
    client.connect();
    expect(client.send({ type: "claim", id: "a" })).toBe(false); // masih CONNECTING
    last().open();
    expect(client.send({ type: "claim", id: "a" })).toBe(true);
    expect(last().sent).toEqual(['{"type":"claim","id":"a"}']);
    client.disconnect();
  });

  it("terputus -> reconnecting, mencoba lagi dengan exponential backoff (1 s, 2 s, 4 s)", () => {
    const { client, states } = setup();
    client.connect();
    last().open();
    last().drop();
    expect(states.at(-1)).toBe("reconnecting");
    expect(FakeSocket.instances).toHaveLength(1);

    jest.advanceTimersByTime(999);
    expect(FakeSocket.instances).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(FakeSocket.instances).toHaveLength(2); // percobaan ke-1 setelah 1 s

    last().drop();
    jest.advanceTimersByTime(1999);
    expect(FakeSocket.instances).toHaveLength(2);
    jest.advanceTimersByTime(1);
    expect(FakeSocket.instances).toHaveLength(3); // setelah 2 s

    last().drop();
    jest.advanceTimersByTime(4000);
    expect(FakeSocket.instances).toHaveLength(4); // setelah 4 s
    client.disconnect();
  });

  it("jeda backoff dibatasi maksimum 15 detik", () => {
    const { client } = setup();
    client.connect();
    for (let i = 0; i < 8; i++) {
      last().drop();
      jest.advanceTimersByTime(15000);
    }
    const before = FakeSocket.instances.length;
    last().drop();
    jest.advanceTimersByTime(15000);
    expect(FakeSocket.instances.length).toBe(before + 1);
    client.disconnect();
  });

  it("berhasil tersambung kembali mereset hitungan backoff", () => {
    const { client } = setup();
    client.connect();
    last().drop();
    jest.advanceTimersByTime(1000);
    last().drop();
    jest.advanceTimersByTime(2000);
    last().open(); // sukses -> attempt = 0
    last().drop();
    const n = FakeSocket.instances.length;
    jest.advanceTimersByTime(1000); // kembali ke 1 s
    expect(FakeSocket.instances.length).toBe(n + 1);
    client.disconnect();
  });

  it("konstruktor WebSocket yang melempar galat dijadwalkan ulang, bukan crash", () => {
    (global as unknown as { WebSocket: unknown }).WebSocket = function () {
      throw new Error("URL buruk");
    };
    const { client, states } = setup();
    expect(() => client.connect()).not.toThrow();
    expect(states.at(-1)).toBe("reconnecting");
    client.disconnect();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("ZERO LEAK: disconnect() menutup socket, melepas handler, dan membatalkan retry", () => {
    const { client, states } = setup();
    client.connect();
    const ws = last();
    ws.open();
    client.disconnect();
    expect(ws.close).toHaveBeenCalledTimes(1);
    expect(ws.onmessage).toBeNull();
    expect(ws.onclose).toBeNull();
    expect(states.at(-1)).toBe("offline");

    // retry yang sedang menunggu juga dibatalkan
    client.connect();
    last().drop();
    expect(jest.getTimerCount()).toBe(1);
    client.disconnect();
    expect(jest.getTimerCount()).toBe(0);
    const instances = FakeSocket.instances.length;
    jest.advanceTimersByTime(60000);
    expect(FakeSocket.instances.length).toBe(instances); // tidak ada koneksi baru
  });

  it("socket yang terlambat menutup setelah disconnect tidak memicu retry", () => {
    const { client } = setup();
    client.connect();
    const ws = last();
    client.disconnect();
    ws.onclose?.(); // sudah null -> aman
    expect(jest.getTimerCount()).toBe(0);
  });
});
