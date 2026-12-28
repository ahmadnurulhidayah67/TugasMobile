// Profil render: berapa kali UI digambar ulang saat event real-time masuk.
// Dipakai sebagai bukti sebelum/sesudah refactor (Pertemuan 13).
import { act, render } from "@testing-library/react-native";
import { Profiler, type ProfilerOnRenderCallback } from "react";
import { RealtimeCourierScreen } from "../../src/screens/RealtimeCourierScreen";
import { useFoodStore } from "../../src/store/useFoodStore";

const rowRenders = { count: 0 };
const renders = { banner: 0, map: 0 };

// Hitung render banner koneksi dan peta (komponen memo: hanya berhitung bila props berubah).
jest.mock("../../src/components/ConnectionBanner", () => {
  const actual = jest.requireActual("../../src/components/ConnectionBanner");
  const React = require("react");
  const Counting = (props: object) => {
    renders.banner += 1;
    return React.createElement(actual.ConnectionBanner, props);
  };
  return { ConnectionBanner: React.memo(Counting) };
});
jest.mock("../../src/components/CourierMap", () => {
  const actual = jest.requireActual("../../src/components/CourierMap");
  const React = require("react");
  const Counting = (props: object) => {
    renders.map += 1;
    return React.createElement(actual.CourierMap, props);
  };
  return { CourierMap: React.memo(Counting) };
});

// Hitung render tombol pada baris daftar (label berformat "Klaim: <nama>").
jest.mock("../../src/components/PressableScale", () => {
  const actual = jest.requireActual("../../src/components/PressableScale");
  const React = require("react");
  const Counting = (props: { accessibilityLabel?: string }) => {
    if (props.accessibilityLabel?.includes(": ")) rowRenders.count += 1;
    return React.createElement(actual.PressableScale, props);
  };
  return { PressableScale: Counting };
});

const courierAt = (n: number) => ({
  type: "courier_moved" as const,
  position: { courierId: "c1", latitude: -7.94 + n * 0.001, longitude: 112.61, updatedAt: n },
});

describe("anggaran render", () => {
  it("anggaran: 10 pergerakan kurir tidak merender ulang baris/banner", async () => {
    jest.useFakeTimers();
    let commits = 0;
    let actualMs = 0;
    const onRender: ProfilerOnRenderCallback = (_id, _phase, actual) => {
      commits += 1;
      actualMs += actual;
    };
    await render(
      <Profiler id="screen" onRender={onRender}>
        <RealtimeCourierScreen />
      </Profiler>,
    );
    // Pemanasan: satu event agar skeleton hilang dan baris daftar sudah tampil.
    await act(async () => {
      jest.advanceTimersByTime(700); // simulator menjadi "online" (600 ms)
      useFoodStore.getState().applyEvent(courierAt(0));
    });
    // Ukur hanya pembaruan berikutnya.
    commits = 0;
    actualMs = 0;
    rowRenders.count = 0;
    renders.banner = 0;
    renders.map = 0;

    for (let n = 1; n <= 10; n++) {
      await act(async () => {
        jest.advanceTimersByTime(40); // jam maju sedikit (total < 2000 ms: tik kurir simulator belum jalan)
        useFoodStore.getState().applyEvent(courierAt(n));
      });
    }
    console.log(
      `[PROFIL] 10 event courier_moved -> commit=${commits}, render baris=${rowRenders.count}, banner=${renders.banner}, peta=${renders.map}, ` +
        `durasi render total=${actualMs.toFixed(2)} ms`,
    );
    // Batas (regresi akan menggagalkan tes):
    expect(rowRenders.count).toBe(0); // daftar tidak tersentuh oleh event kurir
    expect(renders.banner).toBe(0); // banner "online" tidak peduli lastSyncAt
    expect(renders.map).toBeLessThanOrEqual(10); // peta hanya saat posisi berubah
    expect(commits).toBeLessThanOrEqual(10); // paling banyak satu commit per event
    jest.useRealTimers();
  });
});
