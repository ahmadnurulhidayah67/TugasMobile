import { formatDistance, haversineKm, nearestAvailable } from "../../src/util/geo";

describe("haversineKm", () => {
  it("jarak titik yang sama adalah 0", () => {
    const p = { latitude: -7.95, longitude: 112.62 };
    expect(haversineKm(p, p)).toBe(0);
  });
  it("London-Paris ~343,56 km", () => {
    const d = haversineKm({ latitude: 51.5074, longitude: -0.1278 }, { latitude: 48.8566, longitude: 2.3522 });
    expect(d).toBeCloseTo(343.56, 1);
  });
  it("Jakarta-Surabaya ~662,57 km", () => {
    const d = haversineKm({ latitude: -6.2088, longitude: 106.8456 }, { latitude: -7.2575, longitude: 112.7521 });
    expect(d).toBeCloseTo(662.57, 1);
  });
  it("simetris: jarak A-B sama dengan B-A", () => {
    const a = { latitude: -7.9331, longitude: 112.6052 };
    const b = { latitude: -7.978, longitude: 112.634 };
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 10);
  });
  it("titik berlawanan di bumi ~20.015 km (tidak NaN)", () => {
    const d = haversineKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 180 });
    expect(d).toBeCloseTo(20015.1, 0);
  });
  it("melewati garis bujur 180 tetap benar", () => {
    const d = haversineKm({ latitude: 0, longitude: 179.5 }, { latitude: 0, longitude: -179.5 });
    expect(d).toBeCloseTo(111.19, 1);
  });
});

describe("formatDistance", () => {
  it("di bawah 1 km memakai meter", () => expect(formatDistance(0.4567)).toBe("457 m"));
  it("1 km ke atas memakai koma desimal", () => expect(formatDistance(2.34)).toBe("2,3 km"));
  it("nilai tak hingga/NaN memakai tanda strip", () => {
    expect(formatDistance(NaN)).toBe("—");
    expect(formatDistance(Infinity)).toBe("—");
  });
});

describe("nearestAvailable", () => {
  const from = { latitude: -7.95, longitude: 112.62 };
  const mk = (id: string, lat: number, status: string) => ({ id, latitude: lat, longitude: 112.62, status });
  it("memilih item tersedia terdekat", () => {
    const r = nearestAvailable(from, [mk("jauh", -8.1, "available"), mk("dekat", -7.96, "available")]);
    expect(r?.item.id).toBe("dekat");
  });
  it("mengabaikan item yang sudah diklaim", () => {
    const r = nearestAvailable(from, [mk("dekat", -7.951, "claimed"), mk("jauh", -8.0, "available")]);
    expect(r?.item.id).toBe("jauh");
  });
  it("null bila tidak ada yang tersedia", () => {
    expect(nearestAvailable(from, [mk("a", -7.95, "claimed")])).toBeNull();
    expect(nearestAvailable(from, [])).toBeNull();
  });
});
