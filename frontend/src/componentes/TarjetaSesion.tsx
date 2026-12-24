import { StyleSheet, View } from 'react-native';

import type { Musculo } from '../api/esquemas';
import { type Theme, useTheme } from '../theme';
import { Boton } from './Boton';
import { Chips } from './Chips';
import { CuerpoDoble } from './CuerpoDoble';
import { Icono, type NombreIcono } from './Icono';
import { Tarjeta } from './Tarjeta';
import { Texto } from './Texto';

const ANCHO_CUERPO = 62;
const ICONO_DATO = 14;

interface PropsTarjetaSesion {
  etiqueta: string;
  titulo: string;
  datos: readonly { icono: NombreIcono; texto: string }[];
  musculos?: readonly string[];
  /** Músculos que se resaltan en el cuerpo (frente y espalda). */
  cuerpo?: readonly Musculo[];
  alEmpezar: () => void;
  /** «Continuar sesión» si ya hay una en curso. */
  etiquetaEmpezar?: string;
}

/** La sesión de hoy: día y nombre a la izquierda, el cuerpo a la derecha y la acción debajo. */
export function TarjetaSesion({ etiqueta, titulo, datos, musculos = [], cuerpo = [], alEmpezar, etiquetaEmpezar = 'Empezar sesión' }: PropsTarjetaSesion) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Tarjeta accessibilityLabel={`${etiqueta}: ${titulo}`} estiloExtra={estilos.tarjeta}>
      <View style={estilos.arriba}>
        <View style={estilos.textos}>
          <Texto estilo="etiqueta" tono="secundario">{etiqueta}</Texto>
          <Texto estilo="titular">{titulo}</Texto>
          <View style={estilos.datos}>
            {datos.map((d) => (
              <View key={d.texto} style={estilos.dato}>
                <Icono nombre={d.icono} tam={ICONO_DATO} color={tema.color.onSurfaceVariant} />
                <Texto estilo="dataMini" tono="secundario">{d.texto}</Texto>
              </View>
            ))}
          </View>
          <Chips textos={musculos} />
        </View>
        <CuerpoDoble musculos={cuerpo} ancho={ANCHO_CUERPO} />
      </View>
      <Boton etiqueta={etiquetaEmpezar} icono="play" grande onPress={alEmpezar} />
    </Tarjeta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { padding: tema.space.s4, gap: tema.space.s4 },
    // En 320 px el cuerpo baja de línea antes que aplastar el nombre del día.
    arriba: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s3 },
    datos: { flexDirection: 'row', flexWrap: 'wrap', columnGap: tema.space.s3, rowGap: tema.space.s05 },
    dato: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    textos: { flexGrow: 1, flexShrink: 1, flexBasis: 120, gap: tema.space.s2 },
  });
}
