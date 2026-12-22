import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { ApiForja, Credenciales } from '../api/forja';
import { borrarJsonExportado } from '../privacidad/archivo';

export type EstadoSesion = 'cargando' | 'fuera' | 'dentro';

export const AVISO_CUENTA_BORRADA =
  'Tu cuenta se ha borrado desde otro dispositivo. Lo que quedaba de ella en este móvil también se ha borrado.';

interface ValorSesion {
  estado: EstadoSesion;
  /** Por qué se cerró la sesión sin que la cerraras tú, para decirlo en «Entrar»; se olvida al entrar. */
  aviso: string | null;
  api: ApiForja;
  entrar(credenciales: Credenciales): Promise<void>;
  /** Cierra la sesión. `limpiarLocal` corre aunque falle la red, antes de salir, con el usuario que sale. */
  salir(limpiarLocal?: (usuario: string | null) => Promise<void>): Promise<void>;
  /**
   * Borra la cuenta (pide la contraseña al backend) y sale. `limpiarLocal` corre tras borrar y recibe el usuario, que
   * hay que leer antes porque al borrar la sesión local ya no hay token de donde sacarlo. Si falla, se sale igual.
   */
  borrarCuenta(contrasena: string, limpiarLocal?: (usuario: string | null) => Promise<void>): Promise<void>;
}

const ContextoSesion = createContext<ValorSesion | null>(null);

interface PropsProveedorSesion {
  api: ApiForja;
  children: ReactNode;
}

export function ProveedorSesion({ api, children }: PropsProveedorSesion) {
  const consultas = useQueryClient();
  const [estado, setEstado] = useState<EstadoSesion>('cargando');
  const [aviso, setAviso] = useState<string | null>(null);

  /** Lo que no puede sobrevivir a la sesión: la caché en memoria y la exportación en disco. */
  const olvidar = useCallback(() => {
    consultas.clear();
    borrarJsonExportado();
    setEstado('fuera');
  }, [consultas]);

  useEffect(() => {
    let vigente = true;
    // Con un refresco guardado se entra directo: el primer 401 renueva el acceso (cliente.ts).
    api
      .haySesionGuardada()
      .catch(() => false)
      .then((hay) => {
        if (vigente) setEstado(hay ? 'dentro' : 'fuera');
      });
    const dejarDeEscuchar = api.alCaducar(olvidar);
    const dejarDeEscucharBorrado = api.alBorrarseLaCuenta(async () => setAviso(AVISO_CUENTA_BORRADA));
    return () => {
      vigente = false;
      dejarDeEscuchar();
      dejarDeEscucharBorrado();
    };
  }, [api, olvidar]);

  const entrar = useCallback(
    async (credenciales: Credenciales) => {
      await api.entrar(credenciales);
      setAviso(null);
      setEstado('dentro');
    },
    [api],
  );

  const salir = useCallback(
    async (limpiarLocal?: (usuario: string | null) => Promise<void>) => {
      const usuario = await api.usuarioActual().catch(() => null);
      try {
        await api.cerrarSesion();
      } finally {
        try {
          await limpiarLocal?.(usuario);
        } finally {
          olvidar();
        }
      }
    },
    [api, olvidar],
  );

  const borrarCuenta = useCallback(
    async (contrasena: string, limpiarLocal?: (usuario: string | null) => Promise<void>) => {
      const usuario = await api.usuarioActual();
      await api.borrarCuenta(contrasena);
      try {
        await limpiarLocal?.(usuario);
      } finally {
        olvidar();
      }
    },
    [api, olvidar],
  );

  const valor = useMemo(() => ({ estado, aviso, api, entrar, salir, borrarCuenta }), [estado, aviso, api, entrar, salir, borrarCuenta]);
  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): ValorSesion {
  const valor = useContext(ContextoSesion);
  if (!valor) {
    throw new Error('useSesion necesita un ProveedorSesion por encima.');
  }
  return valor;
}
