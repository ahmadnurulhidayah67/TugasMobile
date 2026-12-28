import { Subject, of, throwError, type Observable } from "rxjs";
import {
  createLocalSearch,
  createSearchPipeline,
  type SearchEvent,
} from "../../src/util/searchPipeline";
import { makeItem } from "../helpers";
import type { SurplusItem } from "../../src/types/realtime";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const collect = (obs: Observable<SearchEvent>) => {
  const events: SearchEvent[] = [];
  const sub = obs.subscribe((e) => events.push(e));
  return { events, sub };
};
const statuses = (events: SearchEvent[]) => events.map((e) => e.status);

describe("createSearchPipeline", () => {
  it("langsung memuat daftar penuh saat pertama kali (query kosong)", () => {
    const search = jest.fn(() => of<SurplusItem[]>([]));
    const { events, sub } = collect(createSearchPipeline(new Subject<string>(), new Subject<void>(), search));
    expect(search).toHaveBeenCalledWith("");
    expect(statuses(events)).toEqual(["loading", "success"]);
    sub.unsubscribe();
  });

  it("debounce: ketikan beruntun hanya memicu SATU pencarian", () => {
    const query$ = new Subject<string>();
    const search = jest.fn(() => of<SurplusItem[]>([]));
    const { sub } = collect(createSearchPipeline(query$, new Subject<void>(), search, 300));
    search.mockClear();
    query$.next("n");
    query$.next("na");
    query$.next("nas");
    jest.advanceTimersByTime(299);
    expect(search).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith("nas");
    sub.unsubscribe();
  });

  it("distinctUntilChanged: query sama (beda huruf besar/spasi) tidak diproses ulang", () => {
    const query$ = new Subject<string>();
    const search = jest.fn(() => of<SurplusItem[]>([]));
    const { sub } = collect(createSearchPipeline(query$, new Subject<void>(), search, 300));
    query$.next("roti");
    jest.advanceTimersByTime(300);
    search.mockClear();
    query$.next("  ROTI ");
    jest.advanceTimersByTime(300);
    expect(search).not.toHaveBeenCalled();
    sub.unsubscribe();
  });

  it("switchMap: hasil pencarian lama tidak menimpa hasil query baru", () => {
    const query$ = new Subject<string>();
    const items = [makeItem({ id: "1", name: "Nasi" }), makeItem({ id: "2", name: "Roti" })];
    const search = createLocalSearch(() => items, 150); // latensi 150 ms
    const { events, sub } = collect(createSearchPipeline(query$, new Subject<void>(), search, 100));
    jest.advanceTimersByTime(150); // hasil awal tiba
    query$.next("nasi");
    jest.advanceTimersByTime(100); // debounce selesai -> pencarian "nasi" mulai (150 ms)
    query$.next("roti");
    jest.advanceTimersByTime(100); // "nasi" dibatalkan oleh switchMap, "roti" mulai
    jest.advanceTimersByTime(150);
    const successes = events.filter((e): e is Extract<SearchEvent, { status: "success" }> => e.status === "success");
    const last = successes[successes.length - 1]!;
    expect(last.results.map((i) => i.id)).toEqual(["2"]);
    expect(successes.some((s) => s.results.length === 1 && s.results[0]!.id === "1")).toBe(false);
    sub.unsubscribe();
  });

  it("penyegaran (refresh$) mencari ulang tanpa memancarkan 'loading'", () => {
    const refresh$ = new Subject<void>();
    const search = jest.fn(() => of<SurplusItem[]>([]));
    const { events, sub } = collect(createSearchPipeline(new Subject<string>(), refresh$, search));
    events.length = 0;
    refresh$.next();
    expect(search).toHaveBeenCalledTimes(2);
    expect(statuses(events)).toEqual(["success"]);
    sub.unsubscribe();
  });

  it("galat satu pencarian menjadi event error dan stream tetap hidup", () => {
    const query$ = new Subject<string>();
    const search = jest
      .fn<Observable<SurplusItem[]>, [string]>()
      .mockImplementation((q) => (q === "rusak" ? throwError(() => new Error("x")) : of([])));
    const { events, sub } = collect(createSearchPipeline(query$, new Subject<void>(), search, 100));
    query$.next("rusak");
    jest.advanceTimersByTime(100);
    expect(events[events.length - 1]).toMatchObject({ status: "error" });
    query$.next("ok");
    jest.advanceTimersByTime(100);
    expect(events[events.length - 1]).toMatchObject({ status: "success" });
    sub.unsubscribe();
  });

  it("unsubscribe membatalkan pencarian yang tertunda (tidak ada emisi setelahnya)", () => {
    const items = [makeItem()];
    const { events, sub } = collect(
      createSearchPipeline(new Subject<string>(), new Subject<void>(), createLocalSearch(() => items, 150)),
    );
    sub.unsubscribe();
    const count = events.length;
    jest.advanceTimersByTime(1000);
    expect(events.length).toBe(count);
    expect(jest.getTimerCount()).toBe(0); // tidak ada timer yang tertinggal
  });
});
