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
  const items = useFoodStore((s) => s.items);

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
    ).subscribe((event) => {
      setState((prev) => {
        if (event.status === "loading") return { ...prev, loading: true, error: null };
        if (event.status === "success")
          return { results: event.results, loading: false, error: null };
        return { ...prev, loading: false, error: event.message };
      });
    });
    return () => subscription.unsubscribe(); // cleanup
  }, [query$, refresh$]);

  // Data sumber berubah (event real-time) -> segarkan hasil tanpa menunggu ketikan.
  useEffect(() => {
    refresh$.next();
  }, [items, refresh$]);

  const setQuery = useCallback(
    (text: string) => {
      setQueryState(text);
      query$.next(text);
    },
    [query$],
  );

  return { query, setQuery, ...state };
}
