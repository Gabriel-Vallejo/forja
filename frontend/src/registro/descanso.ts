import { useEffect, useState } from 'react';

// Temporizador de descanso entre series (RF-21). Guarda la hora de fin, no un contador: si la app pasa a segundo
// plano y los intervalos se paran, al volver lo que queda sigue siendo exacto.

export const DESCANSO_MS = 2 * 60 * 1000;
export const SUMA_DESCANSO_MS = 30 * 1000;
/** Cada cuánto se repinta; no afecta a la exactitud. */
const REPINTADO_MS = 500;

export interface Descanso {
  /** Milisegundos que faltan, o null sin descanso en marcha. */
  restanteMs: number | null;
  /** Hora de fin, o null. */
  finEn: number | null;
  empezar(): void;
  sumar(): void;
  saltar(): void;
}

/** Dónde dejar la hora de fin para que el descanso siga al salir de la pantalla y volver. */
export interface MemoriaDescanso {
  leer(): number | null;
  escribir(finEn: number | null): void;
}

export function useDescanso(reloj: () => number = Date.now, memoria?: MemoriaDescanso, duracionMs = DESCANSO_MS): Descanso {
  const [finEn, setFinEn] = useState<number | null>(() => {
    const guardado = memoria?.leer() ?? null;
    return guardado !== null && guardado > reloj() ? guardado : null;
  });
  const [, setRepintado] = useState(0);

  useEffect(() => {
    if (finEn === null) return;
    const id = setInterval(() => {
      if (reloj() >= finEn) setFinEn(null);
      else setRepintado((n) => n + 1);
    }, REPINTADO_MS);
    return () => clearInterval(id);
  }, [finEn, reloj]);

  useEffect(() => {
    memoria?.escribir(finEn);
  }, [finEn, memoria]);

  return {
    finEn,
    restanteMs: finEn === null ? null : Math.max(0, finEn - reloj()),
    empezar: () => setFinEn(reloj() + duracionMs),
    sumar: () => setFinEn((fin) => Math.max(fin ?? 0, reloj()) + SUMA_DESCANSO_MS),
    saltar: () => setFinEn(null),
  };
}

/** «1:30»: minutos y segundos, redondeando los segundos hacia arriba (no enseña 0:00 mientras queda algo). */
export function formatoDescanso(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
