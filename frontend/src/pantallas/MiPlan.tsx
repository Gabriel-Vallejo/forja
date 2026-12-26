import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { DolorRepetido, ObjetivoEjercicio, PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { FilaEjercicio } from '../componentes/FilaEjercicio';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { anchoDePalabraMasLarga } from '../componentes/anchoPalabra';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import {
  AVISO_PRIMERA_SESION,
  calidadPlan,
  numeroDeOrden,
  hayPrimeraSesion,
  prescripcion,
  seriesDe,
  diasDesdeHoy,
} from '../plan/plan';
import { tieneHombros, useConCabezas } from '../plan/cabezas';
import { esMaterialCompleto, resumenDiasYMinutos, usePerfilEntreno } from '../plan/ajustes';
import { AjustarPlan } from '../plan/AjustarPlan';
import { useAjustesApp } from '../plan/ajustesApp';
import { diasPrevistos, semanaDelPlan, useDiasDeSemanaHechos } from '../progreso/historial';
import { usePorQue } from '../plan/porQue';
import { AvisosDelPlan, CambiosDeSeguridad } from '../plan/CambiosPlan';
import { textoDolorRepetido, useDolorRepetido } from '../plan/dolorRepetido';
import { RegenerarPlan } from '../plan/RegenerarPlan';
import { useCargasSiguientes } from '../registro/sincronizacion';
import { useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

const ICONO_CALIDAD = 13;
const ICONO_RESUMEN = 16;
/** Con más días que estos, la fila de tarjetas se desliza. */
const ANCHO_DIA = 88;
/** Relleno y borde de una pestaña, a los dos lados, y la separación entre ellas. */
const MARCO_DIA = 19;
const HUECO_DIAS = 6;
const TAM_NOMBRE_DIA = 18;

/** El ancho mínimo de cada pestaña para que su nombre no parta ninguna palabra. */
export const anchosDePestanas = (nombres: readonly string[], fontScale: number): number[] =>
  nombres.map((n) => Math.max(ANCHO_DIA, anchoDePalabraMasLarga(n, TAM_NOMBRE_DIA * fontScale) + MARCO_DIA));

export const caben = (anchos: readonly number[], disponible: number): boolean =>
  anchos.reduce((t, a) => t + a, 0) + HUECO_DIAS * (anchos.length - 1) <= disponible;

/** La fila dice por qué está el ejercicio, con su nivel; sin razones (o sin red), qué toca. */
function Fila({ plan, dia, e, musculos, indice, cargaSiguiente, dolor }: { musculos: ObjetivoEjercicio['musculos']; plan: string; dia: number; e: ObjetivoEjercicio; indice: number; cargaSiguiente: number | undefined; dolor: DolorRepetido | undefined }) {
  const router = useRouter();
  const razon = usePorQue(plan, dia, e.idExterno).data?.porQue[0];
  return (
    <FilaEjercicio
      id={e.idExterno}
      musculos={musculos}
      numero={numeroDeOrden(indice)}
      nombre={e.nombre}
      prescripcion={prescripcion(e, cargaSiguiente)}
      nota={notaDe(razon?.texto ?? (e.primeraSesion ? undefined : e.motivo), dolor)}
      nivel={razon?.nivel}
      alPulsar={() => router.push({ pathname: '/ejercicio', params: { dia: String(dia), id: e.idExterno } })}
    />
  );
}

/** La línea de abajo de la fila: el dolor repetido delante de qué toca, si lo hay. */
const notaDe = (motivo: string | undefined, dolor: DolorRepetido | undefined) =>
  [dolor ? textoDolorRepetido(dolor) : undefined, motivo].filter(Boolean).join('. ') || undefined;

function Plan({ plan }: { plan: PlanActual }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cargas = useCargasSiguientes(plan);
  useUnidad();
  const conCabezas = useConCabezas(plan.dias.some((d) => d.ejercicios.some((x) => tieneHombros(x.musculos))));
  const dolor = useDolorRepetido();
  const [elegido, setElegido] = useState(plan.diaDeHoy);
  const hechos = useDiasDeSemanaHechos(plan.uuid);
  const preferidos = useAjustesApp().data?.diasPreferidos ?? [];
  const previstos = diasPrevistos(diasDesdeHoy(plan).map((d) => d.dia), new Set(hechos.keys()), preferidos, new Date());
  const dia = plan.dias.find((d) => d.dia === elegido) ?? plan.dias[0];
  const { width, fontScale } = useWindowDimensions();
  const optimo = plan.estado === 'optimo';

  const perfil = usePerfilEntreno().data;
  // Un plan a mano no sale de tus ajustes: solo se sabe cuántos días tiene.
  const resumen =
    perfil && plan.estado !== 'manual'
      ? `${resumenDiasYMinutos(perfil)} · ${esMaterialCompleto(perfil.material) ? 'gimnasio completo' : `${perfil.material.length} tipos de material`}`
      : `${plan.dias.length} días por semana`;

  // Cada pestaña mide al menos su palabra más larga; si así no caben en la pantalla, la fila se desliza.
  const anchos = anchosDePestanas(plan.dias.map((d) => d.nombre), fontScale);
  const deslizar = !caben(anchos, width - 2 * tema.space.s4);
  const pestanas = plan.dias.map((d, i) => {
    const sel = d.dia === dia?.dia;
    const hoy = d.dia === plan.diaDeHoy;
    const hecho = hechos.has(d.dia);
    // Sin días preferidos, los que vienen no llevan fecha: no se inventa.
    const fecha = hecho ? hechos.get(d.dia) : previstos.get(d.dia);
    const cuando = hoy ? ' · hoy' : fecha ? ` · ${fecha}` : '';
    return (
      <Pressable
        key={d.dia}
        accessibilityRole="tab"
        accessibilityLabel={`Día ${d.dia}, ${d.nombre}${hoy ? ', hoy' : ''}${hecho ? ', hecho esta semana' : ''}`}
        accessibilityState={{ selected: sel }}
        onPress={() => setElegido(d.dia)}
        style={[estilos.dia, { minWidth: anchos[i] }, deslizar && estilos.diaSuelto, sel && estilos.diaElegido]}
      >
        <Texto estilo="etiquetaDia" color={hoy ? tema.color.primary : tema.color.onSurfaceVariant}>
          {`Día ${d.dia}${cuando}`}
        </Texto>
        <Texto estilo="destacado" tono={sel ? 'principal' : 'secundario'}>{d.nombre}</Texto>
      </Pressable>
    );
  });

  return (
    <>
      <View style={estilos.resumen}>
        <Icono nombre="calendario" tam={ICONO_RESUMEN} color={tema.color.onSurfaceVariant} />
        <Texto estilo="dataMini" tono="secundario" estiloExtra={estilos.resumenDatos}>{resumen}</Texto>
      </View>
      {!deslizar ? (
        <View accessibilityRole="tablist" accessibilityLabel="Días" style={estilos.dias}>{pestanas}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel="Días" contentContainerStyle={estilos.dias}>
          {pestanas}
        </ScrollView>
      )}
      <CambiosDeSeguridad plan={plan} />
      {plan.retirados?.length ? (
        <Aviso tipo="aviso" mensaje={`Con tus limitaciones de ahora no salen: ${plan.retirados.join(', ')}.`} />
      ) : null}
      {dia ? (
        <>
          <View style={estilos.cabeceraLista}>
            <Texto estilo="body" peso="700">{`${dia.ejercicios.length} ejercicios`}</Texto>
            <Texto estilo="data" tono="secundario">
              {dia.segundos ? `${seriesDe(dia)} series · ≈ ${Math.round(dia.segundos / 60)} min` : `${seriesDe(dia)} series`}
            </Texto>
          </View>
          <View accessibilityRole="list" style={estilos.lista}>
            {dia.ejercicios.map((e, i) => (
              <Fila key={e.idExterno} plan={plan.uuid} dia={dia.dia} e={e} musculos={conCabezas(e.idExterno, e.musculos)} indice={i} cargaSiguiente={cargas.get(e.idExterno)} dolor={dolor.get(e.idExterno)} />
            ))}
          </View>
        </>
      ) : null}
      <AvisosDelPlan plan={plan} extra={dia && hayPrimeraSesion(dia) ? AVISO_PRIMERA_SESION : undefined} />
      <View style={estilos.calidad}>
        <Icono nombre={optimo ? 'check' : 'info'} tam={ICONO_CALIDAD} color={optimo ? tema.color.success : tema.color.info} />
        <Texto estilo="nota">{calidadPlan(plan.estado)}</Texto>
      </View>
    </>
  );
}

export function MiPlan() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Pantalla bordes={['top']} hueco="s25">
      <ConPlan>
        {(plan) => (
          <>
            <View>
              <View style={estilos.vuelta}>
                <BotonIcono icono="atras" etiqueta="Volver a Hoy" onPress={() => router.navigate('/hoy')} />
                <Texto estilo="dataMini" tono="secundario" estiloExtra={estilos.version}>{`Semana ${semanaDelPlan(plan.creadoEn, new Date())}${plan.version ? ` · Plan v${plan.version}` : ''}`}</Texto>
              </View>
              <View style={estilos.cabecera}>
                <View style={estilos.titulos}>
                  <Texto estilo="title" encabezado>Mi plan</Texto>
                </View>
                <Boton variante="secundario" icono="cambiar" etiqueta="Cambiar" onPress={() => router.push('/crear-rutina')} />
              </View>
            </View>
            <Plan plan={plan} />
            {plan.estado === 'manual' ? null : <AjustarPlan />}
            <RegenerarPlan etiqueta="Regenerar mi plan" />
          </>
        )}
      </ConPlan>
      <FilaEnlace icono="documento" etiqueta="Biblioteca de ejercicios" alPulsar={() => router.push('/biblioteca')} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    // «Cambiar» baja de línea antes que estrechar el título hasta partirlo.
    cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    vuelta: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    titulos: { flexGrow: 1 },
    // Ocupa lo que queda junto a la flecha y, si no cabe, sigue debajo en vez de salirse.
    version: { flex: 1 },
    resumen: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s2 },
    resumenDatos: { flex: 1 },
    calidad: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: tema.space.s15,
      paddingHorizontal: tema.space.s2,
      paddingVertical: tema.space.s075,
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceHigh,
    },
    dias: { flexDirection: 'row', flexGrow: 1, gap: tema.space.s15 },
    dia: { ...estiloTarjeta(tema), flexGrow: 1, flexBasis: 0, justifyContent: 'space-between', gap: tema.space.s2, padding: tema.space.s2 },
    diaSuelto: { flexBasis: 'auto' },
    diaElegido: { backgroundColor: tema.destaque.fondo, borderColor: tema.color.primary },
    cabeceraLista: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: tema.space.s2 },
    lista: { gap: tema.space.s2 },
  });
}
