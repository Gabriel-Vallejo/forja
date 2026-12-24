import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';

import { ConConsulta } from '../componentes/ConConsulta';
import { Texto } from '../componentes/Texto';
import { seriesVigentes, sesionesRecientes } from '../progreso/sesionesRecientes';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';
import { formatoPeso, useUnidad } from '../unidades';
import { fechaCorta } from './plan';

export const SIN_HISTORIAL_EJERCICIO = 'No sale en tus últimas sesiones enviadas.';

/** Lo que se hizo de este ejercicio en las últimas sesiones enviadas, de la más reciente a la más antigua. */
export function HistorialEjercicio({ idExterno }: { idExterno: string }) {
  const { api } = useSesion();
  const estilos = crearEstilos(useTheme());
  useUnidad();
  const consulta = useQuery({ queryKey: ['progreso', 'historial', 'recientes'], queryFn: () => sesionesRecientes(api) });
  return (
    <ConConsulta consulta={consulta} cargando="Buscando tus series…">
      {(pagina) => {
        const veces = pagina.sesiones
          .map((s) => ({ uuid: s.uuid, fecha: fechaCorta(s.realizadaEn), series: seriesVigentes(s.series).filter((x) => x.ejercicio === idExterno && !x.calentamiento) }))
          .filter((v) => v.series.length > 0);
        if (veces.length === 0) return <Texto tono="secundario">{SIN_HISTORIAL_EJERCICIO}</Texto>;
        return (
          <View accessibilityRole="list" style={estilos.lista}>
            {veces.map((v) => (
              <View key={v.uuid} style={estilos.vez}>
                <Texto estilo="texto" peso="700">{v.fecha}</Texto>
                {v.series.map((s) => (
                  <Texto key={s.uuid} estilo="dataMedio" tono="secundario">
                    {`${s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg)} × ${s.repeticiones}${s.rir === null ? '' : ` · RIR ${s.rir}`}`}
                  </Texto>
                ))}
              </View>
            ))}
          </View>
        );
      }}
    </ConConsulta>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ lista: { gap: tema.space.s3 }, vez: { gap: tema.space.s05 } });
}
