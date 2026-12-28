import { act, renderHook } from "@testing-library/react-native";
import { useSurplusSearch } from "../../src/hooks/useSurplusSearch";
import { useFoodStore } from "../../src/store/useFoodStore";
import { makeItem, resetStore } from "../helpers";

beforeEach(() => {
  jest.useFakeTimers();
  resetStore([makeItem({ id: "a", name: "Nasi" }), makeItem({ id: "b", name: "Roti" })]);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("useSurplusSearch", () => {
  it("hasil awal = seluruh item; query difilter setelah debounce", async () => {
    const { result } = await renderHook(() => useSurplusSearch());
    expect(result.current.results.map((i) => i.id)).toEqual(["a", "b"]);

    await act(async () => result.current.setQuery("roti"));
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(result.current.results).toHaveLength(2);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current.results.map((i) => i.id)).toEqual(["b"]);
    expect(result.current.loading).toBe(false);
  });

  it("penyegaran dari store tidak menampilkan 'loading' (tanpa kedip)", async () => {
    const { result } = await renderHook(() => useSurplusSearch());
    const seen: boolean[] = [];
    // rekam apakah loading pernah true selama pembaruan store
    const states = jest.fn(() => seen.push(result.current.loading));
    await act(async () => {
      useFoodStore.getState().applyEvent({ type: "surplus_claimed", id: "a" });
      states();
    });
    expect(result.current.loading).toBe(false);
    expect(seen.every((v) => v === false)).toBe(true);
    expect(result.current.results.find((i) => i.id === "a")?.status).toBe("claimed");
  });

  it("hook tidak ikut render ulang saat state store lain berubah (selector presisi)", async () => {
    let renders = 0;
    await renderHook(() => {
      renders += 1;
      return useSurplusSearch();
    });
    const base = renders;
    await act(async () => {
      useFoodStore.getState().setConnection("online");
      useFoodStore.getState().applyEvent({
        type: "courier_moved",
        position: { courierId: "c", latitude: 1, longitude: 2, updatedAt: 1 },
      });
    });
    expect(renders).toBe(base);
  });

  it("ZERO LEAK: semua langganan store dilepas saat unmount", async () => {
    const realSubscribe = useFoodStore.subscribe;
    const unsubscribers: jest.Mock[] = [];
    jest.spyOn(useFoodStore, "subscribe").mockImplementation((listener) => {
      const off = jest.fn(realSubscribe(listener));
      unsubscribers.push(off);
      return off;
    });

    const { unmount } = await renderHook(() => useSurplusSearch());
    expect(unsubscribers.length).toBeGreaterThan(0);
    expect(unsubscribers.every((off) => off.mock.calls.length === 0)).toBe(true);

    await unmount();
    expect(unsubscribers.every((off) => off.mock.calls.length === 1)).toBe(true);
  });

  it("setelah unmount, perubahan store tidak memicu pencarian lagi", async () => {
    const { result, unmount } = await renderHook(() => useSurplusSearch());
    const last = result.current;
    await unmount();
    await act(async () => {
      useFoodStore.getState().applyEvent({ type: "surplus_claimed", id: "a" });
      jest.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(last); // tidak ada setState lagi
  });
});
