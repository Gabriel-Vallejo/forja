import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { PaginaSesiones } from '../api/esquemas';
import { useLetraGrande } from '../componentes/letraGrande';
import { Aviso } from '../componentes/Aviso';
import { useNombres } from '../progreso/nombres';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { seriesVigentes, sesionesRecientes } from '../progreso/sesionesRecientes';
import { fechaCorta, usePlanActual } from '../plan/plan';
import { cumplimiento } from '../progreso/cumplimiento';
import { formatoCarga, useResumenProgreso } from '../progreso/resumen';
import { useSincronizacion } from '../registro/sincronizacion';
import { useSesion } from '../sesion/sesion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';

export const SIN_HISTORIAL = 'Aún no hay sesiones: las que termines aparecerán aquí cuando se envíen.';
export const CLAVE_HISTORIAL = ['progreso', 'historial'] as const;

type Sesion = PaginaSesiones['sesiones'][number];
type Serie = Sesion['series'][number];

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;
const resumenSerie = (s: Serie) =>
  `${s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg)} × ${s.repeticiones}${s.rir === null ? '' : ` · RIR ${s.rir}`}${s.calentamiento ? ' · calentamiento' : ''}`;

const DIA_MS = 24 * 60 * 60 * 1000;
const SEMANAS = ['Esta semana', 'Semana anterior', 'Antes'] as const;
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const medianoche = (f: Date) => new Date(f.getFullYear(), f.getMonth(), f.getDate()).getTime();

/** En qué grupo cae una fecha (0 esta semana, 1 la anterior, 2 antes), de lunes a domingo. */
export function grupoDeSemana(fecha: string, ahora: Date): 0 | 1 | 2 {
  const lunes = medianoche(ahora) - ((ahora.getDay() + 6) % 7) * DIA_MS;
  const t = Date.parse(fecha);
  // Con medio día de margen: un cambio de hora no mueve la semana.
  if (t >= lunes - DIA_MS / 48) return 0;
  return t >= lunes - 7 * DIA_MS - DIA_MS / 48 ? 1 : 2;
}

/** «Hoy», el día de la semana si es reciente, o la fecha. */
function cuando(fecha: string, grupo: 0 | 1 | 2, ahora: Date): string {
  const dia = new Date(fecha);
  if (medianoche(dia) === medianoche(ahora)) return 'Hoy';
  return grupo === 2 ? fechaCorta(fecha) : (DIAS[dia.getDay()] ?? fechaCorta(fecha));
}

function Tarjeta({ sesion, nombre, titulo, grupo }: { sesion: Sesion; nombre: (id: string) => string; titulo: string; grupo: 0 | 1 | 2 }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [abierta, setAbierta] = useState(false);
  useUnidad();
  const series = seriesVigentes(sesion.series);
  const ejercicios = [...new Set(series.map((s) => s.ejercicio))];
  const trabajo = series.filter((s) => !s.calentamiento).length;
  const resumen = `${plural(trabajo, 'serie', 'series')}, ${plural(ejercicios.length, 'ejercicio', 'ejercicios')}`;
  const fecha = fechaCorta(sesion.realizadaEn);

  return (
    <View style={[estilos.tarjeta, grupo === 0 && estilos.reciente]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${fecha}: ${resumen}`}
        accessibilityState={{ expanded: abierta }}
        onPress={() => setAbierta(!abierta)}
        style={estilos.cabecera}
      >
        <View style={estilos.textos}>
          <Texto estilo="body" peso="700">{titulo}</Texto>
          <Texto estilo="mini" tono="secundario">{`${cuando(sesion.realizadaEn, grupo, new Date())} · ${plural(trabajo, 'serie', 'series')}`}</Texto>
        </View>
        <Texto estilo="nota">Completada</Texto>
      </Pressable>
      {abierta
        ? ejercicios.map((id) => (
            <View key={id} style={estilos.ejercicio}>
              <Texto estilo="texto" peso="700">{nombre(id)}</Texto>
              {series.filter((s) => s.ejercicio === id).map((s) => (
                <Texto key={s.uuid} estilo="dataMedio" tono="secundario">{resumenSerie(s)}</Texto>
              ))}
            </View>
          ))
        : null}
    </View>
  );
}

/** Las cifras de arriba, de todo lo que has registrado (las del resumen del progreso). */
function Actividad() {
  const estilos = crearEstilos(useTheme());
  const r = useResumenProgreso().data;
  const enFilas = useLetraGrande();
  if (!r || r.sesiones === 0) return null;
  const carga = formatoCarga(r.kgMovidos);
  const hecho = cumplimiento(r);
  const cifras = [
    { valor: String(r.sesiones), texto: r.sesiones === 1 ? 'sesión' : 'sesiones' },
    { valor: `${carga.valor}\u00A0${carga.unidad}`, texto: carga.unidad === 't' ? 'movidas' : 'movidos' },
    ...(hecho ? [{ valor: `${Math.round((100 * hecho.hechos) / hecho.previstos)}\u00A0%`, texto: 'cumplimiento' }] : []),
  ];
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Tu actividad</Texto>
      <View style={estilos.actividad}>
        <Texto estilo="etiquetaEstrecha">Desde que empezaste</Texto>
        <View style={[estilos.cifras, enFilas && estilos.apiladas]}>
          {cifras.map((c) => (
            <View key={c.texto} accessible accessibilityLabel={`${c.valor} ${c.texto}`} style={enFilas ? estilos.cifraEnFila : estilos.cifra}>
              <Texto estilo="cifraPequena">{c.valor}</Texto>
              <Texto estilo="mini" tono="secundario">{c.texto}</Texto>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}

/** Lo que aún está solo en el móvil: lo que falta por enviar y lo que el servidor no ha aceptado. */
function Pendiente() {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const { outbox, contadores, sincronizar } = useSincronizacion();
  if (!outbox || contadores.pendientes + contadores.rechazadas === 0) return null;
  const filas = [
    { cuantas: contadores.rechazadas, titulo: 'Sesión por revisar', detalle: 'El servidor no la ha aceptado', accion: 'Revisar', alPulsar: () => router.push('/sesiones-por-revisar') },
    { cuantas: contadores.pendientes, titulo: 'Sesión sin sincronizar', detalle: 'Guardada en este dispositivo', accion: 'Enviar', alPulsar: () => void sincronizar() },
  ].filter((f) => f.cuantas > 0);
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Pendiente de revisar</Texto>
      {filas.map((f) => (
        <Pressable key={f.titulo} accessibilityRole="button" accessibilityLabel={`${f.titulo}: ${f.cuantas}. ${f.accion}`} onPress={f.alPulsar} style={[estilos.tarjeta, estilos.reciente, estilos.cabecera]}>
          <View style={estilos.textos}>
            <Texto estilo="body" peso="700">{f.titulo}</Texto>
            <Texto estilo="mini" tono="secundario">{f.cuantas > 1 ? `${f.detalle} · ${f.cuantas}` : f.detalle}</Texto>
          </View>
          <Texto estilo="nota">{f.accion}</Texto>
        </Pressable>
      ))}
    </>
  );
}

/** Sesiones ya enviadas, de la más reciente a la más antigua, y al final lo que sigue solo en el móvil. */
export function Historial() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const plan = usePlanActual().data;
  const estilos = crearEstilos(useTheme());
  const { api } = useSesion();
  const nombre = useNombres();
  const consulta = useInfiniteQuery({
    queryKey: CLAVE_HISTORIAL,
    queryFn: ({ pageParam }) => sesionesRecientes(api, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (ultima) => (ultima.pagina > 0 ? ultima.pagina - 1 : undefined),
  });
  const sesiones = consulta.data?.pages.flatMap((p) => p.sesiones);

  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="progreso" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Historial de sesiones</Texto>
      <Actividad />
      {consulta.isPending ? <Texto tono="secundario">Cargando tu historial…</Texto> : null}
      {consulta.isError ? (
        <>
          <Aviso tipo="error" mensaje={mensajeDeError(consulta.error)} />
          <Boton variante="secundario" etiqueta="Reintentar" onPress={() => consulta.refetch()} />
        </>
      ) : null}
      {sesiones?.length === 0 ? <EstadoVacio mensaje={SIN_HISTORIAL} /> : null}
      {SEMANAS.map((rotulo, grupo) => {
        const suyas = (sesiones ?? []).filter((x) => grupoDeSemana(x.realizadaEn, new Date()) === grupo);
        if (suyas.length === 0) return null;
        return (
          <View key={rotulo} style={estilos.grupo}>
            <Texto estilo="etiquetaEstrecha" tono="secundario">{rotulo}</Texto>
            {suyas.map((x) => {
              // El nombre del día solo se sabe si la sesión es del plan que tienes ahora.
              const dia = plan && x.planVersion === plan.uuid ? plan.dias.find((d) => d.dia === x.diaPlan) : undefined;
              const titulo = dia ? `${dia.nombre} · Día ${dia.dia}` : x.diaPlan === null ? 'Entreno libre' : `Día ${x.diaPlan}`;
              return <Tarjeta key={x.uuid} sesion={x} nombre={nombre} titulo={titulo} grupo={grupo as 0 | 1 | 2} />;
            })}
          </View>
        );
      })}
      {consulta.hasNextPage ? (
        <Boton variante="secundario" etiqueta="Ver más sesiones" cargando={consulta.isFetchingNextPage} etiquetaCargando="Cargando…" onPress={() => void consulta.fetchNextPage()} />
      ) : null}
      <Pendiente />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { gap: tema.space.s25, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s2, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    cabecera: { minHeight: tema.hit.cta, flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    reciente: { borderLeftWidth: tema.border.foco, borderLeftColor: tema.color.primary },
    textos: { flex: 1, gap: tema.space.s05 },
    grupo: { gap: tema.space.s2 },
    actividad: { gap: tema.space.s25, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surfaceHigh },
    cifras: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s3 },
    cifra: { flexGrow: 1, gap: tema.space.s05 },
    apiladas: { flexDirection: 'column', flexWrap: 'nowrap', gap: tema.space.s2 },
    cifraEnFila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: tema.space.s2 },
    ejercicio: { gap: tema.space.s05 },
  });
}
