import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { serieE1rm } from '../progreso/historial';
import { LineaE1rm, textoE1rm } from '../progreso/LineaE1rm';
import { useResumenProgreso } from '../progreso/resumen';
import { useUltimasSesiones } from '../progreso/ultimasSesiones';
import type { Marca } from '../rango/rangos';
import { useCifrasEnFilas } from '../componentes/letraGrande';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Cabecera } from '../componentes/Cabecera';
import { ConConsulta } from '../componentes/ConConsulta';
import { EstadoVacio } from '../componentes/EstadoVacio';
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
  // En estrecho, o con la letra grande, la cifra va debajo: al lado partía el nombre del ejercicio.
  const enFilas = useCifrasEnFilas();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const unidad = useUnidad();
  const sesiones = useUltimasSesiones().data ?? [];
  const [elegida, setElegida] = useState<string>();
  if (marcas.length === 0) return <EstadoVacio mensaje={SIN_MARCAS} />;
  const ordenadas = [...marcas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const conPuntos = ordenadas.map((m) => ({ m, puntos: serieE1rm(sesiones, m.idExterno) }));
  // La gráfica enseña la elegida o, sin elegir, la primera que tenga evolución.
  const vista = conPuntos.find((x) => x.m.idExterno === elegida) ?? conPuntos.find((x) => x.puntos.length > 1);
  return (
    <>
      {vista && vista.puntos.length > 1 ? (
        <>
          <Texto estilo="etiquetaEstrecha" tono="secundario">Tus mejores series</Texto>
          <Texto estilo="nota" peso="700">Evolución por ejercicio</Texto>
          <View style={estilos.grafica}>
            <View style={[estilos.cabecera, enFilas && estilos.apilada]}>
              <View style={enFilas ? estilos.textosApilados : estilos.textos}>
                <Texto estilo="body" peso="700">{vista.m.nombre}</Texto>
                <Texto estilo="dataMini" tono="secundario">{`${serie(vista.m)} reps`}</Texto>
              </View>
              <View style={enFilas ? undefined : estilos.maximo}>
                <Texto estilo="dataMedio">{estimado(vista.m, unidad) ?? '—'}</Texto>
                <Texto estilo="mini" tono="secundario">1RM estimado</Texto>
              </View>
            </View>
            <LineaE1rm puntos={vista.puntos} unidad={unidad} grande />
            <Texto estilo="mini" tono="secundario">Evolución calculada con Epley a partir de tus series.</Texto>
          </View>
        </>
      ) : null}
      <Texto estilo="etiquetaEstrecha" tono="secundario">Marcas registradas</Texto>
      <View accessibilityRole="list" style={estilos.lista}>
        {conPuntos.map(({ m, puntos }) => {
          const maximo = estimado(m, unidad);
          const linea = textoE1rm(puntos, unidad);
          return (
            <Pressable
              key={m.idExterno}
              accessibilityRole="button"
              accessibilityLabel={`${m.nombre}: ${serie(m)}${maximo ? `, máximo estimado ${maximo}` : ''}${linea ? `. ${linea}` : ''}`}
              onPress={() => setElegida(m.idExterno)}
              style={[estilos.fila, enFilas && estilos.apilada]}
            >
              <View style={enFilas ? estilos.textosApilados : estilos.textos}>
                <Texto estilo="texto" peso="700">{m.nombre}</Texto>
                <Texto estilo="dataMini" tono="secundario">{`${serie(m)} · mejor serie`}</Texto>
              </View>
              {maximo ? <Texto estilo="dataMedio">{maximo}</Texto> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={estilos.nota}>
        <Texto estilo="nota" peso="700">El 1RM se estima con Epley.</Texto>
        <Texto estilo="mini" tono="secundario">No es un máximo medido; pierde precisión cuantas más repeticiones tenga la serie.</Texto>
      </View>
    </>
  );
}

/** La mejor serie de cada ejercicio registrado (`GET /progreso/marcas`). */
export function Marcas() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: CLAVE_MARCAS, queryFn: () => api.marcas() });
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="progreso" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Marcas</Texto>
      <ConConsulta consulta={consulta} cargando="Cargando tus marcas…">
        {(marcas) => <Lista marcas={marcas} />}
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    grafica: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.surfaceVariant, backgroundColor: tema.color.surface },
    lista: { gap: tema.space.s2 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.cta, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    cabecera: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    textos: { flex: 1, gap: tema.space.s05 },
    maximo: { alignItems: 'flex-end' },
    apilada: { flexDirection: 'column', alignItems: 'flex-start', gap: tema.space.s1 },
    textosApilados: { alignSelf: 'stretch', gap: tema.space.s05 },
    nota: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
  });
}
