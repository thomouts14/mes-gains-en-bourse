use std::io::Write;

use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::{FsExt, OpenOptions};

/// Ouvre « Enregistrer sous » et écrit la sauvegarde. Renvoie `false` si la personne annule.
/// Passe par le plugin `fs`, car Android donne une adresse `content://` et non un chemin.
#[tauri::command]
async fn exporter(app: AppHandle, nom: String, contenu: String) -> Result<bool, String> {
    let Some(chemin) = app
        .dialog()
        .file()
        .set_file_name(nom)
        .add_filter("Sauvegarde JSON", &["json"])
        .blocking_save_file()
    else {
        return Ok(false);
    };

    let mut options = OpenOptions::new();
    options.write(true).create(true).truncate(true);
    let mut fichier = app.fs().open(chemin, options).map_err(|e| e.to_string())?;
    fichier
        .write_all(contenu.as_bytes())
        .map_err(|e| e.to_string())?;
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![exporter])
        .run(tauri::generate_context!())
        .expect("impossible de démarrer l'application");
}
