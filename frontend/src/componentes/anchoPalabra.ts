/** Anchos en «em» de las mayúsculas de Montserrat en negrita, medidos y redondeados al alza. */
const EM_ESTRECHA = 0.35;
const EM_ANCHA = 0.95;
const EM_NORMAL = 0.78;

const emDe = (letra: string) => (letra === 'I' || letra === 'Í' ? EM_ESTRECHA : letra === 'M' || letra === 'W' ? EM_ANCHA : EM_NORMAL);

/** Lo que ocupa la palabra más larga del texto: con ese ancho mínimo, ninguna se parte. */
export function anchoDePalabraMasLarga(texto: string, tamano: number): number {
  return Math.ceil(Math.max(0, ...texto.toUpperCase().split(/\s+/).map((p) => [...p].reduce((t, l) => t + emDe(l), 0))) * tamano);
}

/** Media de las minúsculas de Inter, redondeada al alza. */
const EM_MINUSCULA = 0.58;

/** Lo que ocupa, en la letra de texto, la palabra más larga de todos esos nombres. */
export const anchoDeNombres = (nombres: readonly string[], tamano: number): number =>
  Math.ceil(Math.max(0, ...nombres.flatMap((n) => n.split(/\s+/)).map((p) => p.length)) * EM_MINUSCULA * tamano);
