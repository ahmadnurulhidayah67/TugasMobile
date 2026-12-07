// src/hooks/useRealtimeSync.ts
// Menghubungkan klien real-time ke store, dan mengosongkan outbox saat kembali online.
import { useCallback, useEffect, useState } from "react";
import { Subscription, distinctUntilChanged } from "rxjs";
import { createRealtimeRuntime } from "../services/realtime";
import { useFoodStore } from "../store/useFoodStore";

export function useRealtimeSync() {
  // Dibuat sekali per layar (lazy initializer).
  const [runtime] = useState(createRealtimeRuntime);

  useEffect(() => {
    const { client } = runtime;
    const { applyEvent, setConnection } = useFoodStore.getState();
    const subscription = new Subscription();

    subscription.add(client.events$.subscribe((event) => applyEvent(event)));

    subscription.add(
      client.connection$.pipe(distinctUntilChanged()).subscribe((state) => {
        setConnection(state);
        if (state === "online") {
          // Kirim ulang klaim yang dibuat saat offline (outbox flush).
          useFoodStore
            .getState()
            .pendingClaimIds.forEach((id) => client.send({ type: "claim", id }));
        }
      }),
    );

    client.connect();

    // Zero Memory Leak: lepas langganan RxJS + tutup koneksi/timer saat unmount.
    return () => {
      subscription.unsubscribe();
      client.disconnect();
    };
  }, [runtime]);

  const claim = useCallback(
    (id: string) => {
      useFoodStore.getState().claim(id);
      const state = useFoodStore.getState();
      if (state.connection === "online" && state.pendingClaimIds.includes(id)) {
        runtime.client.send({ type: "claim", id });
      }
    },
    [runtime],
  );

  return { claim, mode: runtime.mode, simulator: runtime.simulator };
}
