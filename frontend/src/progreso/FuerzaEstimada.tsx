import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FichaOpcion } from '../componentes/Seleccion';
import { Tarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { aUnidad, useUnidad } from '../unidades';
import { serieE1rm } from './historial';
import { LineaE1rm } from './LineaE1rm';
import { useNombres } from './nombres';
import { seriesVigentes } from './sesionesRecientes';
import { useUltimasSesiones } from './ultimasSesiones';

/** Cuántos ejercicios se ofrecen: más no caben en la tarjeta; el resto está en «Marcas». */
const MAXIMO = 3;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** La gráfica del tablero de Progreso: el 1RM estimado de tus ejercicios con más sesiones. */
export function FuerzaEstimada() {
  const sesiones = useUltimasSesiones().data;
  const nombre = useNombres();
  const unidad = useUnidad();
  const estilos = crearEstilos(useTheme());
  const [elegido, setElegido] = useState<string>();
  if (!sesiones) return null;
  const ids = new Set(sesiones.flatMap((s) => seriesVigentes(s.series).map((x) => x.ejercicio)));
  const opciones = [...ids]
    .map((id) => ({ id, puntos: serieE1rm(sesiones, id) }))
    .filter((o) => o.puntos.length >= 2)
    .sort((a, b) => b.puntos.length - a.puntos.length)
    .slice(0, MAXIMO);
  const actual = opciones.find((o) => o.id === elegido) ?? opciones[0];
  const primero = actual?.puntos[0];
  const ultimo = actual?.puntos.at(-1);
  const cambio = primero && ultimo ? Math.round(aUnidad(ultimo.kg)) - Math.round(aUnidad(primero.kg)) : 0;
  return (
    <Tarjeta>
      <Texto estilo="etiquetaEstrecha" tono="secundario">1RM estimado · Epley</Texto>
      {actual && primero && ultimo ? (
        <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Ejercicio de la gráfica" style={estilos.opciones}>
            {opciones.map((o) => (
              <FichaOpcion key={o.id} etiqueta={nombre(o.id)} rol="radio" compacta marcada={o.id === actual.id} alPulsar={() => setElegido(o.id)} />
            ))}
          </View>
          <View style={estilos.cifra}>
            <Texto estilo="cifraMedia">{`${Math.round(aUnidad(ultimo.kg))} ${unidad}`}</Texto>
            <Texto estilo="dataMini" tono="secundario">{`${cambio >= 0 ? '+' : ''}${cambio} ${unidad} desde ${MESES[new Date(primero.fecha).getMonth()]}`}</Texto>
          </View>
          <LineaE1rm puntos={actual.puntos} unidad={unidad} grande />
        </>
      ) : (
        <Texto estilo="nota" tono="secundario">Con dos sesiones del mismo ejercicio con peso sale aquí la gráfica.</Texto>
      )}
    </Tarjeta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    cifra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: tema.space.s3 },
  });
}
