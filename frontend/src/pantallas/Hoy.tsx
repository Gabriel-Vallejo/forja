import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { CuerpoDoble } from '../componentes/CuerpoDoble';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta, Tarjeta } from '../componentes/Tarjeta';
import { TarjetaSesion } from '../componentes/TarjetaSesion';
import { Texto } from '../componentes/Texto';
import { TituloPantalla } from '../componentes/TituloPantalla';
import { useResumenProgreso } from '../progreso/resumen';
import { gruposPrincipales, musculosDelDia } from '../plan/musculos';
import { diaDeLaSemana, diasDesdeHoy, seriesDe } from '../plan/plan';
import { useSincronizacion } from '../registro/sincronizacion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlanParaEntrenar } from './ConPlanParaEntrenar';

const ICONO_ACCESO = 24;
const ANCHO_CUERPO_DIA = 32;
const LADO_CASILLA = 18;
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const OTRAS_FORMAS = [
  { icono: 'plantillas', titulo: 'Plantillas', detalle: 'Repartos ya montados con tu material', ruta: '/plantillas' },
  { icono: 'ajustar', titulo: 'Crear rutina', detalle: 'Forja la arma y la ves antes de aplicarla', ruta: '/crear-rutina' },
  { icono: 'ajustar', titulo: 'Desde cero', detalle: 'Tú eliges días, ejercicios y series', ruta: '/plan-manual' },
  { icono: 'mas', titulo: 'Entreno libre', detalle: 'Tus ejercicios, o una exprés de 30 min', ruta: '/entreno-libre' },
] as const;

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

const datosDe = (d: PlanActual['dias'][number]) => {
  const base = `${plural(d.ejercicios.length, 'ejercicio', 'ejercicios')} · ${seriesDe(d)} series`;
  return d.segundos ? `${base} · ≈ ${Math.round(d.segundos / 60)} min (estimación)` : base;
};

function SesionDeHoy({ plan }: { plan: PlanActual }) {
  const router = useRouter();
  const enCurso = useHaySesionEnCurso();
  const [hoy] = diasDesdeHoy(plan);
  if (!hoy) return null;
  return (
    <TarjetaSesion
      etiqueta={`Día ${hoy.dia} de ${plan.dias.length}`}
      titulo={hoy.nombre}
      datos={[
        { icono: 'entreno', texto: plural(hoy.ejercicios.length, 'ejercicio', 'ejercicios') },
        { icono: 'documento', texto: `${seriesDe(hoy)} series` },
        ...(hoy.segundos ? [{ icono: 'reloj' as const, texto: `≈ ${Math.round(hoy.segundos / 60)} min (estimación)` }] : []),
      ]}
      musculos={gruposPrincipales(hoy)}
      cuerpo={musculosDelDia(hoy)}
      alEmpezar={() => router.push('/sesion')}
      etiquetaEmpezar={enCurso ? 'Continuar sesión' : 'Empezar sesión'}
    />
  );
}

/** Los días que vienen detrás del de hoy, en el orden del ciclo. */
function Semana({ plan }: { plan: PlanActual }) {
  const estilos = crearEstilos(useTheme());
  const despues = diasDesdeHoy(plan).slice(1);
  if (despues.length === 0) return null;
  return (
    <View style={estilos.otras}>
      <Texto estilo="seccion" encabezado>Tu semana</Texto>
      {despues.map((d) => (
        <Tarjeta key={d.dia} accessible accessibilityLabel={`Después · Día ${d.dia}: ${d.nombre}`} estiloExtra={estilos.dia}>
          <View style={estilos.textos}>
            <Texto estilo="mini" tono="secundario">{`Después · Día ${d.dia}`}</Texto>
            <Texto estilo="destacado">{d.nombre}</Texto>
            <Texto estilo="dataMini" tono="secundario">{datosDe(d)}</Texto>
            <Texto estilo="mini" tono="secundario">{gruposPrincipales(d).join(' · ')}</Texto>
          </View>
          <CuerpoDoble musculos={musculosDelDia(d)} ancho={ANCHO_CUERPO_DIA} />
        </Tarjeta>
      ))}
    </View>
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

/** Racha en semanas y el objetivo de entrenos de esta, con una casilla por entreno. */
function Racha({ semanas, hechos, objetivo }: { semanas: number; hechos: number; objetivo: number }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Tarjeta>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Racha semanal</Texto>
      <View style={estilos.racha}>
        <Icono nombre="fuego" color={tema.color.primary} />
        <Texto estilo="cifraPequena">{plural(semanas, 'semana', 'semanas')}</Texto>
      </View>
      <View style={estilos.casillas} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: objetivo }, (_, i) => (
          <View key={i} style={[estilos.casilla, i < hechos && estilos.casillaHecha]} />
        ))}
      </View>
      <Texto estilo="nota" tono="secundario">{`${hechos} de ${objetivo} entrenos esta semana. Los días de descanso no rompen la racha.`}</Texto>
    </Tarjeta>
  );
}

const fechaLarga = (f: Date) => {
  const dia = diaDeLaSemana(f);
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${f.getDate()} de ${MESES_LARGOS[f.getMonth()]}`;
};

export function Hoy() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const tema = useTheme();
  const estilos = crearEstilos(tema);

  return (
    <Pantalla bordes={['top']} hueco="s4">
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <View>
        <TituloPantalla
          titulo="Hoy"
          kanji="今"
          derecha={
            <Pressable accessibilityRole="link" onPress={() => router.navigate('/entreno')} style={estilos.enlace}>
              <Texto estilo="texto" tono="secundario">Ver plan ›</Texto>
            </Pressable>
          }
        />
        <Texto estilo="nota" tono="secundario">{fechaLarga(new Date())}</Texto>
      </View>
      <ConPlanParaEntrenar>
        {(plan) => (
          <>
            <SesionDeHoy plan={plan} />
            {resumen.data ? (
              <Racha semanas={resumen.data.semanasDeRacha} hechos={resumen.data.hechosEstaSemana} objetivo={resumen.data.objetivoSemanal} />
            ) : null}
            <ProximoObjetivo plan={plan} />
            <Semana plan={plan} />
          </>
        )}
      </ConPlanParaEntrenar>
      <EstadoRegistro />
      <View style={estilos.otras}>
        <Texto estilo="seccion" encabezado>¿Otra forma de entrenar?</Texto>
        <View style={estilos.rejilla}>
          {OTRAS_FORMAS.map((f) => (
            <Pressable
              key={f.titulo}
              accessibilityRole="button"
              accessibilityLabel={`${f.titulo}. ${f.detalle}`}
              onPress={() => router.push(f.ruta)}
              style={({ pressed }) => [estilos.acceso, pressed && estilos.pulsada]}
            >
              <Icono nombre={f.icono} tam={ICONO_ACCESO} color={tema.color.primary} />
              <Texto estilo="body" peso="700">{f.titulo}</Texto>
              <Texto estilo="mini" tono="secundario">{f.detalle}</Texto>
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
    enlace: { minHeight: tema.hit.icono, justifyContent: 'center' },
    otras: { gap: tema.space.s2 },
    dia: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    textos: { flex: 1, gap: tema.space.s05 },
    racha: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    casillas: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s15 },
    casilla: { width: LADO_CASILLA, height: LADO_CASILLA, borderRadius: tema.radius.xs, borderWidth: tema.border.control, borderColor: tema.color.outline },
    casillaHecha: { backgroundColor: tema.color.primary, borderColor: tema.color.primary },
    rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    acceso: { ...estiloTarjeta(tema), flexGrow: 1, flexBasis: '45%', minHeight: tema.hit.confirm, padding: tema.space.s35, gap: tema.space.s15 },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
  });
}
