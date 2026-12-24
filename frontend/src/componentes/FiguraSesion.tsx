import type { Musculo } from '../api/esquemas';
import { coloresCuerpo } from '../plan/musculos';
import { useTheme } from '../theme';
import { Cuerpo } from './Cuerpo';
import { ESPALDA, FRENTE } from './cuerpoTrazados';

/** La cara que enseña más músculos primarios del día (de frente si empatan). */
export function caraDelDia(musculos: readonly Musculo[]): 'frente' | 'espalda' {
  const primarios = new Set(musculos.filter((m) => m.rol === 'primario').map((m) => m.grupo));
  const cuantos = (cara: typeof FRENTE) => cara.grupos.filter(({ grupo }) => primarios.has(grupo)).length;
  return cuantos(ESPALDA) > cuantos(FRENTE) ? 'espalda' : 'frente';
}

/** Una figura grande con los músculos del día en rojo, como en las referencias. */
export function FiguraSesion({ musculos, ancho }: { musculos: readonly Musculo[]; ancho: number }) {
  const tema = useTheme();
  const cara = caraDelDia(musculos);
  return <Cuerpo ancho={ancho} girable={false} cara={cara} colores={coloresCuerpo(musculos, tema, cara, true)} sobrio decorativo />;
}
