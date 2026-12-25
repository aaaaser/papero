use serde::Serialize;

use crate::pdf_engine;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeAppInfo {
    pub name: String,
    pub version: String,
    pub platform: String,
    pub engine_status: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfHeaderInspection {
    pub version: String,
    pub file_size_bytes: u64,
}

#[tauri::command]
pub fn get_app_info() -> NativeAppInfo {
    NativeAppInfo {
        name: "PDF Studio".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
        engine_status: "fondasi".to_string(),
    }
}

#[tauri::command]
pub fn inspect_pdf_header(path: String) -> Result<PdfHeaderInspection, String> {
    pdf_engine::inspect_file_header(&path).map(|(version, file_size_bytes)| PdfHeaderInspection {
        version,
        file_size_bytes,
    })
}

#[tauri::command]
pub fn save_document(_target_path: String) -> Result<(), String> {
    Err("Fungsi simpan dokumen melalui Rust PDF engine belum diimplementasikan.".to_string())
}

#[tauri::command]
pub fn merge_documents(_paths: Vec<String>, _output_path: String) -> Result<(), String> {
    Err("Fungsi gabung PDF melalui Rust PDF engine belum diimplementasikan.".to_string())
}

#[tauri::command]
pub fn run_ocr(_page_number: u32) -> Result<String, String> {
    Err("Modul OCR lokal belum diimplementasikan.".to_string())
}
