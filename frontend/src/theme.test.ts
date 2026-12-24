import { dark, light, type Theme } from './theme';

const AA_TEXTO_NORMAL = 4.5;
const AA_INTERFAZ = 3;
const PESOS_LUMINANCIA = [0.2126, 0.7152, 0.0722] as const;

type NombreColor = keyof Theme['color'];

interface ParDeContraste {
  descripcion: string;
  primerPlano: NombreColor;
  fondos: readonly NombreColor[];
  minimo: number;
}

const PARES_USADOS: readonly ParDeContraste[] = [
  {
    descripcion: 'texto principal en fondos y superficies',
    primerPlano: 'onBackground',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant', 'primaryContainer'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'texto secundario en fondos y superficies',
    primerPlano: 'onSurfaceVariant',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'texto de los botones principal y pulsado',
    primerPlano: 'onPrimary',
    fondos: ['primary', 'secondary'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'texto de acento de controles seleccionados',
    primerPlano: 'secondary',
    fondos: ['surfaceLow', 'surface', 'surfaceHigh'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'palabras de estado en avisos y resultados',
    primerPlano: 'error',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'palabras de estado en avisos y resultados',
    primerPlano: 'warning',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'palabras de estado en avisos y resultados',
    primerPlano: 'info',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'palabras de estado en avisos y resultados',
    primerPlano: 'success',
    fondos: ['background', 'surface', 'surfaceHigh', 'surfaceHighest', 'surfaceVariant'],
    minimo: AA_TEXTO_NORMAL,
  },
  {
    descripcion: 'bordes de controles sin seleccionar',
    primerPlano: 'onSurfaceVariant',
    fondos: ['surface', 'surfaceVariant'],
    minimo: AA_INTERFAZ,
  },
  {
    descripcion: 'bordes de controles seleccionados',
    primerPlano: 'primary',
    fondos: ['surfaceHigh'],
    minimo: AA_INTERFAZ,
  },
];

function canalLineal(canal: number): number {
  const srgb = canal / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function luminancia(hexadecimal: string): number {
  const canales = hexadecimal.match(/[a-f\d]{2}/gi);
  if (!canales || canales.length !== 3) throw new Error(`Color hexadecimal inválido: ${hexadecimal}`);
  const [rojo, verde, azul] = canales;
  if (!rojo || !verde || !azul) throw new Error(`Color hexadecimal inválido: ${hexadecimal}`);
  return (
    canalLineal(Number.parseInt(rojo, 16)) * PESOS_LUMINANCIA[0]
    + canalLineal(Number.parseInt(verde, 16)) * PESOS_LUMINANCIA[1]
    + canalLineal(Number.parseInt(azul, 16)) * PESOS_LUMINANCIA[2]
  );
}

function contraste(primerPlano: string, fondo: string): number {
  const primeraLuminancia = luminancia(primerPlano);
  const segundaLuminancia = luminancia(fondo);
  const claro = Math.max(primeraLuminancia, segundaLuminancia);
  const oscuro = Math.min(primeraLuminancia, segundaLuminancia);
  return (claro + 0.05) / (oscuro + 0.05);
}

describe.each([
  ['oscuro', dark],
  ['claro', light],
] as const)('contraste AA del tema %s', (_nombre, tema) => {
  test.each(PARES_USADOS)('$descripcion', ({ primerPlano, fondos, minimo }) => {
    for (const fondo of fondos) {
      const ratio = contraste(tema.color[primerPlano], tema.color[fondo]);
      expect(ratio).toBeGreaterThanOrEqual(minimo);
    }
  });
});
