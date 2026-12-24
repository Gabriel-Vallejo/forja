import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import type { PlanActual, Razon } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { Chips } from '../componentes/Chips';
import { ConConsulta } from '../componentes/ConConsulta';
import { CuerpoDoble } from '../componentes/CuerpoDoble';
import { InsigniaNivel } from '../componentes/InsigniaNivel';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { DibujoEjercicio } from '../plan/DibujoEjercicio';
import { etiquetaMusculo } from '../plan/musculos';
import { NOMBRE_ESTADO, numeroDeOrden, pesoCorporal, prescripcion } from '../plan/plan';
import { textoDolorRepetido, useDolorRepetido } from '../plan/dolorRepetido';
import { EXPLICACION_DISPONIBLE } from '../ia/disponible';
import { Explicacion } from '../plan/Explicacion';
import { HistorialEjercicio } from '../plan/HistorialEjercicio';
import { usePorQue } from '../plan/porQue';
import { trozosFuente } from '../plan/referencias';
import { Sustitutos } from '../plan/Sustitutos';
import { useCargasSiguientes } from '../registro/sincronizacion';
import { useSesion } from '../sesion/sesion';
import { formatoPeso, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

// Frente y espalda lado a lado: así se ve cualquier músculo, también gemelos o espalda.
const ANCHO_DIBUJO = 200;
const ANCHO_CUERPO = 104;

const PESTANAS = ['Por qué', 'Cómo se hace', 'Historial'] as const;
export const SIN_INSTRUCCIONES = 'Forja todavía no tiene instrucciones para este ejercicio.';
export const AVISO_INSTRUCCIONES = 'Redactado por Forja, sin revisar por un entrenador.';

/** Los pasos del ejercicio, que vienen con la biblioteca. */
function Instrucciones({ idExterno }: { idExterno: string }) {
  const { api } = useSesion();
  const estilos = crearEstilos(useTheme());
  const biblioteca = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  return (
    <ConConsulta consulta={biblioteca} cargando="Cargando los pasos…">
      {(ejercicios) => {
        const pasos = ejercicios.find((x) => x.idExterno === idExterno)?.instrucciones ?? [];
        if (pasos.length === 0) return <Texto tono="secundario">{SIN_INSTRUCCIONES}</Texto>;
        return (
          <>
            <View accessibilityRole="list" style={estilos.razon}>
              {pasos.map((paso, i) => (
                <View key={paso} style={estilos.paso}>
                  <Texto estilo="dataMedio" tono="secundario">{String(i + 1)}</Texto>
                  <View style={estilos.fuente}>
                    <Texto>{paso}</Texto>
                  </View>
                </View>
              ))}
            </View>
            <Texto estilo="mini" tono="secundario">{AVISO_INSTRUCCIONES}</Texto>
          </>
        );
      }}
    </ConConsulta>
  );
}

interface PropsEjercicio {
  dia: number;
  idExterno: string;
}

function Detalle({ plan, dia, idExterno }: PropsEjercicio & { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cargas = useCargasSiguientes(plan);
  useUnidad();
  const dolor = useDolorRepetido().get(idExterno);
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Por qué');
  const ejercicios = plan.dias.find((d) => d.dia === dia)?.ejercicios ?? [];
  const indice = ejercicios.findIndex((e) => e.idExterno === idExterno);
  const e = ejercicios[indice];
  if (!e) return <Aviso tipo="aviso" mensaje="Este ejercicio ya no está en tu plan." />;
  const carga = cargas.get(e.idExterno) ?? e.cargaKg;
  const casillas = [
    { nombre: 'Series', valor: String(e.series) },
    { nombre: 'Reps', valor: `${e.repeticionesMin}-${e.repeticionesMax}` },
    { nombre: 'RIR', valor: String(e.rirObjetivo) },
    { nombre: 'Carga', valor: pesoCorporal(e) ? 'tu peso' : carga === undefined ? 'elige' : formatoPeso(carga) },
  ];

  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" centrado>{`Día ${dia} · ejercicio ${numeroDeOrden(indice)}`}</Texto>
      <Texto estilo="ejercicio" encabezado centrado>{e.nombre.toUpperCase()}</Texto>
      <View style={estilos.ficha}>
        <DibujoEjercicio idExterno={e.idExterno} ancho={ANCHO_DIBUJO} />
        <CuerpoDoble musculos={e.musculos} ancho={ANCHO_CUERPO} hueco={tema.space.s4} />
        <Chips textos={e.musculos.map(etiquetaMusculo)} />
      </View>
      <View style={estilos.casillas} accessible accessibilityLabel={prescripcion(e, cargas.get(e.idExterno))}>
        {casillas.map((c) => (
          <View key={c.nombre} style={estilos.casilla}>
            <Texto estilo="mini" tono="secundario">{c.nombre}</Texto>
            <Texto estilo="dataMedio" peso="700">{c.valor}</Texto>
          </View>
        ))}
      </View>
      <Segmentado etiqueta="Ficha" opciones={PESTANAS} valor={pestana} alElegir={setPestana} />
      {pestana === 'Cómo se hace' ? (
        <View style={estilos.tarjeta}>
          <Instrucciones idExterno={idExterno} />
        </View>
      ) : null}
      {pestana === 'Historial' ? (
        <View style={estilos.tarjeta} accessibilityLabel="Historial">
          <HistorialEjercicio idExterno={idExterno} />
        </View>
      ) : null}
      {pestana === 'Por qué' ? (
      <View style={estilos.tarjeta} accessibilityLabel="Qué toca">
        <View style={estilos.cabecera}>
          <Texto estilo="etiquetaEstrecha" tono="secundario">Qué toca</Texto>
          <View style={estilos.estado}>
            <Texto estilo="mini">{NOMBRE_ESTADO[e.estado]}</Texto>
          </View>
        </View>
        <Texto estilo="texto">{e.motivo}</Texto>
      </View>
      ) : null}
      {dolor ? (
        <View style={estilos.tarjeta} accessibilityLabel="Te ha dolido">
          <Aviso
            tipo="aviso"
            mensaje={`${textoDolorRepetido(dolor)}. Puedes cambiarlo por otro de su mismo movimiento; antes verás cómo queda el plan.`}
          />
          <Boton
            variante="secundario"
            etiqueta="Ver con qué cambiarlo"
            onPress={() => router.push({ pathname: '/vista-previa', params: { tipo: 'reemplazar', id: idExterno } })}
          />
        </View>
      ) : null}
      {pestana === 'Por qué' ? <PorQue plan={plan.uuid} dia={dia} idExterno={idExterno} /> : null}
      <Boton etiqueta="Empezar" onPress={() => router.push('/sesion')} />
      <View style={estilos.tarjeta} accessibilityLabel="Sustitutos">
        <Texto estilo="etiquetaEstrecha" tono="secundario">Sustitutos</Texto>
        <Sustitutos idExterno={idExterno} />
      </View>
      <Ajustar idExterno={idExterno} />
    </>
  );
}

const AJUSTES_EJERCICIO = [
  { tipo: 'mas', etiqueta: 'Una serie más' },
  { tipo: 'menos', etiqueta: 'Una serie menos' },
  { tipo: 'reemplazar', etiqueta: 'Reemplazar' },
  { tipo: 'no_recomendar', etiqueta: 'No recomendar' },
] as const;

/** Ajustes del ejercicio (PRD v0.1): cada uno abre la vista previa del plan con el cambio, sin guardar nada. */
function Ajustar({ idExterno }: { idExterno: string }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.tarjeta} accessibilityLabel="Ajustar este ejercicio">
      <Texto estilo="etiquetaEstrecha" tono="secundario">Ajustar este ejercicio</Texto>
      <Texto estilo="nota" tono="secundario">Antes de guardar verás cómo queda el plan.</Texto>
      {AJUSTES_EJERCICIO.map((a) => (
        <Boton
          key={a.tipo}
          variante="secundario"
          etiqueta={a.etiqueta}
          onPress={() => router.push({ pathname: '/vista-previa', params: { tipo: a.tipo, id: idExterno } })}
        />
      ))}
    </View>
  );
}

/** «Por qué este ejercicio»: cada razón con su fuente y su nivel (PRD v0.1). */
function PorQue({ plan, dia, idExterno }: PropsEjercicio & { plan: string }) {
  const estilos = crearEstilos(useTheme());
  const consulta = usePorQue(plan, dia, idExterno);
  return (
    <View style={estilos.tarjeta} accessibilityLabel="Por qué este ejercicio">
      <Texto estilo="etiquetaEstrecha" tono="secundario">Por qué este ejercicio</Texto>
      <ConConsulta consulta={consulta} cargando="Buscando por qué…">
        {(razones) =>
          razones.length === 0 ? (
            <Texto tono="secundario">No hay razones guardadas para este ejercicio.</Texto>
          ) : (
            <>
              {razones.map((r) => <FilaRazon key={`${r.codigo}-${r.texto}`} razon={r} />)}
              {EXPLICACION_DISPONIBLE ? <Explicacion dia={dia} idExterno={idExterno} razones={razones} /> : null}
            </>
          )
        }
      </ConConsulta>
    </View>
  );
}

// Sin navegador no hay nada que hacer: la cita sigue a la vista para buscarla a mano.
const abrir = (url: string) => void Linking.openURL(url).catch(() => undefined);

function FilaRazon({ razon }: { razon: Razon }) {
  const estilos = crearEstilos(useTheme());
  const trozos = trozosFuente(razon.fuente);
  const articulo = trozos.find((t) => t.url)?.url;
  return (
    <View style={estilos.razon}>
      <Texto estilo="texto">{razon.texto}</Texto>
      <View style={estilos.pie}>
        <Texto estilo="mini" tono="secundario" estiloExtra={estilos.fuente}>
          {trozos.map(({ texto, url }) =>
            url ? (
              <Text key={texto} style={estilos.enlace} accessibilityRole="link" onPress={() => abrir(url)}>
                {texto}
              </Text>
            ) : (
              texto
            ),
          )}
        </Texto>
        <InsigniaNivel nivel={razon.nivel} alTocar={articulo ? () => abrir(articulo) : undefined} />
      </View>
    </View>
  );
}

export function Ejercicio({ dia, idExterno }: PropsEjercicio) {
  const router = useRouter();
  return (
    <Pantalla hueco="s3">
      <BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />
      <ConPlan>{(plan) => <Detalle plan={plan} dia={dia} idExterno={idExterno} />}</ConPlan>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    ficha: { ...estiloTarjeta(tema), alignItems: 'center', gap: tema.space.s3, padding: tema.space.s4 },
    casillas: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    casilla: { ...estiloTarjeta(tema), flexGrow: 1, alignItems: 'center', paddingVertical: tema.space.s2, paddingHorizontal: tema.space.s2 },
    tarjeta: {
      gap: tema.space.s25,
      paddingVertical: tema.space.s35,
      paddingHorizontal: tema.space.s4,
      ...estiloTarjeta(tema),
    },
    cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    razon: { gap: tema.space.s1 },
    paso: { flexDirection: 'row', gap: tema.space.s2 },
    pie: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    fuente: { flexShrink: 1 },
    enlace: { color: tema.color.onBackground, textDecorationLine: 'underline' },
    estado: {
      paddingHorizontal: tema.space.s15,
      paddingVertical: tema.space.s05,
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceVariant,
      borderWidth: tema.border.control,
      borderColor: tema.color.onSurfaceVariant,
    },
  });
}
