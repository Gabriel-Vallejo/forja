import type { Musculo } from '../api/esquemas';

// Músculo del catálogo → grupo de la figura, como `GrupoMuscular` en el backend.
const GRUPO: Readonly<Record<string, Musculo['grupo']>> = {
  pecho: 'pecho', deltoides_anterior: 'hombros', deltoides_lateral: 'hombros', deltoides_posterior: 'hombros', hombros: 'hombros',
  biceps: 'brazos', triceps: 'triceps', antebrazos: 'antebrazos', abdominales: 'abdomen', cuadriceps: 'cuadriceps', aductores: 'aductores',
  gemelos: 'gemelos', trapecio: 'trapecio', cuello: 'trapecio', dorsales: 'dorsal', espalda_media: 'dorsal', lumbares: 'lumbar',
  gluteos: 'gluteos', abductores: 'gluteos', isquiotibiales: 'isquios',
};
/** A partir de esta parte del grupo con más series, el grupo sale en el color fuerte. */
const PARTE_FUERTE = 0.5;

/** El único hombro que trabaja es el de atrás. */
export const esSoloPosterior = (codigos: readonly string[]) => {
  const hombros = codigos.filter((c) => GRUPO[c] === 'hombros');
  return hombros.length > 0 && hombros.every((c) => c === 'deltoides_posterior');
};

/** Los grupos con series esa semana: en fuerte los que llegan a la mitad del que más, en claro el resto. */
export function musculosDeVolumen(volumen: readonly { musculo: string; ponderadas: number }[]): Musculo[] {
  const series = new Map<Musculo['grupo'], number>();
  for (const v of volumen) {
    const grupo = GRUPO[v.musculo];
    if (grupo && v.ponderadas > 0) series.set(grupo, (series.get(grupo) ?? 0) + v.ponderadas);
  }
  const tope = Math.max(0, ...series.values());
  // El hombro va por detrás cuando el deltoides posterior lleva más que las otras cabezas.
  const deHombro = (posterior: boolean) =>
    volumen.filter((v) => GRUPO[v.musculo] === 'hombros' && (v.musculo === 'deltoides_posterior') === posterior).reduce((t, v) => t + v.ponderadas, 0);
  const detras = deHombro(true) > deHombro(false);
  return [...series].map(([grupo, n]): Musculo => ({
    grupo,
    rol: n >= tope * PARTE_FUERTE ? 'primario' : 'secundario',
    ...(grupo === 'hombros' && detras ? { detras } : {}),
  }));
}
