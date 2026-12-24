import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';

import { serieE1rm } from '../progreso/historial';
import { LineaE1rm, textoE1rm } from '../progreso/LineaE1rm';
import { useUltimasSesiones } from '../progreso/ultimasSesiones';
import type { Marca } from '../rango/rangos';
import { ConConsulta } from '../componentes/ConConsulta';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { CLAVE_MARCAS } from '../rango/consultas';
import { useSesion } from '../sesion/sesion';
import { aUnidad, formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';

export const SIN_MARCAS = 'Aún no hay marcas: registra series en una sesión y aparecerán aquí.';

const serie = (m: Marca) => `${m.pesoKg === 0 ? 'tu peso' : formatoPeso(m.pesoKg)} × ${m.repeticiones}`;
/** Sin lastre no hay máximo que estimar. */
const estimado = (m: Marca, unidad: string) => (m.pesoKg === 0 ? null : `${Math.round(aUnidad(m.e1rmKg))} ${unidad}`);

function Lista({ marcas }: { marcas: readonly Marca[] }) {
  const estilos = crearEstilos(useTheme());
  const unidad = useUnidad();
  const sesiones = useUltimasSesiones().data ?? [];
  if (marcas.length === 0) return <EstadoVacio mensaje={SIN_MARCAS} />;
  const ordenadas = [...marcas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <>
      <View accessibilityRole="list" style={estilos.lista}>
        {ordenadas.map((m, i) => {
          const maximo = estimado(m, unidad);
          const puntos = serieE1rm(sesiones, m.idExterno);
          const linea = textoE1rm(puntos, unidad);
          return (
            <View
              key={m.idExterno}
              accessible
              accessibilityLabel={`${m.nombre}: ${serie(m)}${maximo ? `, máximo estimado ${maximo}` : ''}${linea ? `. ${linea}` : ''}`}
              style={[estilos.fila, i > 0 && estilos.separada]}
            >
              <View style={estilos.cabecera}>
                <View style={estilos.textos}>
                  <Texto estilo="body" peso="700">{m.nombre}</Texto>
                  <Texto estilo="dataMedio" tono="secundario">{serie(m)}</Texto>
                </View>
                {maximo ? (
                  <View style={estilos.maximo}>
                    <Texto estilo="dataMedio">{maximo}</Texto>
                    <Texto estilo="mini" tono="secundario">1RM estimado</Texto>
                  </View>
                ) : null}
              </View>
              <LineaE1rm puntos={puntos} unidad={unidad} />
            </View>
          );
        })}
      </View>
      <Texto estilo="mini" tono="secundario">
        El 1RM se estima con la fórmula de Epley a partir de tu mejor serie. No es un máximo medido y falla más cuantas más repeticiones tenga la serie.
      </Texto>
    </>
  );
}

/** La mejor serie de cada ejercicio registrado (`GET /progreso/marcas`). */
export function Marcas() {
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: CLAVE_MARCAS, queryFn: () => api.marcas() });
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Marcas" />
      <ConConsulta consulta={consulta} cargando="Cargando tus marcas…">
        {(marcas) => <Lista marcas={marcas} />}
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    lista: { borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    fila: { justifyContent: 'center', gap: tema.space.s2, minHeight: tema.hit.cta, padding: tema.space.s35 },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    separada: { borderTopWidth: tema.border.fino, borderTopColor: tema.color.surfaceVariant },
    textos: { flex: 1, gap: tema.space.s05 },
    maximo: { alignItems: 'flex-end' },
  });
}
