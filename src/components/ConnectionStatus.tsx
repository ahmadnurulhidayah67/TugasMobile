// src/components/ConnectionStatus.tsx
// Kontainer: berlangganan state koneksi sendiri, sehingga layar induk tidak ikut render.
import { memo } from "react";
import { useFoodStore } from "../store/useFoodStore";
import {
  selectConnection,
  selectLastSyncWhenNotOnline,
  selectPendingCount,
} from "../store/selectors";
import { ConnectionBanner } from "./ConnectionBanner";

function ConnectionStatusBase() {
  const connection = useFoodStore(selectConnection);
  const lastSyncAt = useFoodStore(selectLastSyncWhenNotOnline);
  const pendingCount = useFoodStore(selectPendingCount);
  return (
    <ConnectionBanner connection={connection} lastSyncAt={lastSyncAt} pendingCount={pendingCount} />
  );
}

export const ConnectionStatus = memo(ConnectionStatusBase);
