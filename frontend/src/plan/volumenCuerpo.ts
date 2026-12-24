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

/** Los grupos con series esa semana: en fuerte los que llegan a la mitad del que más, en claro el resto. */
export function musculosDeVolumen(volumen: readonly { musculo: string; ponderadas: number }[]): Musculo[] {
  const series = new Map<Musculo['grupo'], number>();
  for (const v of volumen) {
    const grupo = GRUPO[v.musculo];
    if (grupo && v.ponderadas > 0) series.set(grupo, (series.get(grupo) ?? 0) + v.ponderadas);
  }
  const tope = Math.max(0, ...series.values());
  return [...series].map(([grupo, n]) => ({ grupo, rol: n >= tope * PARTE_FUERTE ? 'primario' : 'secundario' }));
}
