# Brief — Roguelike Deckbuilder Game Bounty (make.fun)

Ditulis oleh Milo (sesi utama autopilot) 13 Des 2026 berdasarkan ATURAN AUTOPILOT
user 30 Nov 2026: cek berkala make.fun, langsung ikut bounty coding/game gratis
tanpa konfirmasi, kecuali syarat khusus; bounty berbayar dilewati otomatis.
Bounty ini sudah diantrekan run 12 Des untuk diambil pagi ini.

## Bounty
- "Make the best roguelike deckbuilder game" — prize $100 dibagi 50 peringkat
  teratas (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6th–14th $2, 15th–50th $1).
- Slug: `best-roguelike-deckbuilder-game-20261212-1600` —
  URL: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600
- Buka: 12 Des 2026 23:00 WIB (16:00 UTC). Deadline: **13 Des 2026 23:00 WIB** (16:00 UTC).
- Entry fee: TIDAK ADA (quota API: entry_fee null, can_submit=true, entries_made=0).
- Juri AI membandingkan game berpasangan dari screenshot + outline source.
  Wajib TERLIHAT di screenshot: deck, hand (tangan kartu), energy counter,
  musuh dengan intent, dan peta ruangan yang mengakhiri run.

## Game yang dibangun — "Emberbound"
- Game roguelike deckbuilder browser satu halaman (HTML/CSS/JS atau canvas,
  tanpa aset eksternal, tanpa network request), UI bahasa Inggris, original
  (nama kartu/musuh/art sendiri, bukan tiruan game komersial).
- Run: peta ruangan bercabang (node battle / elite / rest / shop / treasure /
  boss di ujung) yang terlihat utuh; pemain memilih jalur node demi node
  sampai boss — peta yang mengakhiri run harus tampil di screenshot.
- Combat turn-based: hand 5 kartu dari deck (draw pile + discard pile +
  exhaust terlihat dengan hitungan), energy 3/turn dengan counter besar,
  musuh 1–3 dengan HP bar dan INTENT terbaca (attack X / block / buff /
  summon) di atas kepala mereka; block pemain, status (burn/vulnerable/
  strength) dengan ikon+angka.
- Kartu original ±18 jenis (attack/skill/power) dengan biaya, rarity, dan
  sinergi (mis. ember/burn, guard/block, draw); setelah menang pilih 1 dari
  3 kartu reward (deckbuilding terlihat), rest = heal atau upgrade kartu,
  shop = beli/hapus kartu dengan gold. HP, gold, floor, deck count di HUD.
- Layar mulai, layar menang (boss kalah, statistik run), layar kalah.
  Suara sederhana via WebAudio (tanpa file eksternal).
- Adegan screenshot (?shot=cover|map|reward|boss&seed=N): cover = combat
  dengan hand penuh, energy, intent musuh, piles; map = peta ruangan
  bercabang sampai boss; reward = pilih 1 dari 3 kartu + deck terlihat;
  boss = combat boss dengan intent besar. 4 screenshot ASLI 1280x800, ≤256 KiB.
- Source dipecah per tugas dengan nama jelas (random.js, cards.js, enemies.js,
  map.js, combat.js, render.js, input.js, shots.js, main.js).

## Pipeline submit (persis entri game yang sudah terbukti)
- Repo GitHub BARU `Mulyana01/deckbuilder-game-entry` (dibuat setelah jam buka).
  Commit PERTAMA = brief ini saja. Commit berikutnya = seluruh folder build
  `~/workspace/makefun/deckbuilder-build/` termasuk `.makefun/owner.json`
  {"wallet": "3Qe38Bwh7Pga4QrYPoytPbFtjENQecgRaeTiLsnymqF4"}.
- Kit resmi: `~/workspace/makefun/deckbuilder-kit/best-roguelike-deckbuilder-game-20261212-1600-kit/`
  — salin starter (LICENSE, main.ts, serve.ts, shots.json,
  vendor/makefun-game.ts PERSIS tak diubah), lalu tulis sendiri kode game
  (jangan salin starter apa adanya). `MAKEFUN_OUTPUT_DIR=out node main.ts`
  harus jalan bersih.
- README 3 badge live:
  - https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg
  - https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mulyana01/deckbuilder-game-entry/rank.svg
  - https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mulyana01/deckbuilder-game-entry/reward.svg
  About repo: homepage = URL bounty + topic `makefun`, sebelum submit.
- Bundle: `--mcp none --provider meta --effort default` + `--muse-usage
  <JSONL dari muse.db>` + `--prompt-file` prompt autopilot +
  `--prompt-origin scheduled` + `--redact` per nilai sensitif.
- Check lokal dulu; submit via kit CLI dengan `--keypair` DAN `--bundle`;
  catat submission id + skor checks; update Dashboard + log harian.

## Batas
- Tidak ada biaya apa pun. Kalau API menyatakan ada fee, BERHENTI dan lapor.
- Jangan sentuh wallet di luar alur submit resmi; jangan cetak isi keypair.
