import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta, Tarjeta } from '../componentes/Tarjeta';
import { TarjetaSesion } from '../componentes/TarjetaSesion';
import { Texto } from '../componentes/Texto';
import { useAjustesApp } from '../plan/ajustesApp';
import { diasPrevistos, useDiasDeSemanaHechos } from '../progreso/historial';
import { useResumenProgreso } from '../progreso/resumen';
import { gruposPrincipales, musculosDelDia } from '../plan/musculos';
import { diaDeLaSemana, diasDesdeHoy, seriesDe } from '../plan/plan';
import { useSincronizacion } from '../registro/sincronizacion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlanParaEntrenar } from './ConPlanParaEntrenar';

const ICONO_ACCESO = 22;
const CHEVRON = 18;
/** Lo que asoma de la tarjeta siguiente: avisa de que se puede deslizar. */
const ASOMA = 32;

const OTRAS_FORMAS = [
  { icono: 'plantillas', titulo: 'Plantillas', detalle: 'Full body, torso-pierna, empuje-tracción-pierna', ruta: '/plantillas' },
  { icono: 'ajustar', titulo: 'Sesión exprés de 30 min', detalle: 'Forja la arma con tus días y tu material', ruta: '/entreno-libre' },
  { icono: 'mas', titulo: 'Entreno libre', detalle: 'Añade ejercicios sobre la marcha', ruta: '/entreno-libre' },
] as const;

const LADO_ICONO = 40;
const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

/** Si hay una sesión en curso en el móvil; se relee al volver a Hoy y tras cada envío. */
function useHaySesionEnCurso(): boolean {
  const { outbox, revision } = useSincronizacion();
  const [hay, setHay] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (!outbox) return undefined;
      let vigente = true;
      outbox.sesionEnCurso().then(
        (s) => vigente && setHay(s !== null),
        // Si la base no responde, el botón dice «Empezar» y la sesión ya explica el fallo al entrar.
        () => undefined,
      );
      return () => {
        vigente = false;
      };
      // `revision` no se lee dentro, pero sube tras cada envío: es la señal para releer.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [outbox, revision]),
  );
  return outbox !== null && hay;
}

/** Lo que falta por subir y lo que el servidor rechazó. Sin registro local (web, Expo Go) no sale nada. */
function EstadoRegistro() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { outbox, contadores, sincronizar, enviando } = useSincronizacion();
  if (!outbox) return null;
  const { pendientes, rechazadas } = contadores;
  const porRevisar = `${plural(rechazadas, 'sesión por revisar', 'sesiones por revisar')}: el servidor no las ha aceptado.`;
  return (
    <>
      {pendientes > 0 ? (
        <View style={estilos.porEnviar}>
          <Texto estilo="nota" tono="secundario">{plural(pendientes, 'sesión por enviar', 'sesiones por enviar')}</Texto>
          <Boton variante="texto" etiqueta="Reintentar ahora" cargando={enviando} etiquetaCargando="Enviando…" onPress={() => void sincronizar()} />
        </View>
      ) : null}
      {rechazadas > 0 ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${porRevisar} Ver sesiones por revisar`} onPress={() => router.push('/sesiones-por-revisar')}>
          <Aviso tipo="aviso" mensaje={`${porRevisar} Toca para revisarlas.`} />
        </Pressable>
      ) : null}
    </>
  );
}

const datosDe = (d: PlanActual['dias'][number]) =>
  [plural(d.ejercicios.length, 'ejercicio', 'ejercicios'), ...(d.segundos ? [`≈ ${Math.round(d.segundos / 60)} min`] : []), `${seriesDe(d)} series`].join(' · ');

/** La sesión de hoy y, deslizando, los días que vienen detrás en el orden del ciclo. */
function Semana({ plan }: { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const enCurso = useHaySesionEnCurso();
  const hechos = useDiasDeSemanaHechos(plan.uuid);
  const { width } = useWindowDimensions();
  const ancho = width - tema.space.s4 * 2 - ASOMA;
  const dias = diasDesdeHoy(plan);
  const preferidos = useAjustesApp().data?.diasPreferidos ?? [];
  const previstos = diasPrevistos(dias.map((d) => d.dia), new Set(hechos.keys()), preferidos, new Date());
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={ancho + tema.space.s3}
      style={estilos.carrusel}
      contentContainerStyle={estilos.tarjetas}
    >
      {dias.map((d, i) => {
        const esHoy = i === 0;
        const hecho = hechos.has(d.dia);
        return (
          <TarjetaSesion
            key={d.dia}
            ancho={ancho}
            insignia={esHoy ? `Hoy · ${diaDeLaSemana(new Date())}` : hecho ? `Hecho · ${hechos.get(d.dia)}` : (previstos.get(d.dia) ?? 'Después')}
            etiqueta={`Día ${d.dia} de ${plan.dias.length}`}
            titulo={d.nombre}
            datos={datosDe(d)}
            musculos={gruposPrincipales(d)}
            cuerpo={musculosDelDia(d)}
            alEmpezar={esHoy ? () => router.push('/sesion') : undefined}
            etiquetaEmpezar={enCurso ? 'Continuar sesión' : 'Empezar sesión'}
            nota={hecho ? '✓ Hecho esta semana' : undefined}
            nombreAccesible={`${esHoy ? 'Hoy' : 'Después'} · Día ${d.dia}: ${d.nombre}${hecho ? ', hecho esta semana' : ''}`}
          />
        );
      })}
    </ScrollView>
  );
}

/** El primer ejercicio de hoy al que el historial ya permite subir la carga; sin historial no se propone nada. */
function ProximoObjetivo({ plan }: { plan: PlanActual }) {
  const [hoy] = diasDesdeHoy(plan);
  useUnidad();
  const e = hoy?.ejercicios.find((x) => x.estado === 'subir_carga' && !x.primeraSesion && x.cargaKg !== undefined);
  if (!e || e.cargaKg === undefined) return null;
  return (
    <Tarjeta>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Próximo objetivo</Texto>
      <Texto estilo="destacado">{`${e.nombre} a ${formatoPeso(e.cargaKg)}`}</Texto>
      <Texto estilo="nota" tono="secundario">{e.motivo}</Texto>
    </Tarjeta>
  );
}

export function Hoy() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const tema = useTheme();
  const estilos = crearEstilos(tema);

  return (
    <Pantalla bordes={['top']} hueco="s25">
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <View style={estilos.titulo}>
        <Texto estilo="pantalla" encabezado>Tu semana</Texto>
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/entreno')} style={estilos.enlace}>
          <Texto estilo="texto" tono="secundario">Ver plan ›</Texto>
        </Pressable>
      </View>
      <ConPlanParaEntrenar>
        {(plan) => (
          <>
            <Semana plan={plan} />
            <ProximoObjetivo plan={plan} />
          </>
        )}
      </ConPlanParaEntrenar>
      <EstadoRegistro />
      <View style={estilos.otras}>
        <Texto estilo="seccion" encabezado>¿Otra forma de entrenar hoy?</Texto>
        <View style={estilos.lista}>
          {OTRAS_FORMAS.map((f, i) => (
            <Pressable
              key={f.titulo}
              accessibilityRole="button"
              accessibilityLabel={`${f.titulo}. ${f.detalle}`}
              onPress={() => router.push(f.ruta)}
              style={({ pressed }) => [estilos.acceso, i > 0 && estilos.separada, pressed && estilos.pulsada]}
            >
              <View style={estilos.icono}>
                <Icono nombre={f.icono} tam={ICONO_ACCESO} />
              </View>
              <View style={estilos.textos}>
                <Texto peso="700">{f.titulo}</Texto>
                <Texto estilo="mini" tono="secundario">{f.detalle}</Texto>
              </View>
              <Icono nombre="chevron" tam={CHEVRON} color={tema.color.onSurfaceVariant} />
            </Pressable>
          ))}
        </View>
      </View>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    porEnviar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    titulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2, marginVertical: -tema.space.s1 },
    enlace: { minHeight: tema.hit.icono, justifyContent: 'center' },
    // El carrusel llega a los bordes de la pantalla para que la tarjeta siguiente asome.
    carrusel: { marginHorizontal: -tema.space.s4 },
    tarjetas: { paddingHorizontal: tema.space.s4, gap: tema.space.s3 },
    otras: { gap: tema.space.s2 },
    lista: { ...estiloTarjeta(tema), overflow: 'hidden' },
    acceso: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.confirm, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s15 },
    separada: { borderTopWidth: tema.border.fino, borderTopColor: tema.color.surfaceVariant },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    icono: { width: LADO_ICONO, height: LADO_ICONO, borderRadius: tema.radius.mini, backgroundColor: tema.color.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
