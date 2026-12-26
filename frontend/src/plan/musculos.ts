import { NOMBRE_GRUPO } from '../componentes/cuerpoTrazados';
import type { Musculo } from '../api/esquemas';
import type { Dia } from './plan';

/** Cuántos grupos salen como chips en la tarjeta de un día. */
const MAX_CHIPS_DIA = 4;
const MARCA_SECUNDARIO = ' ½';

/** Grupos que más series reciben como primarios en el día, de más a menos. */
export function gruposPrincipales(dia: Dia): string[] {
  const series = new Map<Musculo['grupo'], number>();
  for (const e of dia.ejercicios) {
    for (const m of e.musculos.filter((x) => x.rol === 'primario')) {
      series.set(m.grupo, (series.get(m.grupo) ?? 0) + e.series);
    }
  }
  return [...series.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_CHIPS_DIA)
    .map(([grupo]) => NOMBRE_GRUPO[grupo]);
}

const TORSO: readonly Musculo['grupo'][] = ['pecho', 'hombros', 'brazos', 'antebrazos', 'abdomen', 'trapecio', 'dorsal', 'lumbar', 'triceps'];

/** El músculo que manda en la figura del día: el principal con más series; en un día de cuerpo entero, el del torso. */
export function grupoGuia(dia: Dia): Musculo['grupo'] | undefined {
  const series = new Map<Musculo['grupo'], number>();
  for (const e of dia.ejercicios) {
    for (const m of e.musculos.filter((x) => x.rol === 'primario')) series.set(m.grupo, (series.get(m.grupo) ?? 0) + e.series);
  }
  const ordenados = [...series.entries()].sort((a, b) => b[1] - a[1]).map(([grupo]) => grupo);
  return (dia.nombre === 'FULL BODY' ? ordenados.find((g) => TORSO.includes(g)) : undefined) ?? ordenados[0];
}

/** Todos los músculos del día sin repetir; si un grupo es primario en algún ejercicio, queda como primario. */
export function musculosDelDia(dia: Dia): Musculo[] {
  const del = new Map<Musculo['grupo'], Musculo>();
  for (const { grupo, rol, detras } of dia.ejercicios.flatMap((e): Musculo[] => e.musculos)) {
    const previo = del.get(grupo);
    del.set(grupo, {
      grupo,
      rol: previo?.rol === 'primario' ? 'primario' : rol,
      // Por detrás solo si nada del día lo trabaja por delante.
      ...(detras && (previo?.detras ?? true) ? { detras } : {}),
    });
  }
  return [...del.values()];
}

/** «Pecho» para un primario y «Tríceps ½» para un secundario. */
export const etiquetaMusculo = (m: Musculo) => NOMBRE_GRUPO[m.grupo] + (m.rol === 'secundario' ? MARCA_SECUNDARIO : '');
