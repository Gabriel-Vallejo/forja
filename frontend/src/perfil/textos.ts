// Textos del perfil manual (PRD v0.1): sexo y la estimación de % de grasa.
// Fitness, no sanitario (ADR 0007): nada de lenguaje de salud o diagnóstico.
import type { Sexo } from '../api/esquemas';

export const ETIQUETA_SEXO: Readonly<Record<Sexo, string>> = {
  hombre: 'Hombre',
  mujer: 'Mujer',
  no_indica: 'Prefiero no decirlo',
};

export const AYUDA_SEXO =
  'Solo se usa para la fórmula del % de grasa y, más adelante, para los estándares de fuerza. Sin decirlo, no hay estimación de grasa.';

export const NOTA_GRASA =
  'Es una estimación con la fórmula de la US Navy: el error típico ronda los 4 puntos y frente a un escáner DXA puede ser mayor. No es una medición y puede no recoger tus cambios.';

const num = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/** «≈ 16,1 % (± 4 puntos)». */
export function textoGrasa(g: { porcentaje: number; margen: number }): string {
  return `≈ ${num(g.porcentaje)} % (± ${num(g.margen)} puntos)`;
}

/** Qué falta para poder estimar el % de grasa, según el sexo guardado. */
export function faltaParaGrasa(sexo: Sexo): string {
  if (sexo === 'no_indica') return 'Para estimar tu % de grasa, indica arriba si eres hombre o mujer y rellena altura, cuello y cintura.';
  if (sexo === 'mujer') return 'Para estimar tu % de grasa necesitas altura, cuello, cintura y cadera.';
  return 'Para estimar tu % de grasa necesitas altura, cuello y cintura.';
}
