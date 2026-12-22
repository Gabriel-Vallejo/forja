// «Datos y licencias» (RF-48) y cómo se calcula la calculadora: dos pantallas de solo texto.
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { e1rmEpley, kgConComa } from '../rango/e1rm';
import { type Theme, useTheme } from '../theme';

interface Apartado {
  titulo: string;
  textos: readonly string[];
}

// Solo lo que la app usa hoy. Open Food Facts y wger entran aquí cuando entren sus datos.
export const LICENCIAS: readonly Apartado[] = [
  {
    titulo: 'OpenPowerlifting',
    textos: [
      'This page uses data from the OpenPowerlifting project, https://www.openpowerlifting.org. You may download a copy of the data at https://data.openpowerlifting.org.',
      'Datos de dominio público: percentiles de sentadilla, banca y peso muerto.',
    ],
  },
  { titulo: 'OpenStreetlifting', textos: ['https://openstreetlifting.org · datos CC0: dominada y fondo con lastre.'] },
  {
    titulo: 'Ray, Adams y DeBeliso 2017',
    textos: ['International Journal of Kinesiology & Sports Science · CC BY 4.0: la sentadilla frontal es 0,84 ± 0,06 de la sentadilla (21 hombres), para estimar su franja.'],
  },
  { titulo: 'free-exercise-db', textos: ['https://github.com/yuhonas/free-exercise-db · Unlicense: catálogo de ejercicios.'] },
  { titulo: 'BOE', textos: ['Lista de sustancias y métodos prohibidos en el deporte, BOE-A-2025-25042.'] },
  { titulo: 'SecLists', textos: ['https://github.com/danielmiessler/SecLists · MIT, © 2018 Daniel Miessler: lista de contraseñas filtradas que el registro no acepta.'] },
  {
    titulo: 'Modelos',
    textos: ['MediaPipe Pose Landmarker (Apache-2.0): pose.', 'RapidOCR con modelos PP-OCR (Apache-2.0): lectura de etiquetas.', 'Qwen 3.5 9B (Apache-2.0): transcribe y explica; no decide.'],
  },
];

const PESO = 80.5;
const REPETICIONES = 8;

export const METODO: readonly Apartado[] = [
  {
    titulo: '1. De tu serie a tu máximo estimado',
    textos: [
      'Fórmula de Epley: e1RM = peso × (1 + repeticiones / 30).',
      `Ejemplo: ${kgConComa(PESO)} kg × ${REPETICIONES} repeticiones → e1RM ≈ ${e1rmEpley(PESO, REPETICIONES)} kg.`,
      'Es una estimación: con muchas repeticiones se equivoca más.',
    ],
  },
  { titulo: '2. De tu máximo a tu percentil', textos: ['Se compara con las mejores marcas de tu sexo y tu franja de peso en la tabla de OpenPowerlifting. El cálculo se hace en tu móvil.'] },
  { titulo: 'El sesgo', textos: ['Son levantadores de competición, así que la escala está sesgada hacia arriba: en un gimnasio corriente tu posición sería mejor.'] },
];

function Apartados({ titulo, apartados, children }: { titulo: string; apartados: readonly Apartado[]; children?: ReactNode }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo={titulo} />
      {apartados.map((a) => (
        <View key={a.titulo} style={estilos.apartado}>
          <Texto estilo="heading" encabezado>{a.titulo}</Texto>
          {a.textos.map((t) => (
            <Texto key={t} tono="secundario">{t}</Texto>
          ))}
        </View>
      ))}
      {children}
    </Pantalla>
  );
}

export function Licencias() {
  const router = useRouter();
  return (
    <Apartados titulo="Datos y licencias" apartados={LICENCIAS}>
      <FilaEnlace etiqueta="Avisos de terceros" detalle="Bibliotecas y fuentes de la app, con su licencia" alPulsar={() => router.push('/avisos-terceros')} />
    </Apartados>
  );
}

export function Metodo() {
  return <Apartados titulo="Cómo se calcula" apartados={METODO} />;
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ apartado: { gap: tema.space.s1 } });
}
