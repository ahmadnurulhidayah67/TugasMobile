# ZeroWaste Food: paket Pertemuan 13 dan 14

Isi paket ini menimpa/menambah berkas di proyek Anda (struktur folder sama dengan proyek).

## 1. Salin berkas

Salin isi folder ini ke akar proyek `mobileProyek`. Pilih **Replace** jika ditanya.

| Lokasi | Keterangan |
| --- | --- |
| `src/**` | 14 berkas hasil refactor P13 (7 komponen, 2 hook, 1 layar, 2 store, 2 util). Berkas lain tidak berubah |
| `__tests__/**` | 15 berkas uji (unit, integrasi, anggaran render) |
| `jest.config.js`, `jest.setup.ts` | Konfigurasi Jest + mock modul native |
| `eas.json` | Profil build `preview` (APK) |
| `package.json.tambahan` | Skrip yang perlu ditambahkan ke `package.json` |

## 2. Pasang dependensi uji

```bash
npm install --save-dev jest@^30 @types/jest@^30 @types/node jest-expo@~58.0.17 @react-native/jest-preset@^0.88.2 @testing-library/react-native test-renderer
```

Lalu:

1. Salin blok `"scripts"` dari `package.json.tambahan` ke `package.json`.
2. Di `tsconfig.json`, tambahkan di dalam `compilerOptions`: `"types": ["jest", "node"]`.

## 3. Jalankan

```bash
npm test               # 116 tes, 14 suite
npm run test:coverage  # laporan cakupan
npm run test:perf      # hanya anggaran render (mencetak baris [PROFIL])
npm run typecheck
```

## 4. Build APK (Expo EAS)

```bash
npm install -g eas-cli
eas login
eas init                # ikuti instruksi yang tampil (app.config.js dinamis: tambahkan extra.eas.projectId secara manual)
eas env:create --name GOOGLE_MAPS_API_KEY --environment preview --visibility secret
eas build --platform android --profile preview
```

Hasilnya tautan unduhan `.apk` untuk dipasang di HP Android.

**Penting:** di APK mandiri, Google Maps Android **butuh API key sendiri**. Expo Go memakai key miliknya, jadi peta tampil di Expo Go tetapi bisa kosong di APK bila `GOOGLE_MAPS_API_KEY` tidak diisi. Jangan menaruh key di kode atau di Git.

## 5. Ringkasan perubahan P13

| Temuan audit | Perbaikan |
| --- | --- |
| Layar render ulang tiap event kurir; banner ikut render 10x per 10 event | Layar dipecah: `ConnectionStatus`, `CourierPanel`, `SimulationToggle`, `SearchBox`, `SurplusRow`. Selector presisi di `store/selectors.ts` |
| Marker peta dibuat ulang tiap kurir bergerak | `ItemMarkers` dan `CourierMarker` terpisah + `tracksViewChanges={false}` |
| Daftar `items` bisa membesar tanpa batas | `trimItems` + `MAX_ITEMS = 200` (klaim yang menunggu sinkron tidak pernah dibuang) |
| Cleanup `useRealtimeSync` membuat store tertinggal "online" | `disconnect()` dipanggil sebelum `unsubscribe()` |
| Tombol Klaim baru berubah 150 ms setelah ditekan | Pencarian lokal tanpa latensi buatan |
| Teks "Mencari…" berkedip tiap event real-time | `loading` hanya untuk query baru |
| Hook pencarian render ulang tiap perubahan `items` | Memakai `store.subscribe`, bukan selector |
| Banner koneksi tidak dibaca pembaca layar sebagai satu kesatuan | `accessible` pada banner |
| Langganan RxJS tanpa handler `error` | Handler eksplisit di `useRealtimeSync` dan `useSurplusSearch` |

## 6. Yang belum dibuktikan

- Pengukuran 16 ms **di HP** (butuh React DevTools Profiler / Perf Monitor di perangkat). Angka di `test:perf` berasal dari lingkungan uji Node, hanya untuk perbandingan sebelum/sesudah.
- Build EAS belum dijalankan (butuh akun Expo Anda).
- Peta, GPS, dan WebSocket asli tidak diuji otomatis (modul native di-mock).
