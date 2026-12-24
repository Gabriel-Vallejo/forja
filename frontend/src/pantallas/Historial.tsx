import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { PaginaSesiones } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { fechaCorta, kilos, usePlanActual } from '../plan/plan';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_HISTORIAL = 'Aún no hay sesiones: las que termines aparecerán aquí cuando se envíen.';
export const CLAVE_HISTORIAL = ['progreso', 'historial'] as const;

type Sesion = PaginaSesiones['sesiones'][number];
type Serie = Sesion['series'][number];

/** Lo que cuenta: ni las anuladas ni las que otra serie corrige. */
function validas(series: readonly Serie[]) {
  const corregidas = new Set(series.map((s) => s.corrigeA).filter(Boolean));
  return series.filter((s) => !s.anulada && !corregidas.has(s.uuid)).sort((a, b) => a.orden - b.orden);
}

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;
const resumenSerie = (s: Serie) =>
  `${s.pesoKg === 0 ? 'tu peso' : `${kilos(s.pesoKg)} kg`} × ${s.repeticiones}${s.rir === null ? '' : ` · RIR ${s.rir}`}${s.calentamiento ? ' · calentamiento' : ''}`;

function Tarjeta({ sesion, nombre }: { sesion: Sesion; nombre: (id: string) => string }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [abierta, setAbierta] = useState(false);
  const series = validas(sesion.series);
  const ejercicios = [...new Set(series.map((s) => s.ejercicio))];
  const trabajo = series.filter((s) => !s.calentamiento).length;
  const resumen = `${plural(trabajo, 'serie', 'series')}, ${plural(ejercicios.length, 'ejercicio', 'ejercicios')}`;
  const fecha = fechaCorta(sesion.realizadaEn);

  return (
    <View style={estilos.tarjeta}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${fecha}: ${resumen}`}
        accessibilityState={{ expanded: abierta }}
        onPress={() => setAbierta(!abierta)}
        style={estilos.cabecera}
      >
        <Texto estilo="body" peso="700">{fecha}</Texto>
        <Texto estilo="dataMedio" tono="secundario">{resumen}</Texto>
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

/** Nombre de cada ejercicio por el plan actual; si no, su código sin guiones bajos. */
function useNombres() {
  const plan = usePlanActual();
  const conocidos = new Map(plan.data?.dias.flatMap((d) => d.ejercicios).map((e) => [e.idExterno, e.nombre]));
  return (id: string) => conocidos.get(id) ?? id.replace(/_/g, ' ');
}

/** Sesiones ya enviadas, de la más reciente a la más antigua. Las que faltan por enviar salen en Hoy. */
export function Historial() {
  const { api } = useSesion();
  const nombre = useNombres();
  const consulta = useInfiniteQuery({
    queryKey: CLAVE_HISTORIAL,
    queryFn: ({ pageParam }) => api.sesiones(pageParam),
    initialPageParam: 0,
    getNextPageParam: (ultima, paginas) => {
      const leidas = paginas.reduce((n, p) => n + p.sesiones.length, 0);
      return ultima.sesiones.length > 0 && leidas < ultima.total ? paginas.length : undefined;
    },
  });
  const sesiones = consulta.data?.pages.flatMap((p) => p.sesiones);

  return (
    <Pantalla hueco="s3">
      <EncabezadoAtras titulo="Historial" />
      {consulta.isPending ? <Texto tono="secundario">Cargando tu historial…</Texto> : null}
      {consulta.isError ? (
        <>
          <Aviso tipo="error" mensaje={mensajeDeError(consulta.error)} />
          <Boton variante="secundario" etiqueta="Reintentar" onPress={() => consulta.refetch()} />
        </>
      ) : null}
      {sesiones?.length === 0 ? <Texto tono="secundario">{SIN_HISTORIAL}</Texto> : null}
      {sesiones?.map((s) => <Tarjeta key={s.uuid} sesion={s} nombre={nombre} />)}
      {consulta.hasNextPage ? (
        <Boton variante="secundario" etiqueta="Ver más sesiones" cargando={consulta.isFetchingNextPage} etiquetaCargando="Cargando…" onPress={() => void consulta.fetchNextPage()} />
      ) : null}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { gap: tema.space.s25, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s2, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    cabecera: { minHeight: tema.hit.min, justifyContent: 'center', gap: tema.space.s05 },
    ejercicio: { gap: tema.space.s05 },
  });
}
