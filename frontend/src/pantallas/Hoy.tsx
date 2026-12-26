import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { TarjetaSesion } from '../componentes/TarjetaSesion';
import { Texto } from '../componentes/Texto';
import { TiraSemana } from '../componentes/TiraSemana';
import { tiraDeLaSemana, ultimaCarga, useDiasDeSemanaHechos } from '../progreso/historial';
import { useUltimasSesiones } from '../progreso/ultimasSesiones';
import { useResumenProgreso } from '../progreso/resumen';
import { tieneHombros, useConCabezas } from '../plan/cabezas';
import { grupoGuia, gruposPrincipales, musculosDelDia } from '../plan/musculos';
import { diasDesdeHoy, fechaLarga, seriesDe, usePlanActual } from '../plan/plan';
import { useSincronizacion } from '../registro/sincronizacion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlanParaEntrenar } from './ConPlanParaEntrenar';

const ICONO_ACCESO = 26;
const ICONO_PIE = 24;
const CHEVRON = 18;

const OTRAS_FORMAS = [
  { icono: 'capas', titulo: 'Plantillas', detalle: 'Rutinas ya preparadas por tipo', ruta: '/plantillas' },
  { icono: 'rayo', titulo: 'Sesión exprés de 30 min', detalle: 'Forja la arma con tu material', ruta: '/entreno-libre' },
  { icono: 'mas', titulo: 'Entreno libre', detalle: 'Añade ejercicios sobre la marcha', ruta: '/entreno-libre' },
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
          <Texto estiloExtra={enFila.crece} estilo="nota" tono="secundario">{plural(pendientes, 'sesión por enviar', 'sesiones por enviar')}</Texto>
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
  [plural(d.ejercicios.length, 'ejercicio', 'ejercicios'), `${seriesDe(d)} series`, ...(d.segundos ? [`≈ ${Math.round(d.segundos / 60)} min`] : [])]
    // Cada dato entero: la línea solo se parte entre ellos, nunca «21 / series».
    .map((dato) => dato.replace(/ /g, '\u00a0'))
    .join(' · ');

/** La sesión de hoy; los días que vienen se ven en «Ver plan». */
function SesionDeHoy({ plan }: { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const enCurso = useHaySesionEnCurso();
  const hechos = useDiasDeSemanaHechos(plan.uuid);
  const { width } = useWindowDimensions();
  const [d] = diasDesdeHoy(plan);
  const conCabezas = useConCabezas(d !== undefined && d.ejercicios.some((e) => tieneHombros(e.musculos)));
  if (!d) return null;
  const hecho = hechos.has(d.dia);
  return (
    <TarjetaSesion
      ancho={width - tema.space.s4 * 2}
      etiqueta={`Día ${d.dia} de ${plan.dias.length}`}
      titulo={d.nombre}
      datos={datosDe(d)}
      musculos={gruposPrincipales(d)}
      cuerpo={musculosDelDia({ ...d, ejercicios: d.ejercicios.map((e) => ({ ...e, musculos: conCabezas(e.idExterno, e.musculos) })) })}
      guia={grupoGuia(d)}
      alEmpezar={() => router.push('/sesion')}
      etiquetaEmpezar={enCurso ? 'Continuar sesión' : 'Empezar sesión'}
      nota={hecho ? '✓ Hecho esta semana' : undefined}
      nombreAccesible={`Hoy · Día ${d.dia}: ${d.nombre}${hecho ? ', hecho esta semana' : ''}`}
    />
  );
}

const LETRA_PARA_APILAR = 1.3;

/** Racha y, si el historial ya permite subir una carga hoy, el próximo objetivo. */
function AlPie({ plan }: { plan: PlanActual | undefined }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const semanas = useResumenProgreso().data?.semanasDeRacha;
  const sesiones = useUltimasSesiones().data;
  const hechos = useDiasDeSemanaHechos(plan?.uuid ?? '');
  useUnidad();
  const [hoy] = plan ? diasDesdeHoy(plan) : [];
  const e = hoy?.ejercicios.find((x) => x.estado === 'subir_carga' && !x.primeraSesion && x.cargaKg !== undefined);
  const objetivo = e?.cargaKg;
  const actual = e ? ultimaCarga(sesiones ?? [], e.idExterno) : undefined;
  const conObjetivo = e !== undefined && objetivo !== undefined;
  // Con la letra grande, en media pantalla se partían «semanas» y «sesiones».
  const apilados = useWindowDimensions().fontScale > LETRA_PARA_APILAR;
  if (semanas === undefined && !plan) return null;
  return (
    <View testID="hoy-al-pie" style={[estilos.pie, apilados && estilos.pieApilado]}>
      {semanas === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Racha de ${semanas} semanas`}
          onPress={() => router.push('/racha')}
          style={({ pressed }) => [estilos.dato, !apilados && estilos.racha, pressed && estilos.pulsada]}
        >
          <Icono nombre="fuego" tam={ICONO_PIE} color={tema.color.primary} />
          <View style={estilos.textos}>
            <Texto estilo="mini" tono="secundario">Racha</Texto>
            <Texto peso="700">{plural(semanas, 'semana', 'semanas')}</Texto>
          </View>
        </Pressable>
      )}
      {conObjetivo ? (
        <View style={[estilos.dato, !apilados && estilos.objetivo]}>
          <Icono nombre="diana" tam={ICONO_PIE} color={tema.color.primary} />
          <View style={estilos.textos}>
            <Texto estilo="mini" tono="secundario">Próximo objetivo</Texto>
            <Texto estilo="nota" peso="700">{`${e.nombre} · ${formatoPeso(objetivo)}`}</Texto>
            {actual !== undefined ? (
              <>
                <View style={estilos.carril} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[estilos.avance, { width: `${Math.min(100, Math.round((actual / objetivo) * 100))}%` }]} />
                </View>
                <Texto estilo="dataMini" tono="secundario">{`${formatoPeso(actual)} de ${formatoPeso(objetivo)}`}</Texto>
              </>
            ) : null}
          </View>
        </View>
      ) : plan ? (
        <View style={[estilos.dato, !apilados && estilos.objetivo]}>
          <Icono nombre="calendario" tam={ICONO_PIE} color={tema.color.primary} />
          <View style={estilos.textos}>
            <Texto estilo="mini" tono="secundario">Esta semana</Texto>
            <Texto estilo="nota" peso="700">{`${hechos.size} de ${plural(plan.dias.length, 'sesión', 'sesiones')}`}</Texto>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Hoy() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const plan = usePlanActual().data;
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const ahora = new Date();

  return (
    <Pantalla bordes={['top']} hueco="s2">
      <Cabecera />
      <View>
        <Texto estilo="nota" tono="secundario">{fechaLarga(ahora)}</Texto>
        <View style={estilos.titulo}>
          <Texto estiloExtra={enFila.crece} estilo="pantalla" encabezado>Tu semana</Texto>
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/entreno')} style={estilos.enlace}>
            <Texto estilo="texto" tono="secundario">Ver plan ›</Texto>
          </Pressable>
        </View>
      </View>
      <TiraSemana dias={tiraDeLaSemana(resumen.data?.ultimasSemanas ?? [], ahora)} />
      <ConPlanParaEntrenar>{(p) => <SesionDeHoy plan={p} />}</ConPlanParaEntrenar>
      <EstadoRegistro />
      <View style={estilos.otras}>
        <Texto estilo="seccion" encabezado>¿Otra forma de entrenar hoy?</Texto>
        {OTRAS_FORMAS.map((f) => (
          <Pressable
            key={f.titulo}
            accessibilityRole="button"
            accessibilityLabel={`${f.titulo}. ${f.detalle}`}
            onPress={() => router.push(f.ruta)}
            style={({ pressed }) => [estilos.acceso, pressed && estilos.pulsada]}
          >
            <Icono nombre={f.icono} tam={ICONO_ACCESO} />
            <View style={estilos.textos}>
              <Texto peso="700">{f.titulo}</Texto>
              <Texto estilo="mini" tono="secundario">{f.detalle}</Texto>
            </View>
            <Icono nombre="chevron" tam={CHEVRON} color={tema.color.onSurfaceVariant} />
          </Pressable>
        ))}
      </View>
      <AlPie plan={plan ?? undefined} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    porEnviar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    titulo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    enlace: { minHeight: tema.hit.icono, justifyContent: 'center' },
    otras: { gap: tema.space.s1 },
    acceso: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s4, minHeight: tema.hit.min, paddingHorizontal: tema.space.s4 },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    textos: { flex: 1 },
    pie: { flexDirection: 'row', gap: tema.space.s2 },
    pieApilado: { flexDirection: 'column' },
    dato: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s25, paddingHorizontal: tema.space.s3, paddingVertical: tema.space.s1 },
    racha: { flex: 1 },
    objetivo: { flex: 1 },
    carril: { height: tema.space.s1, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant, overflow: 'hidden' },
    avance: { height: tema.space.s1, backgroundColor: tema.color.primary },
  });
}
