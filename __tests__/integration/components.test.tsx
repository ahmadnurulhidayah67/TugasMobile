import { fireEvent, render, screen } from "@testing-library/react-native";
import { ConnectionBanner } from "../../src/components/ConnectionBanner";
import { SearchBox } from "../../src/components/SearchBox";
import { SurplusRow } from "../../src/components/SurplusRow";
import { CourierCardSkeleton, SurplusListSkeleton } from "../../src/components/Skeleton";
import { makeItem } from "../helpers";

describe("ConnectionBanner", () => {
  it("online: judul real-time, tanpa detail", async () => {
    await render(<ConnectionBanner connection="online" lastSyncAt={null} pendingCount={0} />);
    expect(screen.getByText("Terhubung · data real-time")).toBeTruthy();
    expect(screen.queryByText(/Menampilkan data tersimpan/)).toBeNull();
  });
  it("reconnecting: menjelaskan data tersimpan dipakai", async () => {
    await render(<ConnectionBanner connection="reconnecting" lastSyncAt={null} pendingCount={0} />);
    expect(screen.getByText("Koneksi terputus, mencoba lagi…")).toBeTruthy();
    expect(screen.getByText(/Menampilkan data tersimpan\. Belum ada sinkronisasi/)).toBeTruthy();
  });
  it("offline dengan lastSyncAt menampilkan jam sinkron terakhir", async () => {
    await render(<ConnectionBanner connection="offline" lastSyncAt={Date.UTC(2026, 0, 1, 3, 4)} pendingCount={0} />);
    expect(screen.getByText("Offline")).toBeTruthy();
    expect(screen.getByText(/Data terakhir: /)).toBeTruthy();
  });
  it("menampilkan jumlah klaim yang menunggu sinkronisasi", async () => {
    await render(<ConnectionBanner connection="reconnecting" lastSyncAt={null} pendingCount={2} />);
    expect(screen.getByText(/2 klaim menunggu sinkronisasi/)).toBeTruthy();
  });
  it("aksesibel: role alert + live region", async () => {
    await render(<ConnectionBanner connection="online" lastSyncAt={null} pendingCount={0} />);
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});

describe("SurplusRow", () => {
  it("tersedia: tombol 'Klaim' aktif dan memanggil onClaim(id)", async () => {
    const onClaim = jest.fn();
    await render(<SurplusRow item={makeItem({ id: "x", name: "Roti" })} onClaim={onClaim} />);
    await fireEvent.press(screen.getByLabelText("Klaim: Roti"));
    expect(onClaim).toHaveBeenCalledWith("x");
  });
  it("sudah diklaim: tombol nonaktif, onClaim tidak dipanggil", async () => {
    const onClaim = jest.fn();
    await render(<SurplusRow item={makeItem({ status: "claimed", name: "Roti" })} onClaim={onClaim} />);
    const button = screen.getByLabelText("Sudah diklaim: Roti");
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onClaim).not.toHaveBeenCalled();
  });
  it("menunggu sinkron: label khusus", async () => {
    await render(<SurplusRow item={makeItem({ status: "claimed", pendingSync: true, name: "Roti" })} onClaim={jest.fn()} />);
    expect(screen.getByText("Menunggu sinkron")).toBeTruthy();
  });
  it("menampilkan donor dan jumlah porsi", async () => {
    await render(<SurplusRow item={makeItem({ donorName: "Toko A", portions: 7 })} onClaim={jest.fn()} />);
    expect(screen.getByText("Toko A · 7 porsi")).toBeTruthy();
  });
});

describe("SearchBox", () => {
  it("mengirim teks ke onChangeQuery dan menampilkan status", async () => {
    const onChange = jest.fn();
    await render(<SearchBox query="" onChangeQuery={onChange} statusText="3 hasil" />);
    await fireEvent.changeText(screen.getByLabelText("Cari makanan atau donor"), "roti");
    expect(onChange).toHaveBeenCalledWith("roti");
    expect(screen.getByText("3 hasil")).toBeTruthy();
  });
});

describe("Skeleton (Audit Check 2)", () => {
  it("daftar skeleton ditandai 'Memuat data' untuk pembaca layar", async () => {
    await render(<SurplusListSkeleton count={3} />);
    expect(screen.getByLabelText("Memuat data")).toBeTruthy();
  });
  it("kartu kurir skeleton dirender", async () => {
    await render(<CourierCardSkeleton />);
    expect(screen.getByLabelText("Memuat data")).toBeTruthy();
  });
});
