// src/util/searchPipeline.ts
// Deliverable P11 #1: RxJS pipeline (debounceTime, distinctUntilChanged, switchMap).
import {
  Observable,
  catchError,
  combineLatest,
  debounceTime,
  defer,
  delay,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
} from "rxjs";
import type { SurplusItem } from "../types/realtime";
import { filterSurplus } from "./filterSurplus";

export type SearchEvent =
  | { status: "loading" }
  | { status: "success"; results: SurplusItem[] }
  | { status: "error"; message: string };

export type SearchFn = (query: string) => Observable<SurplusItem[]>;

const LOADING: SearchEvent = { status: "loading" };
const FAILED: SearchEvent = {
  status: "error",
  message: "Pencarian gagal. Coba lagi.",
};

/**
 * query$   : teks mentah dari TextInput (setiap ketikan)
 * refresh$ : dipicu saat data sumber berubah (mis. event real-time), supaya
 *            hasil pencarian tidak basi tanpa menunggu pengguna mengetik lagi
 * search   : fungsi pencarian (lokal di sini; bisa diganti panggilan backend)
 *
 * - debounceTime        : tunggu pengguna berhenti mengetik
 * - distinctUntilChanged: query yang sama tidak diproses ulang
 * - switchMap           : pencarian lama dibatalkan saat query baru datang
 *                         (mencegah hasil lama menimpa hasil baru / race condition)
 * - catchError di DALAM switchMap: galat satu pencarian tidak mematikan stream.
 */
export function createSearchPipeline(
  query$: Observable<string>,
  refresh$: Observable<void>,
  search: SearchFn,
  debounceMs = 300,
): Observable<SearchEvent> {
  const committedQuery$ = query$.pipe(
    map((q) => q.trim().toLowerCase()),
    debounceTime(debounceMs),
    startWith(""),
    distinctUntilChanged(),
  );

  return combineLatest([committedQuery$, refresh$.pipe(startWith(undefined))]).pipe(
    switchMap(([query]) =>
      search(query).pipe(
        map((results): SearchEvent => ({ status: "success", results })),
        startWith(LOADING),
        catchError(() => of(FAILED)),
      ),
    ),
  );
}

/**
 * Pencarian lokal atas data store. `latencyMs` meniru latensi jaringan agar
 * efek switchMap (pembatalan) terlihat; set 0 jika tidak diperlukan.
 */
export function createLocalSearch(
  getItems: () => readonly SurplusItem[],
  latencyMs = 150,
): SearchFn {
  return (query) =>
    defer(() => of(filterSurplus(getItems(), query))).pipe(delay(latencyMs));
}
