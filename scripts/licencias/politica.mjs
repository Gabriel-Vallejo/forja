// Decide si una licencia vale. Las expresiones las lee spdx-expression-parse (el analizador que usa npm); aquí solo se
// recorre su árbol. Lo que no sea SPDX válido no se interpreta: se rechaza y lo mira una persona.
import { readFileSync } from 'node:fs';

import analizar from 'spdx-expression-parse';

export const POLITICA = JSON.parse(readFileSync(new URL('./politica.json', import.meta.url), 'utf8'));

const permitida = (politica) => (hoja) => {
  // «GPL-2.0+» y «X WITH excepción» son otra licencia que la de su nombre: solo valen escritas enteras en la política.
  const nombre = `${hoja.license}${hoja.plus ? '+' : ''}${hoja.exception ? ` WITH ${hoja.exception}` : ''}`;
  return { nombre, vale: politica.permitidas.includes(nombre) };
};

/** Las licencias que impiden aceptar el árbol; vacío si se puede aceptar. Con OR basta una rama; con AND, todas. */
function pegas(nodo, evaluar) {
  if (nodo.license) {
    const { nombre, vale } = evaluar(nodo);
    return vale ? [] : [nombre];
  }
  const izquierda = pegas(nodo.left, evaluar);
  const derecha = pegas(nodo.right, evaluar);
  if (nodo.conjunction === 'or' && (izquierda.length === 0 || derecha.length === 0)) return [];
  return [...izquierda, ...derecha];
}

/** `null` si la licencia vale para ese paquete; si no, el motivo para enseñar. */
export function motivoDeRechazo(licencia, paquete, politica = POLITICA) {
  if (typeof licencia !== 'string' || licencia.trim() === '') return 'no declara licencia';
  let arbol;
  try {
    arbol = analizar(licencia);
  } catch {
    return `«${licencia}» no es una expresión SPDX válida`;
  }
  const malas = [...new Set(pegas(arbol, permitida(politica)))];
  if (malas.length === 0 || excepcionDe(licencia, paquete, politica)) return null;
  return `${malas.join(', ')} no está permitida`;
}

/** La excepción escrita para ese paquete exacto con esa licencia exacta, si la hay. */
export function excepcionDe(licencia, paquete, politica = POLITICA) {
  return politica.excepciones.find((e) => e.licencia === licencia && e.paquetes.includes(paquete));
}
