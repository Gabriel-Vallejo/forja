// Almacén de tokens en la versión de PC: el llavero del sistema a través de Tauri (ADR 0006 y 0009).
// En un navegador normal no hay llavero y no se guarda nada: nunca localStorage.
import { invoke, isTauri } from '@tauri-apps/api/core';

import type { AlmacenTokens, SesionGuardada } from './almacenTokens';
import { usuarioDeToken } from './usuarioToken';

export const MENSAJE_NO_DISPONIBLE = 'Para iniciar sesión en el PC usa la aplicación de escritorio de Forja.';

const SERVICIO = 'es.forja.app';
const CLAVE_REFRESCO = 'tokenRefresco';
const CLAVE_DISPOSITIVO = 'dispositivoId';
const CLAVE_USUARIO = 'usuario';

let accesoEnMemoria: string | null = null;

function llavero<T>(orden: 'get' | 'set' | 'delete', user: string, password?: string): Promise<T> {
  if (!isTauri()) return Promise.reject(new Error(MENSAJE_NO_DISPONIBLE));
  return invoke<T>(`plugin:keyring|${orden}_password`, { service: SERVICIO, user, password });
}

const leer = (clave: string) => llavero<string | null>('get', clave);

/** Borrar lo que no existe no es un fallo. */
async function olvidar(clave: string): Promise<void> {
  if ((await leer(clave)) !== null) await llavero('delete', clave);
}

export const almacenTokens: AlmacenTokens = {
  leerAcceso: () => accesoEnMemoria,
  leerRefresco: () => leer(CLAVE_REFRESCO),
  leerDispositivo: () => leer(CLAVE_DISPOSITIVO),
  leerUsuario: () => leer(CLAVE_USUARIO),
  async guardar({ tokenAcceso, tokenRefresco, dispositivoId }: SesionGuardada) {
    await llavero('set', CLAVE_REFRESCO, tokenRefresco);
    await llavero('set', CLAVE_DISPOSITIVO, dispositivoId);
    const usuario = usuarioDeToken(tokenAcceso);
    if (usuario) await llavero('set', CLAVE_USUARIO, usuario);
    accesoEnMemoria = tokenAcceso;
  },
  async borrar() {
    accesoEnMemoria = null;
    await olvidar(CLAVE_REFRESCO);
    await olvidar(CLAVE_USUARIO);
  },
};
