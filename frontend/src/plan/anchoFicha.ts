/** Ancho medio de una mayúscula en el peso 800, en veces el tamaño de letra (medido a ojo sobre Inter, por lo alto). */
const ANCHO_LETRA = 0.68;

/**
 * Si la palabra más larga del nombre cabe en la columna que deja la figura. Si no cabe, Android la parte a media
 * palabra («SENTADI/LLA»), así que la ficha pone la figura debajo.
 */
export function cabeJuntoAlCuerpo(nombre: string, anchoPantalla: number, ocupado: number, letra: number, escala: number): boolean {
  const masLarga = Math.max(...nombre.split(/[\s/-]+/).map((p) => p.length));
  return masLarga * letra * escala * ANCHO_LETRA <= anchoPantalla - ocupado;
}
