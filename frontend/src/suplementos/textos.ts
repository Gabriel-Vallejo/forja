// Cómo se cuenta un escaneo. Siempre «riesgo por ingredientes declarados»: nunca que un producto está libre de nada.
import type { Escaneo } from '../api/esquemas';

export const TITULO_VEREDICTO: Record<Escaneo['veredicto'], string> = {
  PROHIBIDO: 'Declara una sustancia de la lista de prohibidas',
  ALERTA_SANITARIA: 'Coincide con una alerta sanitaria',
  PRECAUCION: 'Revisa estos ingredientes',
  NO_LEGIBLE: 'La etiqueta no se lee bien',
  SIN_HALLAZGOS_EN_LISTA: 'No hemos encontrado nada de la lista en lo que se lee',
};

export const TIPO_AVISO: Record<Escaneo['veredicto'], 'error' | 'aviso'> = {
  PROHIBIDO: 'error',
  ALERTA_SANITARIA: 'error',
  PRECAUCION: 'aviso',
  NO_LEGIBLE: 'aviso',
  SIN_HALLAZGOS_EN_LISTA: 'aviso',
};

const AMBITOS: Record<string, string> = {
  siempre: 'prohibida siempre',
  en_competicion: 'prohibida en competición',
  ciertos_deportes: 'prohibida en algunos deportes',
  alerta: 'con alerta sanitaria',
  precaucion: 'para tener en cuenta',
};

export const textoAmbito = (ambito: string) => AMBITOS[ambito] ?? ambito;

const SELLOS: Record<string, string> = { informed_sport: 'Informed Sport', nsf_sport: 'NSF Certified for Sport' };

export function textoSellos(sellos: readonly string[]): string {
  if (sellos.length === 0) return 'No se lee ningún sello Informed Sport ni NSF en la foto.';
  const nombres = sellos.map((s) => SELLOS[s] ?? s).join(' y ');
  return `En la foto se lee el sello ${nombres}. Forja no lo verifica: compruébalo en la web del sello.`;
}
