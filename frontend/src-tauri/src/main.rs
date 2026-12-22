// Sin consola en Windows al abrir el instalado.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    forja_pc_lib::run()
}
