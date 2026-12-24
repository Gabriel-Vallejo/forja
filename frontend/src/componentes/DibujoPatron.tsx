import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTheme } from '../theme';

// Un dibujo por patrón de movimiento, hecho para Forja: figura de trazo y, en rojo, el peso que se mueve. Es
// orientativo, no enseña la técnica, así que el lector de pantalla lo salta.
const LIENZO = { ancho: 120, alto: 80 };

interface Dibujo {
  /** Trazos del cuerpo. */
  cuerpo: string;
  cabeza: readonly [number, number];
  /** Barra, mancuernas o cable. */
  peso: string;
  /** Banco, suelo o máquina. */
  apoyo?: string;
}

const SUELO = 'M14 74H106';

export const DIBUJOS = {
  sentadilla: { cabeza: [58, 16], cuerpo: 'M58 24L52 46L72 50L68 72M52 46L66 56L60 72M57 30L68 30', peso: 'M34 26H84M36 18v16M82 18v16', apoyo: SUELO },
  bisagra: { cabeza: [82, 30], cuerpo: 'M76 34L48 36L52 54L50 72M48 36L58 54L60 72M72 36L72 56', peso: 'M50 56H94M54 50v12M90 50v12', apoyo: SUELO },
  zancada: { cabeza: [58, 14], cuerpo: 'M58 22V44L78 52V72M58 44L44 60L28 72M58 28L66 44', peso: 'M66 40v10M62 45h8', apoyo: SUELO },
  empuje_horizontal: { cabeza: [28, 48], cuerpo: 'M34 52H70L86 46L92 70M48 52L52 36L50 24', peso: 'M32 24H70M34 16v16M68 16v16', apoyo: 'M24 58H76M34 58v16M68 58v16M14 74H106' },
  empuje_vertical: { cabeza: [60, 28], cuerpo: 'M60 36V54L52 72M60 54L68 72M60 40L46 34L46 18M60 40L74 34L74 18', peso: 'M28 18H92M32 10v16M88 10v16', apoyo: SUELO },
  traccion_horizontal: { cabeza: [44, 24], cuerpo: 'M46 32L56 54L76 52L82 72M50 38L64 46L76 40', peso: 'M76 40H106M76 34v12', apoyo: 'M46 58H68M57 58v16M106 26v48M14 74H106' },
  traccion_vertical: { cabeza: [60, 34], cuerpo: 'M60 42V60L48 62L48 74M60 60L72 62L72 74M60 46L46 36L40 18M60 46L74 36L80 18', peso: 'M30 16H90M60 16V6', apoyo: 'M46 66H74M14 74H106' },
  aislamiento_brazo: { cabeza: [56, 14], cuerpo: 'M56 22V46L50 72M56 46L64 72M56 28L58 44L74 34', peso: 'M76 28v14M72 28h8M72 42h8', apoyo: SUELO },
  aislamiento_pierna: { cabeza: [40, 20], cuerpo: 'M40 28L44 52L66 52L86 42M44 36L56 46', peso: 'M84 36l8 14', apoyo: 'M36 26V58H68M52 58V74M14 74H106' },
  core: { cabeza: [30, 46], cuerpo: 'M38 48L66 58L92 68M40 50L40 68H30M66 58L70 70', peso: 'M54 40l4 8M64 42l2 9', apoyo: SUELO },
} as const satisfies Record<string, Dibujo>;

export type PatronDibujado = keyof typeof DIBUJOS;

export const tieneDibujo = (patron: string | undefined): patron is PatronDibujado => !!patron && patron in DIBUJOS;

export function DibujoPatron({ patron, ancho = LIENZO.ancho }: { patron: PatronDibujado; ancho?: number }) {
  const tema = useTheme();
  const d: Dibujo = DIBUJOS[patron];
  const trazo = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg
      testID={`dibujo-${patron}`}
      width={ancho}
      height={(ancho * LIENZO.alto) / LIENZO.ancho}
      viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {d.apoyo ? <Path d={d.apoyo} {...trazo} stroke={tema.color.outline} strokeWidth={2.5} /> : null}
      <G>
        <Path d={d.cuerpo} {...trazo} stroke={tema.color.onBackground} strokeWidth={5} />
        <Circle cx={d.cabeza[0]} cy={d.cabeza[1]} r={7} fill={tema.color.onBackground} />
      </G>
      <Path d={d.peso} {...trazo} stroke={tema.color.primary} strokeWidth={4} />
    </Svg>
  );
}
