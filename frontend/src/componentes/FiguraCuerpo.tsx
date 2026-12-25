import { memo } from 'react';
import { G, Path } from 'react-native-svg';

import { useTheme } from '../theme';
import type { Cara, Grupo } from './cuerpoTrazados';
import { Relieve } from './Relieve';

/** En unidades del lienzo (1056 de ancho). */
const LINEA = 4;
const LINEA_SELECCION = 12;
/** El volumen lo devuelve la capa de relieve. */
const OPACIDAD_COLOR = 0.78;

export type ColoresCuerpo = Partial<Record<Grupo, string>>;

interface PropsFiguraCuerpo {
  cara: Cara;
  colores?: ColoresCuerpo;
  seleccion?: Grupo | '';
  alTocar?: (grupo: Grupo) => void;
  /** Sufijo de los `testID` («frente» o «espalda»). */
  lado: 'frente' | 'espalda';
}

const SIN_COLORES: ColoresCuerpo = {};

/**
 * Las zonas musculares de una cara, para poner sobre su figura gris (lienzo de 1056 × 2112). Un grupo sin color queda
 * transparente, pero se puede tocar. Memorizada: redibujarlas todas a cada toque se nota en el móvil.
 */
export const FiguraCuerpo = memo(function FiguraCuerpo({ cara, colores = SIN_COLORES, seleccion = '', alTocar, lado }: PropsFiguraCuerpo) {
  const tema = useTheme();
  const { trazo, trazoSeleccion, sinColor } = tema.cuerpo;
  const conColor = (grupo: Grupo) => colores[grupo] !== undefined && colores[grupo] !== sinColor;

  return (
    <G strokeLinejoin="round">
      {cara.grupos.map(({ grupo, d }) => {
        const elegido = grupo === seleccion;
        const color = colores[grupo];
        const pintado = conColor(grupo);
        return (
          <Path
            key={grupo}
            testID={`grupo-${grupo}-${lado}`}
            d={d}
            fill={color ?? sinColor}
            fillOpacity={pintado ? OPACIDAD_COLOR : 0}
            stroke={elegido ? trazoSeleccion : trazo}
            strokeWidth={elegido ? LINEA_SELECCION : LINEA}
            strokeOpacity={elegido ? 1 : pintado ? 0.5 : 0}
            onPress={alTocar ? () => alTocar(grupo) : undefined}
          />
        );
      })}
      <Relieve cara={lado} zonas={cara.grupos.filter((z) => conColor(z.grupo)).map((z) => z.d)} />
    </G>
  );
});
