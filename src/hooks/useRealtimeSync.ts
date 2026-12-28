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

    // Check 1: setiap langganan punya handler error eksplisit; stream yang galat
    // dianggap koneksi putus (UI tampil offline) dan tidak menjatuhkan aplikasi.
    const onStreamError = () => setConnection("offline");

    subscription.add(
      client.events$.subscribe({
        next: (event) => applyEvent(event),
        error: onStreamError,
      }),
    );

    subscription.add(
      client.connection$.pipe(distinctUntilChanged()).subscribe({
        next: (state) => {
          setConnection(state);
          if (state === "online") {
            // Kirim ulang klaim yang dibuat saat offline (outbox flush).
            useFoodStore
              .getState()
              .pendingClaimIds.forEach((id) => client.send({ type: "claim", id }));
          }
        },
        error: onStreamError,
      }),
    );

    client.connect();

    // Zero Memory Leak: tutup koneksi/timer LALU lepas langganan RxJS. Urutan ini penting:
    // disconnect() memancarkan "offline" dan harus masih didengar store; kalau langganan
    // dilepas lebih dulu, store tertinggal berstatus "online" padahal sudah terputus.
    return () => {
      client.disconnect();
      subscription.unsubscribe();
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
