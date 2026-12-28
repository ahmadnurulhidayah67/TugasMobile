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
 * - LOADING hanya dipancarkan untuk query baru (bukan untuk penyegaran data).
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

  // defer: `lastQuery` milik setiap langganan, bukan dibagi antar pemanggil.
  return defer(() => {
    let lastQuery: string | null = null;
    return combineLatest([committedQuery$, refresh$.pipe(startWith(undefined))]).pipe(
      switchMap(([query]) => {
        // "Mencari…" hanya untuk query baru. Penyegaran karena data berubah dilakukan
        // diam-diam, supaya teks status tidak berkedip & tidak ada render ekstra.
        const isNewQuery = query !== lastQuery;
        lastQuery = query;
        const result$ = search(query).pipe(
          map((results): SearchEvent => ({ status: "success", results })),
          catchError(() => of(FAILED)),
        );
        return isNewQuery ? result$.pipe(startWith(LOADING)) : result$;
      }),
    );
  });
}

/**
 * Pencarian lokal atas data store. Default tanpa latensi: data sudah di memori, dan
 * latensi buatan akan menunda pembaruan optimistis (mis. tombol Klaim baru berubah
 * sekian ms setelah ditekan). `latencyMs` > 0 hanya untuk meniru jaringan/backend
 * agar efek pembatalan switchMap bisa diamati.
 */
export function createLocalSearch(
  getItems: () => readonly SurplusItem[],
  latencyMs = 0,
): SearchFn {
  return (query) => {
    const result$ = defer(() => of(filterSurplus(getItems(), query)));
    return latencyMs > 0 ? result$.pipe(delay(latencyMs)) : result$;
  };
}
