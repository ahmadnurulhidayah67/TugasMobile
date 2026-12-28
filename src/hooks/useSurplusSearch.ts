// src/hooks/useSurplusSearch.ts
import { useCallback, useEffect, useState } from "react";
import { Subject } from "rxjs";
import { useFoodStore } from "../store/useFoodStore";
import type { SurplusItem } from "../types/realtime";
import { createLocalSearch, createSearchPipeline } from "../util/searchPipeline";

interface SearchViewState {
  results: SurplusItem[];
  loading: boolean;
  error: string | null;
}

export function useSurplusSearch() {
  const [query$] = useState(() => new Subject<string>());
  const [refresh$] = useState(() => new Subject<void>());

  const [query, setQueryState] = useState("");
  const [state, setState] = useState<SearchViewState>(() => ({
    results: useFoodStore.getState().items,
    loading: false,
    error: null,
  }));

  useEffect(() => {
    const subscription = createSearchPipeline(
      query$,
      refresh$,
      createLocalSearch(() => useFoodStore.getState().items),
    ).subscribe({
      next: (event) => {
        setState((prev) => {
          if (event.status === "loading") return { ...prev, loading: true, error: null };
          if (event.status === "success")
            return { results: event.results, loading: false, error: null };
          return { ...prev, loading: false, error: event.message };
        });
      },
      // Check 1: galat tak terduga tidak boleh crash; tampilkan pesan.
      error: () =>
        setState((prev) => ({ ...prev, loading: false, error: "Pencarian gagal. Coba lagi." })),
    });

    // Data sumber berubah (event real-time) -> segarkan hasil. Langganan store langsung
    // (bukan selector) agar hook ini TIDAK ikut render ulang pada setiap perubahan items.
    const unsubscribeStore = useFoodStore.subscribe((next, prev) => {
      if (next.items !== prev.items) refresh$.next();
    });

    // Zero Memory Leak: lepas RxJS + langganan store. Subject sengaja tidak di-complete
    // agar tetap valid saat React StrictMode menjalankan ulang efek.
    return () => {
      unsubscribeStore();
      subscription.unsubscribe();
    };
  }, [query$, refresh$]);

  const setQuery = useCallback(
    (text: string) => {
      setQueryState(text);
      query$.next(text);
    },
    [query$],
  );

  return { query, setQuery, ...state };
}
