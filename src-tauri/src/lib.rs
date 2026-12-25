mod commands;
mod pdf_engine;

use commands::document::{
    get_app_info, inspect_pdf_header, merge_documents, run_ocr, save_document,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            inspect_pdf_header,
            save_document,
            merge_documents,
            run_ocr,
        ])
        .run(tauri::generate_context!())
        .expect("Gagal menjalankan aplikasi PDF Studio");
}
