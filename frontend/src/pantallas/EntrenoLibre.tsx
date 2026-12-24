import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { EjercicioBiblioteca, ObjetivoEjercicio, PerfilEntreno } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { AvisoBloqueo } from '../componentes/AvisoBloqueo';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { Confirmacion } from '../componentes/Confirmacion';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { useBloqueoSalud } from '../limitaciones/consultas';
import { usePerfilEntreno } from '../plan/ajustes';
import { coincideNombre, sinTildes } from '../plan/nombresCatalogo';
import { useUltimaVez } from '../progreso/ultimaVez';
import type { SerieLocal, SesionLocal } from '../registro/almacen';
import { mensajeDeRegistro, type Outbox } from '../registro/outbox';
import { useSesion } from '../sesion/sesion';
import { ConOutbox } from './ConOutbox';
import { DOLOR_ALTO, PASO_PESO_KG, type ValoresSerie } from './FilaSerie';
import { aDatos, AvisoDolorAlto, BloqueEjercicio, conMensaje, DESHACER_MS, PanelDescanso, useDescansoDeSesion } from './SesionEntreno';
import { type Theme, useTheme } from '../theme';

export const HAY_SESION_DEL_PLAN = 'Tienes una sesión del plan a medias. Termínala o descártala antes de empezar un entreno libre.';
export const NOTA_LIBRE = 'Aquí eliges tú: la lista no se filtra por tus limitaciones.';
const MAX_RESULTADOS = 8;
const VIBRACION_MS = 40;

type Activo = { ejercicio: string; corrige?: SerieLocal } | null;

/** El bloque de la sesión pide un objetivo: aquí siempre queda una serie por delante y no hay prescripción. */
function objetivoLibre(id: string, ficha: EjercicioBiblioteca | undefined, hechas: readonly SerieLocal[]): ObjetivoEjercicio {
  const corporal = ficha?.material.every((m) => m === 'peso_corporal') ?? false;
  return {
    idExterno: id,
    nombre: ficha?.nombre ?? id,
    orden: 1,
    series: hechas.filter((s) => !s.calentamiento).length + 1,
    repeticionesMin: 8,
    repeticionesMax: 10,
    rirObjetivo: 2,
    cargaKg: undefined,
    incrementoKg: corporal ? 0 : PASO_PESO_KG,
    estado: 'acumulando',
    motivo: '',
    musculos: [],
    primeraSesion: false,
  };
}

interface PropsRegistro {
  outbox: Outbox;
  alGuardarSerie: () => void;
  alDeshacerSerie: () => void;
  alDolorAlto: () => void;
  pausada: boolean;
}

const MINUTOS_EXPRES = 30;

/** Los ejercicios de un día de 30 minutos armado por el generador (respeta tus limitaciones); no guarda nada. */
function Expres({ alElegir }: { alElegir: (ids: string[]) => void }) {
  const { api } = useSesion();
  const perfil = usePerfilEntreno();
  const propuesta = useMutation({
    mutationFn: ({ diasPorSemana, material }: PerfilEntreno) =>
      api.vistaPreviaPlan({ diasPorSemana, material, minutosPorSesion: MINUTOS_EXPRES }),
  });
  if (propuesta.data) {
    return (
      <>
        {propuesta.data.dias.map((d) => (
          <Boton
            key={d.dia}
            variante="secundario"
            etiqueta={`Usar el día ${d.dia}: ${d.ejercicios.map((e) => e.nombre).join(', ')}`}
            onPress={() => alElegir(d.ejercicios.map((e) => e.idExterno))}
          />
        ))}
      </>
    );
  }
  return (
    <>
      {propuesta.isError ? <Aviso tipo="error" mensaje={mensajeDeError(propuesta.error)} /> : null}
      <Boton
        variante="secundario"
        etiqueta="Proponme una exprés de 30 min"
        deshabilitado={!perfil.data}
        cargando={propuesta.isPending}
        onPress={() => perfil.data && propuesta.mutate(perfil.data)}
      />
    </>
  );
}

function Registro({ outbox, alGuardarSerie, alDeshacerSerie, alDolorAlto, pausada }: PropsRegistro) {
  const router = useRouter();
  const { api } = useSesion();
  const biblioteca = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  // `undefined`: aún leyendo; `null`: no hay sesión (se crea al guardar la primera serie).
  const [sesion, setSesion] = useState<SesionLocal | null | undefined>(undefined);
  const [series, setSeries] = useState<SerieLocal[]>([]);
  const [anadidos, setAnadidos] = useState<string[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [activo, setActivo] = useState<Activo>(null);
  const [porAnular, setPorAnular] = useState<string | null>(null);
  const [recien, setRecien] = useState<string | null>(null);
  const [descartando, setDescartando] = useState(false);
  const [terminada, setTerminada] = useState(false);
  const [error, setError] = useState<string>();
  const ultimaVez = useUltimaVez(sesion?.uuid);
  const estilos = crearEstilos(useTheme());

  useEffect(() => {
    let vigente = true;
    (async () => {
      const enCurso = await outbox.sesionEnCurso();
      const validas = enCurso ? await outbox.seriesValidas(enCurso.uuid) : [];
      if (vigente) {
        setSesion(enCurso);
        setSeries(validas);
      }
    })().catch((e: unknown) => vigente && setError(mensajeDeRegistro(e)));
    return () => {
      vigente = false;
    };
  }, [outbox]);

  useEffect(() => {
    if (!recien) return undefined;
    const temporizador = setTimeout(() => setRecien(null), DESHACER_MS);
    return () => clearTimeout(temporizador);
  }, [recien]);

  if (sesion === undefined) {
    return error ? <Aviso tipo="error" mensaje={error} /> : <Texto tono="secundario">Preparando el entreno…</Texto>;
  }
  if (terminada) {
    return (
      <>
        <Texto estilo="subtitulo" encabezado>Entreno terminado</Texto>
        <Aviso tipo="info" mensaje="Guardado en el móvil. Se envía solo en cuanto haya conexión." />
        <Boton etiqueta="Volver a Hoy" grande onPress={() => router.dismissTo('/hoy')} />
      </>
    );
  }
  if (sesion && sesion.diaPlan !== null) {
    return (
      <>
        <Aviso tipo="info" mensaje={HAY_SESION_DEL_PLAN} />
        <Boton etiqueta="Ir a la sesión" onPress={() => router.replace('/sesion')} />
      </>
    );
  }

  const ejercicios = [...new Set([...series.map((s) => s.ejercicio), ...anadidos])];
  const fichas = new Map((biblioteca.data ?? []).map((e) => [e.idExterno, e]));
  const texto = sinTildes(busqueda.trim());
  const resultados = texto
    ? (biblioteca.data ?? []).filter((e) => !ejercicios.includes(e.idExterno) && coincideNombre(e, texto)).slice(0, MAX_RESULTADOS)
    : [];

  const recargar = async (uuid: string) => setSeries(await outbox.seriesValidas(uuid));
  const guardar = async (e: ObjetivoEjercicio, v: ValoresSerie, corrige?: SerieLocal) => {
    const actual = sesion ?? (await conMensaje(outbox.empezarSesion()));
    if (corrige) {
      await conMensaje(outbox.corregirSerie(actual.uuid, corrige.uuid, aDatos(e.idExterno, corrige.orden, v)));
    } else {
      const orden = Math.max(0, ...series.map((s) => s.orden)) + 1;
      const nueva = await conMensaje(outbox.registrarSerie(actual.uuid, aDatos(e.idExterno, orden, v)));
      Vibration.vibrate(VIBRACION_MS);
      alGuardarSerie();
      setRecien(nueva.uuid);
    }
    if (v.dolor !== undefined && v.dolor >= DOLOR_ALTO) alDolorAlto();
    setSesion(actual);
    await recargar(actual.uuid);
    setActivo(null);
  };
  const anular = async (s: SerieLocal) => {
    if (!sesion) return;
    // El ejercicio se queda a la vista aunque se anule su única serie.
    setAnadidos((a) => (a.includes(s.ejercicio) ? a : [...a, s.ejercicio]));
    await conMensaje(outbox.anularSerie(sesion.uuid, s.uuid));
    await recargar(sesion.uuid);
    setPorAnular(null);
  };
  const cerrar = async (descartar: boolean) => {
    if (!sesion) return;
    setError(undefined);
    try {
      // Con todo anulado no se puede descartar: se cierra y el servidor recibe las anulaciones.
      if (descartar) await outbox.descartarSesion(sesion.uuid).catch(() => outbox.cerrarSesion(sesion.uuid));
      else await outbox.cerrarSesion(sesion.uuid);
      if (descartar) router.dismissTo('/hoy');
      else setTerminada(true);
    } catch (e) {
      setError(mensajeDeRegistro(e));
    }
  };

  return (
    <>
      {/* Al buscar, lo de arriba se aparta (sin desmontarlo) y el teclado no tapa los resultados. */}
      <View style={texto ? estilos.oculto : estilos.bloques}>
      <Texto estilo="nota" tono="secundario">{NOTA_LIBRE}</Texto>
      {ejercicios.length === 0 ? <Expres alElegir={setAnadidos} /> : null}
      {ejercicios.map((id) => {
        const hechas = series.filter((s) => s.ejercicio === id);
        return (
          <BloqueEjercicio
            key={id}
            libre
            anterior={ultimaVez(id)}
            e={objetivoLibre(id, fichas.get(id), hechas)}
            carga={undefined}
            hechas={hechas}
            activo={pausada ? null : activo}
            porAnular={porAnular}
            alActivar={setActivo}
            alGuardar={guardar}
            alPedirAnular={setPorAnular}
            alAnular={anular}
            recien={recien}
            alDeshacer={() => {
              setRecien(null);
              alDeshacerSerie();
            }}
          />
        );
      })}
      </View>
      <CampoTexto etiqueta="Añadir ejercicio" valor={busqueda} alCambiar={setBusqueda} ayuda="Escribe parte del nombre." />
      {biblioteca.isError ? <Aviso tipo="aviso" mensaje="No se ha podido cargar la lista de ejercicios. Comprueba la conexión." /> : null}
      {resultados.map((e) => (
        <Boton
          key={e.idExterno}
          variante="secundario"
          etiqueta={e.nombre}
          etiquetaAccesible={`Añadir ${e.nombre}`}
          onPress={() => {
            setAnadidos((a) => [...a, e.idExterno]);
            setBusqueda('');
          }}
        />
      ))}
      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {sesion && !texto ? (
        descartando ? (
          <Confirmacion
            mensaje="¿Descartar el entreno? Sus series no se enviarán."
            etiquetaConfirmar="Sí, descartar"
            etiquetaCargando="Descartando…"
            cargando={false}
            alConfirmar={() => void cerrar(true)}
            alCancelar={() => setDescartando(false)}
          />
        ) : (
          <>
            <Boton etiqueta="Terminar entreno" onPress={() => void cerrar(false)} />
            <Boton variante="texto" etiqueta="Pausar y salir" onPress={() => router.back()} />
            <Boton variante="texto" etiqueta="Descartar entreno" onPress={() => setDescartando(true)} />
          </>
        )
      ) : null}
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    // La misma separación que la pantalla (hueco `s4`).
    bloques: { gap: tema.space.s4 },
    oculto: { display: 'none' },
  });
}

/** Entreno fuera del plan: eliges ejercicios sobre la marcha y se registra igual, con o sin conexión. */
export function EntrenoLibre() {
  const descanso = useDescansoDeSesion();
  const bloqueo = useBloqueoSalud();
  const [dolorAlto, setDolorAlto] = useState(false);
  const pie =
    dolorAlto || descanso.restanteMs !== null ? (
      <>
        {dolorAlto ? <AvisoDolorAlto alCerrar={() => setDolorAlto(false)} /> : null}
        {descanso.restanteMs === null ? null : <PanelDescanso descanso={descanso} restanteMs={descanso.restanteMs} />}
      </>
    ) : undefined;
  return (
    <Pantalla hueco="s4" pie={pie}>
      <EncabezadoAtras titulo="Entreno libre" />
      {bloqueo.data?.bloquea ? (
        <AvisoBloqueo nivel={bloqueo.data.nivel} />
      ) : (
        <ConOutbox>
          {(outbox) => (
            <Registro
              outbox={outbox}
              alGuardarSerie={descanso.empezar}
              alDeshacerSerie={() => {
                descanso.saltar();
                setDolorAlto(false);
              }}
              alDolorAlto={() => setDolorAlto(true)}
              pausada={dolorAlto}
            />
          )}
        </ConOutbox>
      )}
    </Pantalla>
  );
}
