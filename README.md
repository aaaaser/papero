# PDF Studio

Fondasi aplikasi desktop **PDF Editor** profesional berbasis **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Zustand**, **PDF.js**, dan **Tauri 2 (Rust)**.

Semua dokumen diproses **100% secara lokal** di perangkat pengguna — tanpa akun, tanpa server cloud, tanpa Electron, dan tanpa API key.

---

## Status Fondasi Saat Ini

| Modul | Engine | Status |
| --- | --- | --- |
| PDF Renderer | PDF.js lokal (`pdf.worker.min.mjs`) | Tersedia (kanvas HiDPI, thumbnail lazy, zoom, fit-width/page, rotasi tampilan) |
| PDF Parser (Baca) | PDF.js lokal | Tersedia (metadata dokumen, dimensi halaman pt/mm, bookmark/outline) |
| Text Editor | Rust PDF Engine | Belum tersedia (kontrak arsitektur siap di `src/core/text-editor/`) |
| Image Editor | Rust PDF Engine | Belum tersedia (kontrak arsitektur siap di `src/core/image-editor/`) |
| Page Manager (Tulis) | Rust PDF Engine | Belum tersedia (rotasi pratinjau tersedia; mutasi permanen di `src/core/page-manager/`) |
| Annotation Engine | PDF.js + Rust Writer | Belum tersedia (kontrak arsitektur siap di `src/core/annotation-engine/`) |
| Export Engine | Rust PDF Engine | Belum tersedia (kontrak arsitektur siap di `src/core/export-engine/`) |
| OCR Lokal | Native / Offline | Belum tersedia |

---

## Struktur Folder

```text
pdf-studio/
├── src/
│   ├── components/
│   │   ├── common/          # BrandMark, ShortcutModal
│   │   ├── layout/          # TopNavigation, EditingToolbar, DocumentSidebar, PropertiesPanel, StatusBar
│   │   ├── sidebar/         # PageThumbnails, OutlineTree, ToolStatusNotice
│   │   └── workspace/       # PdfWorkspace, PdfPageCanvas, EmptyWorkspace
│   ├── config/
│   │   └── tools.ts         # Daftar tool toolbar dan status modul yang jujur
│   ├── core/
│   │   ├── pdf-renderer/    # Konfigurasi worker PDF.js lokal & canvas render service
│   │   ├── pdf-parser/      # Parser metadata, dimensi halaman, dan outline PDF
│   │   ├── text-editor/     # Kontrak modul Text Editor
│   │   ├── image-editor/    # Kontrak modul Image Editor
│   │   ├── page-manager/    # Helper navigasi/rotasi & kontrak mutasi halaman
│   │   ├── annotation-engine/
│   │   └── export-engine/
│   ├── native/
│   │   └── tauriBridge.ts   # Jembatan IPC bertipe ke perintah Rust Tauri 2
│   ├── store/
│   │   └── useStudioStore.ts # State management global dengan Zustand
│   ├── types/
│   │   └── pdf.ts           # Definisi tipe TypeScript
│   ├── utils/
│   │   └── format.ts        # Utilitas ukuran file, tanggal PDF, dan kertas
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── src-tauri/
│   ├── capabilities/
│   │   └── default.json     # Hak akses minimum jendela utama Tauri 2
│   ├── src/
│   │   ├── commands/        # IPC command Rust (get_app_info, inspect_pdf_header, stub edit)
│   │   ├── pdf_engine/      # Batas modul engine PDF berbasis Rust
│   │   ├── lib.rs
│   │   └── main.rs
│   ├── build.rs
│   ├── Cargo.toml           # Konfigurasi Tauri 2 + optimasi ukuran release
│   └── tauri.conf.json      # Konfigurasi window & bundling Windows (NSIS/MSI)
└── README.md
```

---

## Persiapan & Menjalankan di Windows 10 (VS Code)

### 1. Prasyarat
Pastikan perangkat Windows 10 Anda sudah terpasang:
1. **Node.js LTS** (v20 atau lebih baru) — https://nodejs.org
2. **Rust & Cargo** melalui `rustup-init.exe` — https://rustup.rs
3. **Visual Studio C++ Build Tools** (pilih beban kerja *Desktop development with C++*)
4. **WebView2 Runtime** (biasanya sudah tersedia di Windows 10 terbaru; Tauri juga otomatis mengunduh bootstrapper saat instalasi)
5. **VS Code** dengan ekstensi yang direkomendasikan:
   - *rust-analyzer*
   - *Tauri*
   - *Tailwind CSS IntelliSense*

### 2. Instal Dependensi Frontend

```powershell
npm install
```

### 3. Menjalankan Mode Web (Cepat untuk Pengembangan UI)

```powershell
npm run dev
```

Buka `http://localhost:3000` di browser. Anda sudah dapat membuka file `.pdf` lokal melalui tombol **Buka** (`Ctrl+O`) atau drag-and-drop.

### 4. Menjalankan Mode Desktop Tauri 2

Instal Tauri CLI secara lokal sebagai dev dependency jika belum terpasang:

```powershell
npm install -D @tauri-apps/cli
```

Jalankan jendela desktop PDF Studio:

```powershell
npx tauri dev
```

*(Opsional: tambahkan script `"tauri": "tauri"` di `package.json` agar dapat menjalankan `npm run tauri dev` dan `npm run tauri build`.)*

### 5. Build Installer Windows (`.exe` / `.msi`)

```powershell
npx tauri build
```

Hasil build rilis yang telah dioptimasi (`lto = true`, `opt-level = "s"`, `strip = true`) akan berada di:
`src-tauri/target/release/bundle/`

---

## Pintasan Keyboard

| Pintasan | Fungsi |
| --- | --- |
| `Ctrl + O` | Buka dokumen PDF lokal |
| `Ctrl + B` | Tampilkan / sembunyikan sidebar dokumen |
| `Ctrl + I` | Tampilkan / sembunyikan panel properti |
| `V` / `H` | Beralih antara alat Pilih dan Geser Kanvas |
| `Ctrl + +` / `Ctrl + -` | Perbesar / perkecil tampilan halaman |
| `Ctrl + 0` | Reset tampilan ke pas lebar workspace |
| `←` / `→` | Pindah halaman sebelumnya / berikutnya |
| `Esc` | Tutup dialog pintasan atau pemberitahuan |

---

## Panduan Pengembangan Lanjutan

1. **Manipulasi PDF Permanen (Rust)**: Tambahkan crate PDF Rust (mis. `lopdf` atau `pdfium-render` sesuai lisensi yang dipilih) di `src-tauri/Cargo.toml`, implementasikan operasinya di `src-tauri/src/pdf_engine/`, lalu ekspos via `#[tauri::command]` di `src-tauri/src/commands/document.rs`.
2. **Integrasi Frontend ↔ Rust**: Hubungkan kontrak di `src/core/*` ke fungsi di `src/native/tauriBridge.ts`.
3. **Menjaga Performa**: Pertahankan lazy rendering (`IntersectionObserver`) pada `PageThumbnails` dan `PdfPageCanvas`, serta batasi `maxPixelRatio` agar konsumsi RAM tetap stabil pada dokumen ratusan halaman.
