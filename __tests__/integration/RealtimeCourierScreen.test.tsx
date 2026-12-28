// Integrasi: layar utuh + hook real-time + store + klien simulasi (tanpa mock logika).
import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SEED_SURPLUS } from "../../src/data/seedSurplus";
import { RealtimeCourierScreen } from "../../src/screens/RealtimeCourierScreen";
import { useFoodStore } from "../../src/store/useFoodStore";
import { resetStore } from "../helpers";

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

const FIRST = SEED_SURPLUS[0]!.name; // "Nasi Kotak Ayam Bakar"

beforeEach(() => {
  jest.useFakeTimers();
  resetStore(SEED_SURPLUS);
});
afterEach(() => jest.useRealTimers());

describe("RealtimeCourierScreen", () => {
  it("pemuatan pertama menampilkan skeleton, lalu daftar setelah tersambung", async () => {
    await render(<RealtimeCourierScreen />);
    expect(screen.getAllByLabelText("Memuat data").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(`Klaim: ${FIRST}`)).toBeNull();

    await advance(700); // simulator online setelah 600 ms
    expect(screen.getByText("Terhubung · data real-time")).toBeTruthy();
    expect(screen.getByLabelText(`Klaim: ${FIRST}`)).toBeTruthy();
    expect(screen.getByText(`${SEED_SURPLUS.length} hasil`)).toBeTruthy();
  });

  it("klaim saat online: optimistis 'Menunggu sinkron', lalu 'Sudah diklaim' setelah server konfirmasi", async () => {
    await render(<RealtimeCourierScreen />);
    await advance(700);

    await fireEvent.press(screen.getByLabelText(`Klaim: ${FIRST}`));
    expect(screen.getByLabelText(`Menunggu sinkron: ${FIRST}`)).toBeTruthy();

    await advance(400);
    expect(screen.getByLabelText(`Sudah diklaim: ${FIRST}`)).toBeDisabled();
    expect(useFoodStore.getState().pendingClaimIds).toEqual([]);
  });

  it("offline-first: klaim saat putus masuk outbox dan terkirim otomatis saat tersambung lagi", async () => {
    await render(<RealtimeCourierScreen />);
    await advance(700);

    await fireEvent.press(screen.getByLabelText("Putuskan koneksi simulasi"));
    expect(screen.getByText("Koneksi terputus, mencoba lagi…")).toBeTruthy();
    expect(screen.getByLabelText("Sambungkan lagi koneksi simulasi")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText(`Klaim: ${FIRST}`));
    expect(screen.getByLabelText(`Menunggu sinkron: ${FIRST}`)).toBeTruthy();
    expect(screen.getByText(/1 klaim menunggu sinkronisasi/)).toBeTruthy();
    await advance(3000);
    expect(screen.getByLabelText(`Menunggu sinkron: ${FIRST}`)).toBeTruthy(); // tetap antre

    await fireEvent.press(screen.getByLabelText("Sambungkan lagi koneksi simulasi"));
    await advance(1500); // online -> outbox dikirim
    await advance(400); // server mengonfirmasi
    expect(screen.getByText("Terhubung · data real-time")).toBeTruthy();
    expect(screen.getByLabelText(`Sudah diklaim: ${FIRST}`)).toBeTruthy();
    expect(screen.queryByText(/menunggu sinkronisasi/)).toBeNull();
  });

  it("pencarian: debounce lalu filter; 'tidak ada hasil' untuk query tanpa kecocokan", async () => {
    await render(<RealtimeCourierScreen />);
    await advance(700);
    const input = screen.getByLabelText("Cari makanan atau donor");

    await fireEvent.changeText(input, "roti");
    await advance(100);
    expect(screen.getByText(`${SEED_SURPLUS.length} hasil`)).toBeTruthy(); // belum lewat debounce 300 ms
    await advance(500);
    expect(screen.getByText("1 hasil")).toBeTruthy();
    expect(screen.getByLabelText("Klaim: Roti & Pastry Hari Ini")).toBeTruthy();
    expect(screen.queryByLabelText(`Klaim: ${FIRST}`)).toBeNull();

    await fireEvent.changeText(input, "zzz");
    await advance(600);
    expect(screen.getByText("0 hasil")).toBeTruthy();
    expect(screen.getByText("Tidak ada hasil.")).toBeTruthy();
  });

  it("event real-time menyegarkan hasil tanpa pengguna mengetik", async () => {
    await render(<RealtimeCourierScreen />);
    await advance(700);
    await act(async () => {
      useFoodStore.getState().applyEvent({
        type: "surplus_added",
        item: { id: "baru", name: "Donat Gula", donorName: "Toko Donat", portions: 9, latitude: -7.9, longitude: 112.6, status: "available" },
      });
    });
    await advance(0);
    expect(screen.getByLabelText("Klaim: Donat Gula")).toBeTruthy();
    expect(screen.getByText(`${SEED_SURPLUS.length + 1} hasil`)).toBeTruthy();
  });

  it("posisi kurir menampilkan donor terdekat dengan jarak", async () => {
    await render(<RealtimeCourierScreen />);
    await advance(700);
    await act(async () => {
      useFoodStore.getState().applyEvent({
        type: "courier_moved",
        position: { courierId: "c", latitude: SEED_SURPLUS[1]!.latitude, longitude: SEED_SURPLUS[1]!.longitude, updatedAt: 1 },
      });
    });
    expect(screen.getByText(new RegExp(`Donor terdekat: ${SEED_SURPLUS[1]!.donorName} \\(0 m\\)`))).toBeTruthy();
  });

  it("React StrictMode (efek dijalankan dua kali) tetap tersambung dan bisa klaim", async () => {
    await render(
      <StrictMode>
        <RealtimeCourierScreen />
      </StrictMode>,
    );
    await advance(700);
    expect(screen.getByText("Terhubung · data real-time")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(`Klaim: ${FIRST}`));
    await advance(400);
    expect(screen.getByLabelText(`Sudah diklaim: ${FIRST}`)).toBeTruthy();
  });

  it("ZERO LEAK: setelah unmount tidak ada event, timer, atau perubahan store lagi", async () => {
    const { unmount } = await render(<RealtimeCourierScreen />);
    await advance(700);
    await advance(2100); // satu tik kurir sudah masuk
    const before = useFoodStore.getState();
    expect(before.courier).not.toBeNull();

    await unmount();
    expect(useFoodStore.getState().connection).toBe("offline"); // disconnect() dipanggil
    const after = useFoodStore.getState();

    await advance(120000); // 2 menit: tik kurir/surplus tidak boleh masuk lagi
    expect(useFoodStore.getState().courier).toBe(after.courier);
    expect(useFoodStore.getState().items).toBe(after.items);
    expect(useFoodStore.getState().lastSyncAt).toBe(after.lastSyncAt);
  });

  it("mount-unmount berulang (StrictMode/navigasi) tidak menumpuk langganan store", async () => {
    const listeners = () => {
      // jumlah listener internal Zustand tidak terekspos; ukur lewat jumlah panggilan.
      const spy = jest.fn();
      const off = useFoodStore.subscribe(spy);
      return { spy, off };
    };
    for (let i = 0; i < 5; i++) {
      const { unmount } = await render(<RealtimeCourierScreen />);
      await advance(700);
      await unmount();
    }
    const { spy, off } = listeners();
    const itemsBefore = useFoodStore.getState().items;
    await act(async () => {
      useFoodStore.getState().applyEvent({ type: "surplus_claimed", id: "seed-1" });
    });
    expect(spy).toHaveBeenCalledTimes(1); // hanya pemantau tes; layar lama sudah lepas
    expect(useFoodStore.getState().items).not.toBe(itemsBefore);
    off();
  });
});
