use std::fs::File;
use std::io::Read;

/// Membaca header `%PDF-x.y` dan ukuran file langsung dari disk secara lokal.
/// Manipulasi dokumen lanjutan (edit teks, gambar, merge/split, OCR) akan ditambahkan
/// pada modul terpisah di dalam folder `src-tauri/src/pdf_engine/`.
pub fn inspect_file_header(path: &str) -> Result<(String, u64), String> {
    let mut file = File::open(path).map_err(|err| format!("Gagal membuka file: {err}"))?;
    let metadata = file
        .metadata()
        .map_err(|err| format!("Gagal membaca metadata file: {err}"))?;

    let mut buffer = [0u8; 32];
    let bytes_read = file
        .read(&mut buffer)
        .map_err(|err| format!("Gagal membaca header PDF: {err}"))?;

    let header = String::from_utf8_lossy(&buffer[..bytes_read]);
    let version = header
        .split("%PDF-")
        .nth(1)
        .and_then(|rest| rest.get(0..3))
        .ok_or_else(|| "File tidak memiliki header PDF yang valid.".to_string())?
        .to_string();

    Ok((version, metadata.len()))
}
