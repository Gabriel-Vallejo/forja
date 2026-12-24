import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { DolorRepetido, PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { FilaEjercicio } from '../componentes/FilaEjercicio';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { TituloPantalla } from '../componentes/TituloPantalla';
import {
  AVISO_PRIMERA_SESION,
  calidadPlan,
  numeroDeOrden,
  fechaCorta,
  hayPrimeraSesion,
  prescripcion,
  seriesDe,
} from '../plan/plan';
import { AjustarPlan } from '../plan/AjustarPlan';
import { useDiasHechos } from '../progreso/historial';
import { CambiosPlan } from '../plan/CambiosPlan';
import { textoDolorRepetido, useDolorRepetido } from '../plan/dolorRepetido';
import { RegenerarPlan } from '../plan/RegenerarPlan';
import { useCargasSiguientes } from '../registro/sincronizacion';
import { useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

const ICONO_CALIDAD = 13;
const ICONO_DIA = 18;

/** La línea de abajo de la fila: el dolor repetido delante de qué toca, si lo hay. */
const notaDe = (motivo: string | undefined, dolor: DolorRepetido | undefined) =>
  [dolor ? textoDolorRepetido(dolor) : undefined, motivo].filter(Boolean).join('. ') || undefined;

function Plan({ plan }: { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cargas = useCargasSiguientes(plan);
  useUnidad();
  const dolor = useDolorRepetido();
  const [elegido, setElegido] = useState(plan.diaDeHoy);
  const hechos = useDiasHechos(plan.uuid);
  const dia = plan.dias.find((d) => d.dia === elegido) ?? plan.dias[0];
  const optimo = plan.estado === 'optimo';

  const pestanas = plan.dias.map((d) => {
    const sel = d.dia === dia?.dia;
    const hoy = d.dia === plan.diaDeHoy;
    return (
      <Pressable
        key={d.dia}
        accessibilityRole="tab"
        accessibilityLabel={`Día ${d.dia}, ${d.nombre}${hoy ? ', hoy' : ''}${hechos.has(d.dia) ? ', hecho esta semana' : ''}`}
        accessibilityState={{ selected: sel }}
        onPress={() => setElegido(d.dia)}
        style={[estilos.dia, sel && estilos.diaElegido]}
      >
        <View style={estilos.diaTextos}>
          <Texto estilo="mini" tono="secundario">{hechos.has(d.dia) ? `Día ${d.dia} · ✓ hecho` : `Día ${d.dia}`}</Texto>
          <Texto estilo="destacado" tono={sel ? 'principal' : 'secundario'}>{d.nombre}</Texto>
        </View>
        {hoy ? (
          <View style={estilos.hoy}>
            <Texto estilo="micro" color={tema.color.onPrimary}>Hoy</Texto>
          </View>
        ) : null}
        <Icono nombre="chevron" tam={ICONO_DIA} color={sel ? tema.color.primary : tema.color.onSurfaceVariant} />
      </Pressable>
    );
  });

  return (
    <>
      <View style={estilos.resumen}>
        <View style={estilos.calidad}>
          <Icono nombre={optimo ? 'check' : 'info'} tam={ICONO_CALIDAD} color={optimo ? tema.color.success : tema.color.info} />
          <Texto estilo="nota">{calidadPlan(plan.estado)}</Texto>
        </View>
        <Texto estilo="data" tono="secundario">{`${plan.dias.length} días por semana`}</Texto>
      </View>
      <View accessibilityRole="tablist" accessibilityLabel="Días" style={estilos.dias}>
        {pestanas}
      </View>
      <CambiosPlan uuid={plan.uuid} />
      {plan.retirados?.length ? (
        <Aviso tipo="aviso" mensaje={`Con tus limitaciones de ahora no salen: ${plan.retirados.join(', ')}.`} />
      ) : null}
      {dia && hayPrimeraSesion(dia) ? <Aviso tipo="info" mensaje={AVISO_PRIMERA_SESION} /> : null}
      {dia ? (
        <>
          <View style={estilos.cabeceraLista}>
            <Texto estilo="body" peso="700">{`${dia.ejercicios.length} ejercicios`}</Texto>
            <Texto estilo="data" tono="secundario">
              {dia.segundos ? `${seriesDe(dia)} series · ≈ ${Math.round(dia.segundos / 60)} min (estimación)` : `${seriesDe(dia)} series`}
            </Texto>
          </View>
          <View accessibilityRole="list" style={estilos.lista}>
            {dia.ejercicios.map((e, i) => (
              <FilaEjercicio
                key={e.idExterno}
                primera={i === 0}
                numero={numeroDeOrden(i)}
                nombre={e.nombre}
                prescripcion={prescripcion(e, cargas.get(e.idExterno))}
                nota={notaDe(e.primeraSesion ? undefined : e.motivo, dolor.get(e.idExterno))}
                alPulsar={() => router.push({ pathname: '/ejercicio', params: { dia: String(dia.dia), id: e.idExterno } })}
              />
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}

const VISTAS = ['Mi plan', 'Biblioteca', 'Crear rutina'] as const;

export function MiPlan() {
  const router = useRouter();
  return (
    <Pantalla bordes={['top']} hueco="s35">
      <TituloPantalla titulo="Entreno" kanji="鍛" />
      <Segmentado
        etiqueta="Entreno"
        opciones={VISTAS}
        valor="Mi plan"
        alElegir={(v) => v !== 'Mi plan' && router.push(v === 'Biblioteca' ? '/biblioteca' : '/crear-rutina')}
      />
      <ConPlan>
        {(plan) => (
          <>
            <Texto estilo="mini" tono="secundario">{`Tu plan actual · generado el ${fechaCorta(plan.creadoEn)}`}</Texto>
            <Plan plan={plan} />
            {plan.estado === 'manual' ? null : <AjustarPlan />}
            <RegenerarPlan etiqueta="Regenerar mi plan" />
          </>
        )}
      </ConPlan>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    resumen: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    calidad: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tema.space.s15,
      paddingHorizontal: tema.space.s2,
      paddingVertical: tema.space.s075,
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceHigh,
    },
    dias: { gap: tema.space.s2 },
    dia: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.cta, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s2 },
    diaTextos: { flex: 1 },
    diaElegido: { backgroundColor: tema.color.primaryContainer, borderColor: tema.color.primary },
    hoy: { paddingHorizontal: tema.space.s2, paddingVertical: tema.space.s05, borderRadius: tema.radius.hoja, backgroundColor: tema.color.primary },
    cabeceraLista: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    lista: { ...estiloTarjeta(tema), overflow: 'hidden' },
  });
}
