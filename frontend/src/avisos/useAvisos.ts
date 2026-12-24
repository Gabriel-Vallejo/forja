import { useEffect } from 'react';

import { useAjustesApp } from '../plan/ajustesApp';
import { cancelarTodo, programarEntrenos } from './avisos';

export const HORA_POR_DEFECTO = '19:00';

/** Mantiene los recordatorios del móvil al día con los ajustes; al cerrar sesión no queda ninguno. */
export function useAvisos(dentro: boolean) {
  const ajustes = useAjustesApp(dentro).data;
  const activo = ajustes?.avisoEntreno;
  const dias = ajustes?.diasPreferidos;
  const hora = ajustes?.horaAvisoEntreno;

  useEffect(() => {
    if (!dentro) void cancelarTodo().catch(() => undefined);
  }, [dentro]);

  useEffect(() => {
    if (!dentro || activo === undefined || !dias) return;
    // Un fallo al programar no puede tumbar la app: en Ajustes se vuelve a intentar al cambiar algo.
    void programarEntrenos(activo ? dias : [], typeof hora === 'string' ? hora : HORA_POR_DEFECTO).catch(() => undefined);
  }, [dentro, activo, dias, hora]);
}
