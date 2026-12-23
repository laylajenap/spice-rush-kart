# spice-rush-kart
[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/laylajenap/spice-rush-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/laylajenap/spice-rush-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Balap kart pasar pagi Indonesia: 3 lap di **Pasar Pagi Circuit**, 8 kart,
item yang bisa diambil, dan jalan pintas sempit **Gang Rempah** yang
memotong tikungan selatan. Top-down 2D canvas, JavaScript polos tanpa
library, semua art digambar kode, suara dibuat oscillator WebAudio, font
sistem saja. Tanpa network request — semua file lokal di `game/`.

## Cara main

- **Gas / rem**: Panah Atas / Bawah atau W / S
- **Belok**: Panah Kiri / Kanan atau A / D
- **Drift** (tahan sambil belok, isi mini-boost): Shift atau Spasi
- **Pakai item**: E atau Enter
- **Jeda**: P atau Esc
- **Mulai / main lagi**: Spasi atau klik

## Item (dari peti "?" melayang di jalan)

| Item | Efek |
| --- | --- |
| Sambal Boost | Burst kecepatan 1,25 detik |
| Perisai Kerupuk | Menahan 1 hit selama 8 detik |
| Bom Durian | Jatuhkan hazard; kart yang menabrak spin sekali |
| Cabai Rudal | Rudal homing ke kart di depanmu |

Item yang kamu dapat tergantung posisimu: yang di belakang lebih sering
dapat Rudal dan Durian untuk comeback.

## Aturan balapan

- 3 lap, posisi 1–8 live di HUD, waktu balapan dan waktu terbaik tersimpan
  di browser.
- Keluar jalan = melambat (lantai pasar). Gang Rempah lebih pendek tapi
  sempit — salah belok di sana malah kehilangan waktu.
- Drift yang cukup lama lalu dilepas memberi mini-boost.
- Menabrak Bom Durian atau kena Rudal = spin sekali (kecuali ada Perisai).

## Cara jalanin lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Pose deterministik untuk screenshot: `?shot=start|play|item|finish&seed=1`.

## Hand-in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` menyalin `game/` dan `screenshots/` ke output dan menulis
`dossier.json` dengan `vendor/makefun-game.ts`.

## Lisensi

MIT — lihat `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=a2wmzbdd&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
