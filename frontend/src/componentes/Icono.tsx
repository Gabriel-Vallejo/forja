import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '../theme';

// Iconos de trazo del boceto aprobado (24 × 24, trazo 2, extremos redondeados).
type Pieza = { d: string } | { circulo: readonly [number, number, number] } | { rect: readonly [number, number] };

const ICONOS = {
  calendario: [{ d: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' }, { d: 'M4 10h16M8 3v4M16 3v4' }],
  casa: [{ d: 'M4 10l8-6 8 6v10H4z' }, { d: 'M9 20v-6h6v6' }],
  escudo: [{ d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' }],
  regla: [{ d: 'M3 15L15 3l6 6L9 21z' }, { d: 'M8 10l2 2M11 7l2 2' }],
  correr: [{ circulo: [15, 4, 2] }, { d: 'M6 9l5-2 3 3 3 1M11 13l3 3-1 5M10 11l-2 5H4' }],
  reloj: [{ circulo: [12, 12, 9] }, { d: 'M12 7v5l3 2' }],
  luna: [{ d: 'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z' }],
  descargar: [{ d: 'M12 4v11M7 11l5 5 5-5M5 20h14' }],
  documento: [{ d: 'M6 3h8l4 4v14H6z' }, { d: 'M9 12h6M9 16h6' }],
  camara: [{ d: 'M4 8h4l2-3h4l2 3h4v12H4z' }, { circulo: [12, 13, 3] }],
  lupa: [{ d: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4' }],
  nube: [{ d: 'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z' }],
  fuego: [{ d: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 4 1-2 2-5 1-8z' }],
  atras: [{ d: 'M15 5l-7 7 7 7' }],
  flecha: [{ d: 'M5 12h14M13 6l6 6-6 6' }],
  chevron: [{ d: 'M9 6l6 6-6 6' }],
  cerrar: [{ d: 'M6 6l12 12M18 6L6 18' }],
  girar: [{ d: 'M20 12a8 8 0 1 1-3-6.2' }, { d: 'M20 4v5h-5' }],
  mas: [{ d: 'M12 5v14M5 12h14' }],
  menos: [{ d: 'M5 12h14' }],
  check: [{ d: 'M5 12l5 5 9-10' }],
  enviar: [{ d: 'M4 12l16-8-6 16-2-7z' }],
  info: [{ circulo: [12, 12, 9] }, { d: 'M12 11v5M12 8h.01' }],
  alerta: [{ d: 'M12 3l10 18H2z' }, { d: 'M12 10v5M12 18h.01' }],
  ajustes: [
    { circulo: [12, 12, 3] },
    { d: 'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1' },
  ],
  papelera: [{ d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' }],
  capas: [{ d: 'M12 3l9 5-9 5-9-5z' }, { d: 'M3 12l9 5 9-5M3 16l9 5 9-5' }],
  rayo: [{ d: 'M13 2L5 14h6l-1 8 9-12h-6z' }],
  diana: [{ circulo: [11, 13, 8] }, { circulo: [11, 13, 3] }, { d: 'M11 13l9-9M16 4h4v4' }],
  cambiar: [{ d: 'M4 8h15l-4-4M20 16H5l4 4' }],
  plantillas: [{ rect: [4, 4] }, { rect: [13, 4] }, { rect: [4, 13] }, { rect: [13, 13] }],
  ajustar: [{ d: 'M4 7h10M4 12h16M4 17h7' }, { circulo: [17, 7, 2] }, { circulo: [14, 17, 2] }],
  hoy: [{ d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' }],
  entreno: [{ d: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12' }],
  ia: [{ d: 'M4 5h16v11H10l-5 4v-4H4z' }, { d: 'M8 10.5h8' }],
  progreso: [{ d: 'M4 20h16M5 16l4-5 4 3 6-8' }],
  perfil: [{ circulo: [12, 8, 4] }, { d: 'M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6' }],
} as const satisfies Record<string, readonly Pieza[]>;

const LADO_PLANTILLA = 7;
const VISTA = '0 0 24 24';
const TAM_POR_DEFECTO = 24;
const TRAZO = 2;

export type NombreIcono = keyof typeof ICONOS | 'play';

interface PropsIcono {
  nombre: NombreIcono;
  tam?: number;
  color?: string;
  trazo?: number;
}

/** Icono decorativo: quien lo usa pone la etiqueta accesible en el control. */
export function Icono({ nombre, tam = TAM_POR_DEFECTO, color, trazo = TRAZO }: PropsIcono) {
  const tema = useTheme();
  const c = color ?? tema.color.onBackground;
  if (nombre === 'play') {
    return (
      <Svg width={tam} height={tam} viewBox={VISTA} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d="M8 5v14l11-7z" fill={c} />
      </Svg>
    );
  }
  const piezas: readonly Pieza[] = ICONOS[nombre];
  return (
    <Svg
      width={tam}
      height={tam}
      viewBox={VISTA}
      fill="none"
      stroke={c}
      strokeWidth={trazo}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {piezas.map((p, i) => {
        if ('d' in p) return <Path key={i} d={p.d} />;
        if ('circulo' in p) return <Circle key={i} cx={p.circulo[0]} cy={p.circulo[1]} r={p.circulo[2]} />;
        return <Rect key={i} x={p.rect[0]} y={p.rect[1]} width={LADO_PLANTILLA} height={LADO_PLANTILLA} rx={1} />;
      })}
    </Svg>
  );
}
