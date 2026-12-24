import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { CuestionarioCribado, PreguntaCribado, ResultadoCribado, SolicitudCribado } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { Cabecera } from '../componentes/Cabecera';
import { ConConsulta } from '../componentes/ConConsulta';
import { Pantalla } from '../componentes/Pantalla';
import { SiNo } from '../componentes/SiNo';
import { Texto } from '../componentes/Texto';
import { Veredicto } from '../componentes/Veredicto';
import { CLAVE_BLOQUEO, usePreguntasCribado } from '../limitaciones/consultas';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';
import { ConConsentimiento } from './ConConsentimiento';

type Mapa = Readonly<Record<string, boolean>>;

/** Las semanas las dice el backend (`RespuestasCribado.SEMANAS_RECIENTE`): aquí no se repite el número. */
const ayudaReciente = (semanas: number) => `Cuenta lo de ${semanas === 1 ? 'la última semana' : `las últimas ${semanas} semanas`}.`;

function Resultado({ resultado, alVolver, alRepetir }: { resultado: ResultadoCribado; alVolver: () => void; alRepetir: () => void }) {
  const motivos = resultado.motivos.map((texto) => ({ texto }));
  return (
    <>
      {resultado.nivel === 'seguir' ? (
        <Veredicto tono="ok" titulo="Puedes seguir" texto="Con lo que has contestado, nada te impide usar Forja." />
      ) : null}
      {resultado.nivel === 'consultar_profesional' ? (
        <Veredicto
          tono="aviso"
          titulo="Habla con un profesional antes de entrenar"
          texto="Esto no te impide usar Forja, pero conviene que lo consultes con un profesional sanitario."
          motivos={motivos}
        />
      ) : null}
      {resultado.nivel === 'parar_urgencias' ? (
        <Veredicto tono="urgente" titulo="No entrenes hoy y acude a urgencias" motivos={motivos} />
      ) : null}
      {resultado.nivel === 'seguir' ? <Boton etiqueta="Listo" onPress={alVolver} /> : null}
      {resultado.nivel === 'consultar_profesional' ? <Boton etiqueta="Entendido" onPress={alVolver} /> : null}
      <Boton variante="secundario" etiqueta="Volver a contestar" onPress={alRepetir} />
    </>
  );
}

/** Las respuestas viven solo en este estado: no se guardan en ningún sitio (datos de salud, ADR 0004). */
function Cuestionario({ cuestionario: { preguntas, semanasReciente } }: { cuestionario: CuestionarioCribado }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const { api } = useSesion();
  const consultas = useQueryClient();
  const [respuestas, setRespuestas] = useState<Mapa>({});
  const [recientes, setRecientes] = useState<Mapa>({});
  const envio = useMutation({ mutationFn: (solicitud: SolicitudCribado) => api.cribar(solicitud),
    // El backend ha puesto o levantado el bloqueo de «generar plan».
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_BLOQUEO }),
  });

  const contestar = (p: PreguntaCribado, valor: boolean) => {
    setRespuestas({ ...respuestas, [p.codigo]: valor });
    // Un «no» no puede ser reciente: se olvida la respuesta anterior y se vuelve a preguntar si cambia a sí.
    if (!valor) setRecientes(Object.fromEntries(Object.entries(recientes).filter(([codigo]) => codigo !== p.codigo)));
  };
  const completo = preguntas.every(
    (p) => respuestas[p.codigo] !== undefined && (!p.admiteReciente || !respuestas[p.codigo] || recientes[p.codigo] !== undefined),
  );
  const enviar = () =>
    envio.mutate({
      respuestas,
      recientes: preguntas.filter((p) => p.admiteReciente && respuestas[p.codigo] && recientes[p.codigo]).map((p) => p.codigo),
    });
  const repetir = () => {
    setRespuestas({});
    setRecientes({});
    envio.reset();
  };

  const contestadas = preguntas.filter((p) => respuestas[p.codigo] !== undefined).length;

  if (envio.data) return <Resultado resultado={envio.data} alVolver={() => router.back()} alRepetir={repetir} />;
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">{`${contestadas} de ${preguntas.length} contestadas`}</Texto>
      <View style={estilos.carril}>
        <View style={[estilos.avance, { width: `${(contestadas / Math.max(1, preguntas.length)) * 100}%` }]} />
      </View>
      <Texto estilo="seccion" encabezado>Queremos saber si hay algo que debamos tener en cuenta.</Texto>
      <Texto estilo="texto" tono="secundario">Contesta las siete. Tus respuestas no se guardan: solo sirven para darte el resultado.</Texto>
      {preguntas.map((p) => (
        <Pregunta
          key={p.codigo}
          pregunta={p}
          semanasReciente={semanasReciente}
          respuesta={respuestas[p.codigo]}
          reciente={recientes[p.codigo]}
          alContestar={(v) => contestar(p, v)}
          alMarcarReciente={(v) => setRecientes({ ...recientes, [p.codigo]: v })}
        />
      ))}
      {envio.isError ? <Aviso tipo="error" mensaje={mensajeDeError(envio.error)} /> : null}
      <Boton
        grande
        etiqueta="Ver resultado"
        etiquetaCargando="Calculando…"
        cargando={envio.isPending}
        deshabilitado={!completo}
        onPress={enviar}
      />
      <Texto estilo="mini" tono="secundario">Si aparece una bandera roja, Forja te indicará cuándo consultar con un profesional.</Texto>
    </>
  );
}

interface PropsPregunta {
  pregunta: PreguntaCribado;
  semanasReciente: number;
  respuesta: boolean | undefined;
  reciente: boolean | undefined;
  alContestar: (valor: boolean) => void;
  alMarcarReciente: (valor: boolean) => void;
}

function Pregunta({ pregunta, semanasReciente, respuesta, reciente, alContestar, alMarcarReciente }: PropsPregunta) {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.tarjeta}>
      <SiNo etiqueta={pregunta.texto} valor={respuesta} alCambiar={alContestar} />
      {pregunta.admiteReciente && respuesta ? (
        <SiNo etiqueta="¿Fue hace poco?" ayuda={ayudaReciente(semanasReciente)} valor={reciente} alCambiar={alMarcarReciente} />
      ) : null}
    </View>
  );
}

export function Cribado() {
  const router = useRouter();
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <Cabecera derecha={<BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />} />
      <Texto estilo="pantalla" encabezado>Antes de crear tu plan</Texto>
      <ConConsentimiento>
        <Preguntas />
      </ConConsentimiento>
    </Pantalla>
  );
}

function Preguntas() {
  const preguntas = usePreguntasCribado();
  return <ConConsulta consulta={preguntas} cargando="Cargando las preguntas…">{(cuestionario) => <Cuestionario cuestionario={cuestionario} />}</ConConsulta>;
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    carril: { height: tema.space.s1, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant },
    avance: { height: tema.space.s1, borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
    tarjeta: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.outline, backgroundColor: tema.color.surface },
  });
}
