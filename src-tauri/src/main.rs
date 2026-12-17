// Pas de fenêtre de console à côté de l'appli Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    mes_gains_lib::run()
}
