import {
  selectIsInitialLoading,
  selectIsWaitingCourier,
  selectLastSyncWhenNotOnline,
  selectPendingCount,
} from "../../src/store/selectors";
import { useFoodStore } from "../../src/store/useFoodStore";
import { makeItem, resetStore } from "../helpers";

beforeEach(() => resetStore([makeItem({ id: "a" }), makeItem({ id: "b" })]));

describe("useFoodStore (Zustand UDF)", () => {
  it("claim() mengubah state lewat action dan mengisi outbox", () => {
    useFoodStore.getState().claim("a");
    const s = useFoodStore.getState();
    expect(s.items.find((i) => i.id === "a")?.status).toBe("claimed");
    expect(s.pendingClaimIds).toEqual(["a"]);
  });
  it("applyEvent() menerapkan event server", () => {
    useFoodStore.getState().claim("a");
    useFoodStore.getState().applyEvent({ type: "surplus_claimed", id: "a" });
    expect(useFoodStore.getState().pendingClaimIds).toEqual([]);
  });
  it("setConnection() hanya mengubah field koneksi", () => {
    const itemsBefore = useFoodStore.getState().items;
    useFoodStore.getState().setConnection("online");
    expect(useFoodStore.getState().connection).toBe("online");
    expect(useFoodStore.getState().items).toBe(itemsBefore);
  });
  it("subscriber diberi tahu saat state berubah dan berhenti setelah unsubscribe", () => {
    const listener = jest.fn();
    const unsubscribe = useFoodStore.subscribe(listener);
    useFoodStore.getState().setConnection("online");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    useFoodStore.getState().setConnection("offline");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("selector presisi", () => {
  it("selectPendingCount menghitung outbox", () => {
    useFoodStore.getState().claim("a");
    expect(selectPendingCount(useFoodStore.getState())).toBe(1);
  });
  it("lastSyncAt disembunyikan saat online (banner tidak render tiap event)", () => {
    useFoodStore.setState({ lastSyncAt: 500, connection: "online" });
    expect(selectLastSyncWhenNotOnline(useFoodStore.getState())).toBeNull();
    useFoodStore.setState({ connection: "reconnecting" });
    expect(selectLastSyncWhenNotOnline(useFoodStore.getState())).toBe(500);
  });
  it("skeleton awal hanya saat belum pernah sinkron dan sedang menyambung", () => {
    useFoodStore.setState({ lastSyncAt: null, connection: "connecting" });
    expect(selectIsInitialLoading(useFoodStore.getState())).toBe(true);
    useFoodStore.setState({ lastSyncAt: 1 });
    expect(selectIsInitialLoading(useFoodStore.getState())).toBe(false);
    useFoodStore.setState({ lastSyncAt: null, connection: "offline" });
    expect(selectIsInitialLoading(useFoodStore.getState())).toBe(false);
  });
  it("menunggu kurir hanya saat belum ada posisi dan koneksi aktif/menyambung", () => {
    useFoodStore.setState({ courier: null, connection: "online" });
    expect(selectIsWaitingCourier(useFoodStore.getState())).toBe(true);
    useFoodStore.setState({ connection: "offline" });
    expect(selectIsWaitingCourier(useFoodStore.getState())).toBe(false);
  });
});
