# SALTMARA — Bawa Pulang Moonseed

Game open world di browser. Kamu kurir di pulau Saltmara. Kabut menghapus ingatan warga. Bawa Moonseed, biji terakhir yang menyimpan ingatan, keliling pulau sampai mercusuar berbunyi lagi.

![Mercusuar Saltmara](screenshots/1-lighthouse-vista.jpg)

## Cerita

Kamu pulang ke Saltmara. Warga mulai lupa alamat rumahnya sendiri. Pip menjaga alamat warga di bukunya. Tomas, penjaga kuil, menyembunyikan penyesalan lama. Wisp yang mengejarmu ternyata gema pelaut yang takut dilupakan.

Antar Moonseed ke 7 tempat: kota pasar, teras sawah, kuil hujan, bukit kincir, observatorium bintang, mercusuar, lalu pulang untuk malam festival.

![Teras sawah Sari](screenshots/2-sari-terraces.jpg)

## Cara main

- **WASD / panah** — jalan
- **Shift / tombol Lari** — lari
- **Space** — lompat
- **Geser mouse** — kamera
- **E** — bicara, naik gerobak, naik perahu, antar Moonseed
- **F** — lentera
- **M** — peta pulau
- **N** — suara nyala/mati

Pemain baru dapat panduan 5 langkah. Tombol **?** membuka panduan lagi.

Panel quest selalu menunjukkan tujuan, arah panah, dan jarak. Ikuti saja.

![Peta pulau Saltmara](screenshots/3-island-map.jpg)

## Isi dunia

- 6 daerah: padang rumput, teras sawah, ladang abu, pantai, hutan pinus, karang laut
- 12 landmark bernama
- 3 cara keliling: jalan kaki, gerobak sapi, perahu layar
- Wisp musuh, kerang dan koin untuk dikumpulkan, lentera festival untuk dinyalakan
- Siang berubah jadi malam festival
- Progres tersimpan otomatis di browser

![Malam festival](screenshots/4-festival-night.jpg)

## Teknologi

- Three.js, model 3D dibuat dari kode
- HTML, CSS, JavaScript biasa, tanpa build
- Suara dari WebAudio, tanpa file musik
- Jalan offline, tanpa internet, tanpa file dari luar

## Jalankan offline

Buka `game/index.html` di browser desktop. Selesai, langsung main.

Atau jalankan server statis dari folder ini, lalu buka alamatnya di browser.

Main online: https://saltmara-game.vercel.app

## Struktur

- `game/index.html` — halaman dan HUD
- `game/game.js` — pulau, quest, kendaraan, wisp, peta, suara
- `game/scene.js` — model 3D dan animasi karakter
- `game/three.min.js` — Three.js lokal
- `screenshots/` — screenshot asli game
- `main.ts` — entrypoint make.fun
- `vendor/makefun-game.ts` — kit make.fun

Lisensi MIT, lihat `LICENSE`.
