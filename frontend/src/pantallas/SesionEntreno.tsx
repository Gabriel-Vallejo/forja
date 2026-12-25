import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { type ComponentProps, createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { ObjetivoEjercicio, PlanActual } from '../api/esquemas';
import { anchoDePalabraMasLarga } from '../componentes/anchoPalabra';
import { LETRA_GRANDE } from '../componentes/letraGrande';
import { useTecladoAbierto } from '../componentes/useTecladoAbierto';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Confirmacion } from '../componentes/Confirmacion';
import { aTexto } from '../componentes/Contador';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { pesoCorporal, prescripcion } from '../plan/plan';
import type { SerieLocal, SesionLocal } from '../registro/almacen';
import { useAjustesApp } from '../plan/ajustesApp';
import { DESCANSO_MS, type Descanso, formatoDescanso, type MemoriaDescanso, useDescanso } from '../registro/descanso';
import { ErrorRegistro, mensajeDeRegistro, type Outbox } from '../registro/outbox';
import { type UltimaVez, useUltimaVez } from '../progreso/ultimaVez';
import { useCargasSiguientes, useSincronizacion } from '../registro/sincronizacion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConOutbox } from './ConOutbox';
import { ConPlanParaEntrenar } from './ConPlanParaEntrenar';
import { DOLOR_ALTO, FilaSerie, type ValoresIniciales, type ValoresSerie } from './FilaSerie';
import { BotonGuardarSerie, type BotonSerie, PieDeSerie, useNoCabeLaTabla } from './PieDeSerie';
import { CabeceraDeSeries, Casilla, Celdas } from './TablaSeries';

const CLAVE_DESCANSO = ['sesion', 'descanso'] as const;
export const HAY_ENTRENO_LIBRE = 'Tienes un entreno libre a medias. Termínalo o descártalo antes de empezar la sesión del plan.';
const ICONO_NUBE = 14;
/** Lo que dura «Deshacer» tras guardar una serie (§5.3). */
export const DESHACER_MS = 5000;
const VIBRACION_MS = 40;

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

/** «80 kg × 8 · RIR 2» (o «tu peso × 8» sin lastre), con RPE y dolor si se anotaron. */
export function resumenSerie(s: SerieLocal): string {
  const peso = s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg);
  const rir = s.rir === null ? '' : ` · RIR ${s.rir}`;
  const rpe = s.rpe === null ? '' : ` · RPE ${aTexto(s.rpe)}`;
  const dolor = s.dolor === null || s.dolor === undefined ? '' : ` · dolor ${s.dolor}`;
  return `${peso} × ${s.repeticiones}${rir}${rpe}${dolor}`;
}

/** Lo que se precarga en la fila: la última serie de ese ejercicio o, si no hay, el objetivo del plan. */
function valoresIniciales(e: ObjetivoEjercicio, hechas: readonly SerieLocal[], carga: number | undefined): ValoresIniciales {
  const ultima = hechas.at(-1);
  if (ultima) return { pesoKg: ultima.pesoKg, repeticiones: ultima.repeticiones, rir: ultima.rir ?? e.rirObjetivo, calentamiento: false };
  // Primera semana: sin carga en el plan ni calculada, el peso se deja vacío para que lo elijas (no «0 kg»).
  const pesoKg = pesoCorporal(e) ? 0 : (carga ?? e.cargaKg);
  return { pesoKg, repeticiones: e.repeticionesMax, rir: e.rirObjetivo, calentamiento: false };
}

export const aDatos = (ejercicio: string, orden: number, v: ValoresSerie) => ({
  ejercicio,
  orden,
  pesoKg: v.pesoKg,
  repeticiones: v.repeticiones,
  rir: v.rir,
  calentamiento: v.calentamiento,
  ...(v.dolor !== undefined && { dolor: v.dolor }),
  ...(v.rpe !== undefined && { rpe: v.rpe }),
});

/** Lo de la base local nunca llega tal cual a la interfaz (podría llevar datos de las series). */
export async function conMensaje<T>(accion: Promise<T>): Promise<T> {
  try {
    return await accion;
  } catch (e) {
    throw new Error(mensajeDeRegistro(e));
  }
}

/** Retoma la sesión en curso (aunque se cerrara la app) o empieza una del día de hoy. */
function useSesionDelDia(outbox: Outbox, plan: PlanActual) {
  const [sesion, setSesion] = useState<SesionLocal | null>(null);
  const [series, setSeries] = useState<SerieLocal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  // Un solo arranque por intento: si el efecto se repite (StrictMode), no se crean dos sesiones.
  const arranque = useRef<{ intento: number; promesa: Promise<SesionLocal> } | null>(null);

  useEffect(() => {
    let vigente = true;
    if (arranque.current?.intento !== intento) {
      const promesa = (async () => (await outbox.sesionEnCurso()) ?? outbox.empezarSesion({ diaPlan: plan.diaDeHoy, planVersion: plan.uuid }))();
      arranque.current = { intento, promesa };
    }
    arranque.current.promesa
      .then(async (s) => {
        const validas = await outbox.seriesValidas(s.uuid);
        if (vigente) {
          setSesion(s);
          setSeries(validas);
        }
      })
      .catch((e: unknown) => {
        if (vigente) setError(mensajeDeRegistro(e));
      });
    return () => {
      vigente = false;
    };
  }, [outbox, plan.diaDeHoy, plan.uuid, intento]);

  const recargar = async () => {
    if (sesion) setSeries(await outbox.seriesValidas(sesion.uuid));
  };
  const reintentar = () => {
    setError(null);
    setIntento((n) => n + 1);
  };
  return { sesion, series, error, recargar, reintentar };
}

/** Letra del estilo «ejercicio» y márgenes de la pantalla, para saber si la palabra más larga cabe. */
const TAMANO_TITULO = 26;
const MARGENES = 32;

/**
 * El título grande en mayúsculas no cabe con la letra grande si tiene una palabra larga: baja a encabezado, sin
 * mayúsculas. La letra elegida en el móvil se respeta.
 */
export function estiloDeTitulo(nombre: string, fontScale: number, ancho: number): 'ejercicio' | 'heading' {
  const grande = fontScale > LETRA_GRANDE && anchoDePalabraMasLarga(nombre, TAMANO_TITULO * fontScale) > ancho - MARGENES;
  return grande ? 'heading' : 'ejercicio';
}

type Activo = { ejercicio: string; corrige?: SerieLocal } | null;

interface PropsBloque {
  e: ObjetivoEjercicio;
  carga: number | undefined;
  hechas: SerieLocal[];
  activo: Activo;
  porAnular: string | null;
  alActivar: (activo: Activo) => void;
  alGuardar: (e: ObjetivoEjercicio, v: ValoresSerie, corrige?: SerieLocal) => Promise<void>;
  alPedirAnular: (serie: string | null) => void;
  alAnular: (serie: SerieLocal) => Promise<void>;
  /** La serie recién guardada que aún se puede deshacer. */
  recien: string | null;
  /** Avisa de que se deshace (cierra «Deshacer», el descanso y su aviso de dolor); la anulación la hace el bloque. */
  alDeshacer: (serie: string) => void;
  /** Entreno libre: sin prescripción ni objetivos. */
  libre?: boolean;
  /** Las series de la última vez, si se saben. */
  anterior?: UltimaVez;
}

export function BloqueEjercicio(props: PropsBloque) {
  const { e, carga, hechas, activo, porAnular, alActivar, alGuardar, alPedirAnular, alAnular, recien, alDeshacer, libre = false, anterior } = props;
  const ventanaTitulo = useWindowDimensions();
  const titular = estiloDeTitulo(e.nombre, ventanaTitulo.fontScale, ventanaTitulo.width);
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [anulando, setAnulando] = useState(false);
  useUnidad();
  const [errorAnular, setErrorAnular] = useState<string>();
  // La serie hecha que se ha tocado: enseña «Corregir» y «Anular».
  const [abierta, setAbierta] = useState<string | null>(null);
  const trabajo = hechas.filter((s) => !s.calentamiento).length;
  const esActivo = activo?.ejercicio === e.idExterno;
  const nuevaActiva = esActivo && !activo?.corrige;
  const pendientes = Math.max(0, e.series - trabajo);
  const iniciales = valoresIniciales(e, hechas, carga);
  let numero = 0;
  // La tabla son todas las series a la vista; la que se edita es una fila más, con sus controles debajo.
  const filas: ReactNode[] = [];
  let editor: { posicion: number; numero: string; props: Omit<ComponentProps<typeof FilaSerie>, 'tabla'> & { key: string } } | null = null;

  for (const s of hechas) {
    const titulo = s.calentamiento ? 'Calentamiento' : `Serie ${++numero}`;
    const celda = s.calentamiento ? 'Cal.' : String(numero);
    if (esActivo && activo?.corrige?.uuid === s.uuid) {
      editor = {
        posicion: filas.length,
        numero: celda,
        props: {
          key: s.uuid,
          sinObjetivo: libre,
          objetivo: e,
          titulo: `${titulo} (corrección)`,
          inicial: { pesoKg: s.pesoKg, repeticiones: s.repeticiones, rir: s.rir ?? e.rirObjetivo, calentamiento: s.calentamiento, dolor: s.dolor ?? undefined, rpe: s.rpe ?? undefined },
          etiquetaGuardar: 'Guardar corrección',
          alGuardar: (v) => alGuardar(e, v, s),
          alCancelar: () => alActivar(null),
        },
      };
      continue;
    }
    const contexto = `${titulo.toLowerCase()} de ${e.nombre}`;
    const conAcciones = abierta === s.uuid || porAnular === s.uuid;
    filas.push(
          <View key={s.uuid} style={estilos.hecha}>
            <View style={estilos.filaHecha}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${titulo} hecha: ${resumenSerie(s)}`}
                accessibilityHint="Enseña las opciones de deshacer, corregir o anular"
                accessibilityState={{ expanded: conAcciones }}
                onPress={() => setAbierta(conAcciones ? null : s.uuid)}
                style={estilos.hechaDatos}
              >
                <Casilla marcada />
                <Celdas
                  serie={celda}
                  peso={s.pesoKg === 0 ? 'tu peso' : formatoPeso(s.pesoKg)}
                  reps={String(s.repeticiones)}
                  rir={s.rir === null ? '–' : String(s.rir)}
                />
              </Pressable>
            </View>
            {extrasDe(s) ? <Texto estilo="dataMini" tono="secundario">{extrasDe(s)}</Texto> : null}
            {conAcciones ? (
              <View style={estilos.acciones}>
                {/* Los primeros segundos, además de anular, se deshace sin confirmar. En la fila la agrandaba. */}
                {recien === s.uuid ? (
                  <Boton variante="texto" etiqueta="Deshacer" etiquetaAccesible={`Deshacer ${contexto}`} onPress={() => {
                      alDeshacer(s.uuid);
                      // Si falla, se abre la confirmación de anular con el error para reintentar.
                      alAnular(s).catch((err: unknown) => {
                        setErrorAnular(err instanceof Error ? err.message : undefined);
                        alPedirAnular(s.uuid);
                      });
                    }}
                  />
                ) : null}
                <Boton variante="texto" etiqueta="Corregir" etiquetaAccesible={`Corregir ${contexto}`} onPress={() => alActivar({ ejercicio: e.idExterno, corrige: s })} />
                <Boton
                  variante="texto"
                  etiqueta="Anular"
                  etiquetaAccesible={`Anular ${contexto}`}
                  onPress={() => {
                    setErrorAnular(undefined);
                    alPedirAnular(s.uuid);
                  }}
                />
              </View>
            ) : null}
            {porAnular === s.uuid ? (
              <Confirmacion
                mensaje={`¿Anular la ${contexto}? Dejará de contar; queda registrado que la anulaste.`}
                etiquetaConfirmar="Sí, anular"
                etiquetaCargando="Anulando…"
                cargando={anulando}
                error={errorAnular}
                alConfirmar={() => {
                  setAnulando(true);
                  alAnular(s)
                    .catch((err: unknown) => setErrorAnular(err instanceof Error ? err.message : undefined))
                    .finally(() => setAnulando(false));
                }}
                alCancelar={() => alPedirAnular(null)}
              />
            ) : null}
          </View>,
    );
  }
  // En el plan las pendientes solo se ven con la serie que toca; en el entreno libre se tocan para registrarlas.
  Array.from({ length: libre || nuevaActiva ? pendientes : 0 }, (_, i) => i).forEach((i) => {
    const titulo = `Serie ${trabajo + i + 1}`;
    if (i === 0 && nuevaActiva) {
      editor = {
        posicion: filas.length,
        numero: String(trabajo + 1),
        props: { key: `nueva-${hechas.length}`, sinObjetivo: libre, anterior: anterior?.series[trabajo] ?? anterior?.series.at(-1), objetivo: e, titulo, inicial: iniciales, etiquetaGuardar: 'Guardar serie', alGuardar: (v) => alGuardar(e, v) },
      };
      return;
    }
        if (!libre) {
          const reps = e.repeticionesMin === e.repeticionesMax ? String(e.repeticionesMax) : `${e.repeticionesMin}-${e.repeticionesMax}`;
          const peso = pesoCorporal(e) ? 'tu peso' : (carga ?? e.cargaKg) === undefined ? '–' : formatoPeso((carga ?? e.cargaKg) as number);
          filas.push(
            <View key={titulo} accessible accessibilityLabel={`${titulo} pendiente`} style={[estilos.pendiente, estilos.filaHecha]}>
              <Casilla />
              <Celdas serie={String(trabajo + i + 1)} peso={peso} reps={reps} rir={String(e.rirObjetivo)} tenue />
            </View>,
          );
          return;
        }
        filas.push(
          <Pressable
            key={titulo}
            accessibilityRole="button"
            accessibilityLabel={`${titulo} de ${e.nombre}, pendiente. Registrarla`}
            onPress={() => alActivar({ ejercicio: e.idExterno })}
            style={({ pressed }) => [estilos.pendiente, pressed && estilos.pulsada]}
          >
            <Texto estilo="etiquetaEstrecha" tono="secundario">{titulo}</Texto>
          </Pressable>,
        );
  });
  if (pendientes === 0 && nuevaActiva) {
    editor = {
      posicion: filas.length,
      numero: String(trabajo + 1),
      props: { key: `extra-${hechas.length}`, sinObjetivo: libre, objetivo: e, titulo: 'Serie extra', inicial: iniciales, etiquetaGuardar: 'Guardar serie', alGuardar: (v) => alGuardar(e, v), alCancelar: () => alActivar(null) },
    };
  }
  // Dentro de los bucles TypeScript no ve las asignaciones: se lee con su tipo completo.
  const enEdicion = editor as { posicion: number; numero: string; props: Omit<ComponentProps<typeof FilaSerie>, 'tabla'> & { key: string } } | null;
  const cabecera = libre && hechas.length === 0 && pendientes === 0 ? null : <CabeceraDeSeries />;
  const tabla = (contenido: ReactNode) => (
    <View style={estilos.tabla}>
      {cabecera}
      {contenido}
    </View>
  );


  return (
    <View style={estilos.bloque}>
      <View style={estilos.nombre}>
        <Texto estilo={titular} encabezado estiloExtra={titular === 'ejercicio' ? estilos.mayusculas : undefined}>{e.nombre}</Texto>
        {libre ? null : <Texto estilo="data" tono="secundario">{`Objetivo ${prescripcion(e, carga)}`}</Texto>}
        {libre && anterior ? <Texto estilo="nota" tono="secundario">{anterior.texto}</Texto> : null}
      </View>
      {enEdicion ? (
        <FilaSerie
          {...enEdicion.props}
          key={enEdicion.props.key}
          tabla={{ numero: enEdicion.numero, cabecera, antes: filas.slice(0, enEdicion.posicion), despues: filas.slice(enEdicion.posicion) }}
        />
      ) : (
        tabla(filas)
      )}
      {pendientes === 0 && !esActivo ? (
        <Boton variante="texto" etiqueta="Añadir serie extra" etiquetaAccesible={`Añadir serie extra de ${e.nombre}`} onPress={() => alActivar({ ejercicio: e.idExterno })} />
      ) : null}
    </View>
  );
}

type Navegacion = { posicion: number; total: number; irA: (indice: number) => void };

const PieDeNavegacion = createContext<((navegacion: Navegacion | null) => void) | null>(null);

function BotonesDeNavegacion({ posicion, total, irA }: Navegacion) {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.navegacion}>
      <View style={estilos.boton}>
        <Boton variante="secundario" etiqueta="Anterior" deshabilitado={posicion === 0} onPress={() => irA(posicion - 1)} />
      </View>
      <View style={estilos.boton}>
        <Boton variante="secundario" etiqueta="Siguiente" etiquetaAccesible="Siguiente ejercicio" deshabilitado={posicion === total - 1} onPress={() => irA(posicion + 1)} />
      </View>
    </View>
  );
}

/** «Anterior» y «Siguiente»: fijos al pie si caben con la tabla (la sesión los publica); si no, en el contenido. */
function NavegacionDeEjercicio({ series, ...props }: Navegacion & { series: number }) {
  const { posicion, total, irA } = props;
  const publicar = useContext(PieDeNavegacion);
  const baja = useNoCabeLaTabla(series);
  const ultimo = useRef(irA);
  useEffect(() => {
    ultimo.current = irA;
  });
  const [ir] = useState(() => (indice: number) => ultimo.current(indice));
  useEffect(() => {
    publicar?.(baja ? null : { posicion, total, irA: ir });
    return () => publicar?.(null);
  }, [publicar, baja, posicion, total, ir]);
  return baja ? <BotonesDeNavegacion {...props} /> : null;
}

/** RPE y dolor, que no tienen columna. */
function extrasDe(s: SerieLocal): string {
  const rpe = s.rpe === null ? '' : `RPE ${aTexto(s.rpe)}`;
  const dolor = s.dolor === null || s.dolor === undefined ? '' : `dolor ${s.dolor}`;
  return [rpe, dolor].filter(Boolean).join(' · ');
}

/**
 * Aviso de §5.5 tras una serie con dolor alto: para el registro hasta cerrarlo. Lo decide una regla, no el LLM. Va
 * fijo abajo: al guardar, la fila de edición desaparece y un aviso dentro de la lista quedaba fuera de la pantalla.
 */
export function AvisoDolorAlto({ alCerrar }: { alCerrar: () => void }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={estilos.alerta} accessibilityRole="alert">
      <View style={estilos.marca}>
        <Icono nombre="alerta" color={tema.color.error} />
        <Texto estilo="etiquetaEstrecha" color={tema.color.error}>Aviso</Texto>
      </View>
      <Texto estilo="seccion" encabezado>Para y consulta</Texto>
      <Texto>
        Has marcado dolor alto en esta serie. Para este ejercicio y, si el dolor sigue o es agudo, habla con un profesional sanitario. Forja no puede valorarlo.
      </Texto>
      <Boton etiqueta="Entendido" onPress={alCerrar} />
    </View>
  );
}

function EstadoEnvio({ outbox, sesion }: { outbox: Outbox; sesion: string }) {
  const { revision } = useSincronizacion();
  const [estado, setEstado] = useState<SesionLocal['estado'] | 'confirmada' | null>(null);
  useEffect(() => {
    let vigente = true;
    outbox
      .porRevisar()
      .then((lista) => vigente && setEstado(lista.find((s) => s.uuid === sesion)?.estado ?? 'confirmada'))
      .catch(() => vigente && setEstado(null));
    return () => {
      vigente = false;
    };
  }, [outbox, sesion, revision]);
  if (estado === 'confirmada') return <Aviso tipo="exito" mensaje="Enviada." />;
  if (estado === 'rechazada') return <Aviso tipo="aviso" mensaje="El servidor no la ha aceptado: revísala en «Sesiones por revisar»." />;
  return <Aviso tipo="info" mensaje="Guardada en el móvil. Se envía sola en cuanto haya conexión." />;
}

function Resumen({ outbox, sesion, series }: { outbox: Outbox; sesion: string; series: SerieLocal[] }) {
  const router = useRouter();
  const trabajo = series.filter((s) => !s.calentamiento).length;
  const ejercicios = new Set(series.map((s) => s.ejercicio)).size;
  return (
    <>
      <Texto estilo="subtitulo" encabezado>Sesión terminada</Texto>
      <Texto estilo="dataMedio">{`${plural(trabajo, 'serie', 'series')} · ${plural(ejercicios, 'ejercicio', 'ejercicios')}`}</Texto>
      <EstadoEnvio outbox={outbox} sesion={sesion} />
      <Boton etiqueta="Volver a Hoy" grande onPress={() => router.dismissTo('/hoy')} />
    </>
  );
}

type Final = 'terminar' | 'descartar' | null;

interface PropsSesionDelDia {
  outbox: Outbox;
  plan: PlanActual;
  alGuardarSerie: () => void;
  /** Deshacer la serie recién guardada también para el descanso que arrancó y cierra el aviso que provocó. */
  alDeshacerSerie: (serie: string) => void;
  /** Avisa de si hay una confirmación abierta abajo del todo, para bajar hasta ella. */
  alConfirmar: (abierta: boolean) => void;
  /** Con el aviso de dolor alto abierto (§5.5) no se registra nada hasta cerrarlo. */
  pausada: boolean;
  /** La serie (uuid) que ha provocado el aviso de dolor alto. */
  alDolorAlto: (serie: string) => void;
  /** Cuándo empezó la sesión, para el reloj de la cabecera. */
  alSaberInicio: (realizadaEn: string) => void;
}

function SesionDelDia({ outbox, plan, alGuardarSerie, alDeshacerSerie, alConfirmar, pausada, alDolorAlto, alSaberInicio }: PropsSesionDelDia) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cargas = useCargasSiguientes(plan);
  const { sesion, series, error, recargar, reintentar } = useSesionDelDia(outbox, plan);
  const ultimaVez = useUltimaVez(sesion?.uuid);
  const [elegido, setElegido] = useState<Activo>(null);
  const [porAnular, setPorAnular] = useState<string | null>(null);
  const [final, setFinalLocal] = useState<Final>(null);
  const setFinal = (f: Final) => {
    setFinalLocal(f);
    alConfirmar(f !== null);
  };
  const [cerrando, setCerrando] = useState(false);
  const [errorFinal, setErrorFinal] = useState<string>();
  const [terminada, setTerminada] = useState(false);
  const [recien, setRecien] = useState<string | null>(null);
  // El ejercicio a la vista; sin elegir, el primero al que le faltan series.
  const [visto, setVisto] = useState<string | null>(null);

  useEffect(() => {
    if (!recien) return undefined;
    const temporizador = setTimeout(() => setRecien(null), DESHACER_MS);
    return () => clearTimeout(temporizador);
  }, [recien]);

  const inicio = sesion?.realizadaEn;
  useEffect(() => {
    if (inicio) alSaberInicio(inicio);
  }, [inicio, alSaberInicio]);

  if (error) {
    return (
      <>
        <Aviso tipo="error" mensaje={error} />
        <Boton variante="secundario" etiqueta="Reintentar" onPress={reintentar} />
      </>
    );
  }
  if (!sesion) return <Texto tono="secundario">Preparando la sesión…</Texto>;
  if (terminada) return <Resumen outbox={outbox} sesion={sesion.uuid} series={series} />;

  if (sesion.diaPlan === null) {
    return (
      <>
        <Aviso tipo="info" mensaje={HAY_ENTRENO_LIBRE} />
        <Boton etiqueta="Ir al entreno libre" onPress={() => router.replace('/entreno-libre')} />
      </>
    );
  }
  const dia = plan.dias.find((d) => d.dia === sesion.diaPlan) ?? plan.dias.find((d) => d.dia === plan.diaDeHoy);
  const ejercicios = dia?.ejercicios ?? [];
  const deEjercicio = (id: string) => series.filter((s) => s.ejercicio === id);
  const hechasDe = (e: ObjetivoEjercicio) => deEjercicio(e.idExterno).filter((s) => !s.calentamiento).length;
  const pendiente = ejercicios.find((e) => hechasDe(e) < e.series);
  const posicion = Math.max(0, ejercicios.findIndex((e) => e.idExterno === (visto ?? (pendiente ?? ejercicios.at(-1))?.idExterno)));
  const actual = ejercicios[posicion];
  // Sin elección, la fila activa es la siguiente serie prevista del ejercicio a la vista.
  const activo: Activo = pausada
    ? null
    : (elegido ?? (actual && hechasDe(actual) < actual.series ? { ejercicio: actual.idExterno } : null));
  const irA = (indice: number) => {
    const destino = ejercicios[indice];
    if (!destino) return;
    setVisto(destino.idExterno);
    setElegido(null);
    setPorAnular(null);
  };

  const guardar = async (e: ObjetivoEjercicio, v: ValoresSerie, corrige?: SerieLocal) => {
    const conDolorAlto = v.dolor !== undefined && v.dolor >= DOLOR_ALTO;
    // Se queda en este ejercicio aunque sea su última serie: si no, «Deshacer» desaparecería de la vista.
    setVisto(e.idExterno);
    if (corrige) {
      await conMensaje(outbox.corregirSerie(sesion.uuid, corrige.uuid, aDatos(e.idExterno, corrige.orden, v)));
      if (conDolorAlto) alDolorAlto(corrige.uuid);
    } else {
      const orden = Math.max(0, ...series.map((s) => s.orden)) + 1;
      const nueva = await conMensaje(outbox.registrarSerie(sesion.uuid, aDatos(e.idExterno, orden, v)));
      Vibration.vibrate(VIBRACION_MS);
      alGuardarSerie();
      setRecien(nueva.uuid);
      if (conDolorAlto) alDolorAlto(nueva.uuid);
    }
    await recargar();
    setElegido(null);
  };
  const anular = async (s: SerieLocal) => {
    await conMensaje(outbox.anularSerie(sesion.uuid, s.uuid));
    await recargar();
    setPorAnular(null);
  };
  const deshacer = (serie: string) => {
    setRecien(null);
    alDeshacerSerie(serie);
  };
  const acabar = async () => {
    setCerrando(true);
    setErrorFinal(undefined);
    try {
      if (final === 'terminar') {
        await outbox.cerrarSesion(sesion.uuid, ejercicios);
        setTerminada(true);
        return;
      }
      try {
        await outbox.descartarSesion(sesion.uuid);
      } catch (e) {
        // Todas sus series están anuladas: no se puede descartar, se cierra (el servidor recibe las anulaciones).
        if (!(e instanceof ErrorRegistro)) throw e;
        await outbox.cerrarSesion(sesion.uuid, ejercicios);
      }
      router.dismissTo('/hoy');
    } catch (e) {
      setErrorFinal(mensajeDeRegistro(e));
    } finally {
      setCerrando(false);
    }
  };

  const trabajo = series.filter((s) => !s.calentamiento).length;
  const calentamiento = series.length - trabajo;
  // Las series extra no suman: el avance es sobre lo previsto.
  const previstas = ejercicios.reduce((total, e) => total + e.series, 0);
  const hechas = ejercicios.reduce((total, e) => total + Math.min(e.series, hechasDe(e)), 0);
  const completados = ejercicios.filter((e) => hechasDe(e) >= e.series).length;
  return (
    <>
      {ejercicios.length === 0 ? <Aviso tipo="aviso" mensaje="Este día ya no está en tu plan." /> : null}
      {actual ? (
        <>
          <View accessibilityRole="tablist" accessibilityLabel="Ejercicios de la sesión" style={estilos.pasos}>
            {ejercicios.map((e, i) => (
              <Pressable
                key={e.idExterno}
                accessibilityRole="tab"
                accessibilityLabel={`Ejercicio ${i + 1}: ${e.nombre}, ${hechasDe(e)} de ${e.series} series`}
                accessibilityState={{ selected: i === posicion }}
                onPress={() => irA(i)}
                // La barra es fina; el toque llega a 44 con el margen de fuera.
                hitSlop={{ top: tema.space.s35, bottom: tema.space.s35 }}
                style={estilos.paso}
              >
                <View style={[estilos.barra, hechasDe(e) >= e.series && estilos.barraHecha, i === posicion && estilos.barraActual]} />
              </Pressable>
            ))}
          </View>
          <Texto estilo="etiquetaEstrecha" tono="secundario">{`Ejercicio ${posicion + 1} de ${ejercicios.length}${dia ? ` · ${dia.nombre}` : ''}`}</Texto>
          <BloqueEjercicio
            key={actual.idExterno}
            anterior={ultimaVez(actual.idExterno)}
            e={actual}
            carga={cargas.get(actual.idExterno)}
            hechas={deEjercicio(actual.idExterno)}
            activo={activo}
            porAnular={porAnular}
            alActivar={setElegido}
            alGuardar={guardar}
            alPedirAnular={setPorAnular}
            alAnular={anular}
            recien={recien}
            alDeshacer={deshacer}
          />
          <NavegacionDeEjercicio series={Math.max(actual.series, deEjercicio(actual.idExterno).length)} posicion={posicion} total={ejercicios.length} irA={irA} />
        </>
      ) : null}
      <View style={estilos.final}>
        {ejercicios.length > 0 ? (
          <Texto estilo="dataMini" tono="secundario" centrado>{`${hechas} de ${previstas} series · ${completados} de ${ejercicios.length} ejercicios`}</Texto>
        ) : null}
        {final ? (
          <Confirmacion
            mensaje={
              final === 'terminar'
                ? `¿Terminar la sesión? Llevas ${plural(trabajo, 'serie', 'series')}${calentamiento > 0 ? ` de trabajo y ${calentamiento} de calentamiento` : ''}.`
                : 'No has guardado ninguna serie: no hay nada que terminar. ¿Descartas la sesión?'
            }
            etiquetaConfirmar={final === 'terminar' ? 'Sí, terminar' : 'Sí, descartar'}
            etiquetaCargando={final === 'terminar' ? 'Terminando…' : 'Descartando…'}
            cargando={cerrando}
            error={errorFinal}
            alConfirmar={acabar}
            alCancelar={() => setFinal(null)}
          />
        ) : (
          <>
            <Boton variante="secundario" etiqueta="Terminar sesión" onPress={() => setFinal(series.length > 0 ? 'terminar' : 'descartar')} />
            <Texto estilo="nota" tono="secundario" centrado>Cada serie se guarda en el móvil al momento, con o sin conexión.</Texto>
          </>
        )}
      </View>
    </>
  );
}

/** Más allá, la sesión se quedó abierta de otro día: el reloj no dice nada útil. */
const MAX_RELOJ_MS = 6 * 60 * 60 * 1000;

/** «23:41» desde que empezó la sesión (o «1:02:05»). */
export function tiempoDeSesion(ms: number): string {
  const s = Math.floor(ms / 1000);
  const dos = (n: number) => String(n).padStart(2, '0');
  const horas = Math.floor(s / 3600);
  return `${horas > 0 ? `${horas}:${dos(Math.floor(s / 60) % 60)}` : Math.floor(s / 60)}:${dos(s % 60)}`;
}

function Cronometro({ desde }: { desde: string | null }) {
  const estilos = crearEstilos(useTheme());
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!desde) return undefined;
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [desde]);
  const ms = desde ? ahora - Date.parse(desde) : NaN;
  const vale = ms >= 0 && ms < MAX_RELOJ_MS;
  return (
    <Texto estilo={vale ? 'dataMedio' : 'seccion'} encabezado centrado estiloExtra={estilos.titulo}>
      {vale ? tiempoDeSesion(ms) : 'Sesión de hoy'}
    </Texto>
  );
}

const LADO_ANILLO = 48;
const GROSOR_ANILLO = 6;

function AnilloDescanso({ fraccion }: { fraccion: number }) {
  const tema = useTheme();
  const radio = (LADO_ANILLO - GROSOR_ANILLO) / 2;
  const vuelta = 2 * Math.PI * radio;
  const centro = LADO_ANILLO / 2;
  return (
    <Svg width={LADO_ANILLO} height={LADO_ANILLO} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={centro} cy={centro} r={radio} stroke={tema.color.surfaceVariant} strokeWidth={GROSOR_ANILLO} fill="none" />
      <Circle
        cx={centro}
        cy={centro}
        r={radio}
        stroke={tema.color.primary}
        strokeWidth={GROSOR_ANILLO}
        strokeLinecap="round"
        strokeDasharray={`${vuelta} ${vuelta}`}
        strokeDashoffset={vuelta * (1 - Math.min(1, Math.max(0, fraccion)))}
        transform={`rotate(-90 ${centro} ${centro})`}
        fill="none"
      />
    </Svg>
  );
}

export function PanelDescanso({ descanso, restanteMs }: { descanso: Descanso; restanteMs: number }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const total = Math.ceil(restanteMs / 1000);
  // El anillo se llena con lo mayor visto: al sumar 30 s vuelve a empezar desde arriba.
  const [maximo, setMaximo] = useState(restanteMs);
  if (restanteMs > maximo) setMaximo(restanteMs);
  return (
    <View style={estilos.descanso}>
      <AnilloDescanso fraccion={restanteMs / maximo} />
      <View accessible accessibilityRole="timer" accessibilityLabel={`Descanso: quedan ${Math.floor(total / 60)} min ${total % 60} s`} style={estilos.reloj}>
        <Texto estilo="mini" tono="secundario" lineas={1} encoger>Descanso</Texto>
        <Texto estilo="cifraMedia" lineas={1} encoger>{formatoDescanso(restanteMs)}</Texto>
      </View>
      <Boton variante="secundario" etiqueta="+30 s" onPress={descanso.sumar} />
      <Boton variante="texto" etiqueta="Saltar" onPress={descanso.saltar} />
    </View>
  );
}

/** El temporizador, con la duración elegida en Ajustes. */
export function useDescansoDeSesion(): Descanso {
  // En la caché en memoria: sobrevive a salir de la pantalla y se vacía al cerrar sesión.
  const consultas = useQueryClient();
  const [memoria] = useState<MemoriaDescanso>(() => ({
    leer: () => consultas.getQueryData<number | null>(CLAVE_DESCANSO) ?? null,
    escribir: (finEn) => {
      consultas.setQueryDefaults(CLAVE_DESCANSO, { gcTime: Infinity });
      consultas.setQueryData(CLAVE_DESCANSO, finEn);
    },
  }));
  const segundos = useAjustesApp().data?.descansoSegundos;
  const descanso = useDescanso(Date.now, memoria, segundos ? segundos * 1000 : DESCANSO_MS);
  return descanso;
}

/** Sesión en curso del día de hoy (RF-21 a RF-25): registro de series sin conexión. */
export function SesionEntreno() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const descanso = useDescansoDeSesion();
  const { restanteMs } = descanso;
  const [confirmando, setConfirmando] = useState(false);
  // La serie que provocó el aviso de dolor alto (si se deshace, el aviso se va con ella).
  const [dolorAlto, setDolorAlto] = useState<string | null>(null);
  const [botonSerie, setBotonSerie] = useState<BotonSerie | null>(null);
  const [inicio, setInicio] = useState<string | null>(null);
  const [navegacion, setNavegacion] = useState<Navegacion | null>(null);
  // El descanso va al pie, encima de «Completar serie»; con el aviso de dolor alto, el sitio es del aviso.
  const enDescanso = restanteMs !== null && dolorAlto === null;
  // Con el teclado abierto el pie tapaba la cifra que se está editando: se retira, salvo el aviso de dolor.
  const tecladoAbierto = useTecladoAbierto();
  const pie =
    dolorAlto !== null || (!tecladoAbierto && (botonSerie !== null || enDescanso || navegacion !== null)) ? (
      <>
        {dolorAlto !== null ? <AvisoDolorAlto alCerrar={() => setDolorAlto(null)} /> : null}
        {enDescanso && !tecladoAbierto ? <PanelDescanso descanso={descanso} restanteMs={restanteMs} /> : null}
        {navegacion === null || tecladoAbierto ? null : <BotonesDeNavegacion {...navegacion} />}
        {botonSerie === null || tecladoAbierto ? null : <BotonGuardarSerie {...botonSerie} />}
      </>
    ) : undefined;
  return (
    <Pantalla hueco="s2" seguirFinal={confirmando} pie={pie}>
      <View style={estilos.cabecera}>
        {/* La sesión ya está en el móvil: al volver, desde Hoy, sigue donde estaba. */}
        <Boton variante="secundario" etiqueta="Pausar y salir" onPress={() => router.back()} />
        <Cronometro desde={inicio} />
        <View style={estilos.enMovil}>
          <Icono nombre="nube" tam={ICONO_NUBE} color={tema.color.onSurfaceVariant} />
          <Texto estilo="mini">En el móvil</Texto>
        </View>
      </View>
      <PieDeSerie.Provider value={setBotonSerie}>
      <PieDeNavegacion.Provider value={setNavegacion}>
      <ConOutbox>
        {(outbox) => <ConPlanParaEntrenar>{(plan) => <SesionDelDia outbox={outbox} plan={plan} alGuardarSerie={descanso.empezar} alDeshacerSerie={(serie) => {
                  descanso.saltar();
                  setDolorAlto((actual) => (actual === serie ? null : actual));
                }}
                alConfirmar={setConfirmando}
                pausada={dolorAlto !== null}
                alDolorAlto={setDolorAlto}
                alSaberInicio={setInicio}
              />}</ConPlanParaEntrenar>}
      </ConOutbox>
      </PieDeNavegacion.Provider>
      </PieDeSerie.Provider>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s2 },
    titulo: { flex: 1 },
    enMovil: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1, paddingHorizontal: tema.space.s2, paddingVertical: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.surface },
    mayusculas: { textTransform: 'uppercase' },
    nombre: { gap: tema.space.s15 },
    bloque: { gap: tema.space.s2 },
    hecha: { gap: tema.space.s1, paddingHorizontal: tema.space.s3, borderRadius: tema.radius.sm, backgroundColor: tema.color.surface },
    filaHecha: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    hechaDatos: { flex: 1, minHeight: tema.hit.min, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: tema.space.s2 },
    tabla: { gap: tema.space.s1 },
    marca: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    pendiente: { minHeight: tema.hit.min, justifyContent: 'flex-start', gap: tema.space.s2, paddingHorizontal: tema.space.s3, borderRadius: tema.radius.sm },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    final: { gap: tema.space.s2 },
    pasos: { flexDirection: 'row', gap: tema.space.s1 },
    paso: { flex: 1, paddingVertical: tema.space.s2 },
    barra: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant },
    barraHecha: { backgroundColor: tema.color.success },
    barraActual: { backgroundColor: tema.color.primary },
    navegacion: { flexDirection: 'row', gap: tema.space.s2 },
    boton: { flex: 1 },
    descanso: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s2, marginTop: tema.space.s2, borderWidth: tema.border.fino, borderColor: tema.color.outline, paddingHorizontal: tema.space.s25, paddingVertical: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.surface },
    // El reloj no se estrecha: si no caben los botones a su lado, bajan ellos.
    reloj: { flexGrow: 1, flexShrink: 0 },
    // §5.5: borde completo de 2 px en `error`, nunca solo color (va con icono y la palabra «Aviso»).
    alerta: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.foco, borderColor: tema.color.error, backgroundColor: tema.color.surfaceHigh },
  });
}
