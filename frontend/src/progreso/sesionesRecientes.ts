import type { ApiForja } from '../api/forja';
import type { PaginaSesiones } from '../api/esquemas';

/**
 * `GET /sesiones` pagina de la más antigua a la más reciente: para enseñar primero lo último se lee la página 0
 * (da el total y el tamaño) y se recorre desde la final hacia atrás. Cada página sale ya de reciente a antigua.
 */
export async function sesionesRecientes(api: ApiForja, pagina?: number): Promise<PaginaSesiones> {
  let leida: PaginaSesiones;
  if (pagina === undefined) {
    const primera = await api.sesiones(0);
    const ultima = Math.max(0, Math.ceil(primera.total / primera.tamano) - 1);
    leida = ultima === 0 ? primera : await api.sesiones(ultima);
  } else {
    leida = await api.sesiones(pagina);
  }
  return { ...leida, sesiones: [...leida.sesiones].reverse() };
}

type Serie = PaginaSesiones['sesiones'][number]['series'][number];

/** Lo que cuenta de una sesión enviada: ni las anuladas ni las que otra serie corrige. */
export function seriesVigentes(series: readonly Serie[]): Serie[] {
  const corregidas = new Set(series.map((s) => s.corrigeA).filter(Boolean));
  return series.filter((s) => !s.anulada && !corregidas.has(s.uuid)).sort((a, b) => a.orden - b.orden);
}
