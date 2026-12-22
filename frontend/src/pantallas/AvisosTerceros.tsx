// Textos de licencia de lo que va dentro de la app. MIT, BSD, Apache y OFL piden que acompañen a cada copia.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import avisos from '../datos/avisosTerceros.json';
import { useTheme } from '../theme';

interface AvisoTercero {
  paquetes: string[];
  texto: string;
}

// Lo genera scripts/licencias a partir de lo que se empaqueta de verdad.
export const AVISOS: readonly AvisoTercero[] = avisos;

const masDe = (cuantos: number) => (cuantos > 0 ? `y ${cuantos} más con el mismo texto` : undefined);

/** Una fila por texto; al tocarla se abre con todos sus paquetes. Solo hay uno abierto a la vez: son textos largos. */
export function AvisosTerceros({ lista = AVISOS }: { lista?: readonly AvisoTercero[] }) {
  const tema = useTheme();
  const [abierto, setAbierto] = useState<number | null>(null);
  return (
    <Pantalla hueco="s2">
      <EncabezadoAtras titulo="Avisos de terceros" />
      <Texto tono="secundario">Bibliotecas y fuentes que van dentro de la app para Android, con el texto de su licencia. Toca una para leerlo.</Texto>
      {lista.map(({ paquetes, texto }, i) => (
        <View key={paquetes[0]} style={estilos.bloque}>
          <FilaEnlace
            etiqueta={paquetes[0] ?? texto}
            detalle={masDe(paquetes.length - 1)}
            desplegada={abierto === i}
            alPulsar={() => setAbierto(abierto === i ? null : i)}
          />
          {abierto === i ? (
            <View style={{ gap: tema.space.s3, padding: tema.space.s35 }}>
              {paquetes.length > 1 ? <Texto estilo="nota">{paquetes.join('\n')}</Texto> : null}
              <Texto estilo="nota" tono="secundario">{texto}</Texto>
            </View>
          ) : null}
        </View>
      ))}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({ bloque: { alignSelf: 'stretch' } });
