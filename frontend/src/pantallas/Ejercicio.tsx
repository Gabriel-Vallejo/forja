import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { PlanActual, Razon } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { Chips } from '../componentes/Chips';
import { ConConsulta } from '../componentes/ConConsulta';
import { NOMBRE_GRUPO } from '../componentes/cuerpoTrazados';
import { Emblema } from '../componentes/Emblema';
import { FiguraSesion } from '../componentes/FiguraSesion';
import { Icono } from '../componentes/Icono';
import { InsigniaNivel } from '../componentes/InsigniaNivel';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { useLetraGrande } from '../componentes/letraGrande';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { tieneHombros, useConCabezas } from '../plan/cabezas';
import { DibujoEjercicio } from '../plan/DibujoEjercicio';
import { NOMBRE_ESTADO, numeroDeOrden, prescripcion, usePlanActual } from '../plan/plan';
import { textoDolorRepetido, useDolorRepetido } from '../plan/dolorRepetido';
import { EXPLICACION_DISPONIBLE } from '../ia/disponible';
import { Explicacion } from '../plan/Explicacion';
import { HistorialEjercicio } from '../plan/HistorialEjercicio';
import { usePorQue } from '../plan/porQue';
import { trozosFuente } from '../plan/referencias';
import { Sustitutos } from '../plan/Sustitutos';
import { useRangos } from '../rango/consultas';
import { nombreRango, tipoEmblema } from '../rango/rango';
import { FOTOS } from '../recursos';
import { useCargasSiguientes } from '../registro/sincronizacion';
import { useSesion } from '../sesion/sesion';
import { useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

const ANCHO_DIBUJO = 200;
const ANCHO_CUERPO = 220;
const CHEVRON = 18;
const EMBLEMA = 40;

const PESTANAS = ['Info', 'Por qué', 'Historial'] as const;
/** Ancho útil (ya descontada la letra del sistema) para dos botones grandes en fila. */
const ANCHO_MINIMO_DOS_BOTONES = 300;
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
            <Texto estilo="seccion" encabezado>Instrucciones</Texto>
            <View accessibilityRole="list" style={estilos.razon}>
              {pasos.map((paso, i) => (
                <View key={paso} style={estilos.paso}>
                  <View style={estilos.numero}>
                    <Texto estilo="dataMini">{String(i + 1)}</Texto>
                  </View>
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

/** El rango de este ejercicio, solo si tiene tabla y marca; nunca uno inventado. */
function RangoDelEjercicio({ nombre }: { nombre: string }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { musculos } = useRangos();
  const marca = Object.values(musculos).flatMap((m) => m.ejercicios).find((x) => x.nombre === nombre);
  if (!marca || marca.tipo === 'sin') return null;
  const tipo = tipoEmblema(marca.tipo);
  const color = tema.rango[tipo];
  const titulo = `${nombreRango(marca.tipo, marca.grado).toUpperCase()} en este ejercicio`;
  const detalle = `Mejor serie ${marca.serie}${marca.top === undefined ? '' : ` · top ${marca.top} %`}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${detalle}`}
      onPress={() => router.navigate('/progreso')}
      style={[estilos.rango, { backgroundColor: color.fondo, borderColor: color.borde }]}
    >
      <Emblema tipo={tipo} grado={marca.grado} tam={EMBLEMA} />
      <View style={estilos.rotulo}>
        <Texto estilo="texto" peso="700" color={color.texto}>{titulo}</Texto>
        <Texto estilo="dataMini" tono="secundario">{detalle}</Texto>
      </View>
      <Icono nombre="chevron" tam={CHEVRON} color={color.texto} />
    </Pressable>
  );
}

/** Lo que suma cada serie a cada músculo: entera al principal, media a los que ayudan. */
function CuentaPorSerie({ musculos }: { musculos: PlanActual['dias'][number]['ejercicios'][number]['musculos'] }) {
  const estilos = crearEstilos(useTheme());
  const grande = useLetraGrande();
  if (musculos.length === 0) return null;
  return (
    <View style={estilos.tarjeta}>
      <Texto estilo="seccion" encabezado>Músculos implicados</Texto>
      <Texto estilo="mini" tono="secundario">Lo que suma cada serie a cada músculo.</Texto>
      {musculos.map((m) => {
        const primario = m.rol === 'primario';
        return (
          <View key={m.grupo} style={[estilos.musculo, grande && estilos.musculoGrande]} accessible accessibilityLabel={`${NOMBRE_GRUPO[m.grupo]}: ${primario ? '1 serie' : 'media serie'}`}>
            <Texto estilo="texto" estiloExtra={grande ? estilos.nombreEntero : estilos.nombreMusculo}>{NOMBRE_GRUPO[m.grupo]}</Texto>
            <View style={estilos.pista}>
              <View style={[estilos.barra, primario ? null : estilos.barraMedia]} />
            </View>
            <Texto estilo="dataMedio">{primario ? '1' : '½'}</Texto>
          </View>
        );
      })}
    </View>
  );
}

/** La ilustración no pasa de este lado: el archivo mide 720 px. */
const ANCHO_ILUSTRACION = 320;

function Detalle({ plan, dia, idExterno }: PropsEjercicio & { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cargas = useCargasSiguientes(plan);
  const { width } = useWindowDimensions();
  const lado = Math.min(width - 2 * tema.space.s4, ANCHO_ILUSTRACION);
  useUnidad();
  const dolor = useDolorRepetido().get(idExterno);
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Info');
  const e = plan.dias.find((d) => d.dia === dia)?.ejercicios.find((x) => x.idExterno === idExterno);
  const conCabezas = useConCabezas(e !== undefined && tieneHombros(e.musculos));
  if (!e) return <Aviso tipo="aviso" mensaje="Este ejercicio ya no está en tu plan." />;

  return (
    <>
      {FOTOS[idExterno] ? (
        <Image source={FOTOS[idExterno]} accessibilityRole="image" accessibilityLabel={`Ilustración de ${e.nombre}`} resizeMode="cover" style={[estilos.ilustracion, { width: lado, height: lado }]} />
      ) : null}
      <View style={estilos.ficha}>
        <FiguraSesion musculos={conCabezas(idExterno, e.musculos)} ancho={ANCHO_CUERPO} />
      </View>
      <Texto estilo="dataMini" tono="secundario" centrado>{prescripcion(e, cargas.get(e.idExterno))}</Texto>
      <Chips textos={e.musculos.map((m) => NOMBRE_GRUPO[m.grupo])} />
      <RangoDelEjercicio nombre={e.nombre} />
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
      <Segmentado etiqueta="Ficha" opciones={PESTANAS} valor={pestana} alElegir={setPestana} />
      {pestana === 'Info' ? (
        <>
          <CuentaPorSerie musculos={e.musculos} />
          <View style={estilos.tarjeta}>
            <View style={estilos.dibujo}>
              <DibujoEjercicio idExterno={idExterno} ancho={ANCHO_DIBUJO} />
            </View>
            <Instrucciones idExterno={idExterno} />
          </View>
        </>
      ) : null}
      {pestana === 'Historial' ? (
        <View style={estilos.tarjeta} accessibilityLabel="Historial">
          <HistorialEjercicio idExterno={idExterno} />
        </View>
      ) : null}
      {pestana === 'Por qué' ? (
        <>
          <PorQue plan={plan.uuid} dia={dia} idExterno={idExterno} />
          <View style={estilos.tarjeta} accessibilityLabel="Qué toca">
            <View style={estilos.cabecera}>
              <Texto estilo="etiquetaEstrecha" tono="secundario">Qué toca</Texto>
              <View style={estilos.estado}>
                <Texto estilo="mini">{NOMBRE_ESTADO[e.estado]}</Texto>
              </View>
            </View>
            <Texto estilo="texto">{e.motivo}</Texto>
          </View>
        </>
      ) : null}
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
      <View style={estilos.cabecera}>
        <Texto estilo="etiquetaEstrecha" tono="secundario">Por qué está</Texto>
        {consulta.data?.porQue[0] ? <NivelDe razon={consulta.data.porQue[0]} /> : null}
      </View>
      <ConConsulta consulta={consulta} cargando="Buscando por qué…">
        {({ porQue: razones, alternativas = [] }) =>
          razones.length === 0 ? (
            <Texto tono="secundario">No hay razones guardadas para este ejercicio.</Texto>
          ) : (
            <>
              {razones.map((r, i) => <FilaRazon key={`${r.codigo}-${r.texto}`} razon={r} principal={i === 0} />)}
              {EXPLICACION_DISPONIBLE ? <Explicacion dia={dia} idExterno={idExterno} razones={razones} /> : null}
              {alternativas.map((a) => (
                <View key={a.alternativa} style={estilos.razon}>
                  <Texto estilo="texto" peso="700">{`Frente a ${a.nombreAlternativa}`}</Texto>
                  <Texto estilo="nota" tono="secundario">{a.mensaje}</Texto>
                </View>
              ))}
            </>
          )
        }
      </ConConsulta>
    </View>
  );
}

// Sin navegador no hay nada que hacer: la cita sigue a la vista para buscarla a mano.
const abrir = (url: string) => void Linking.openURL(url).catch(() => undefined);

/** El nivel de una razón; si cita un artículo, lo abre. */
function NivelDe({ razon }: { razon: Razon }) {
  const articulo = trozosFuente(razon.fuente).find((t) => t.url)?.url;
  return <InsigniaNivel nivel={razon.nivel} alTocar={articulo ? () => abrir(articulo) : undefined} />;
}

/** La primera razón lleva su nivel en la cabecera de la tarjeta. */
function FilaRazon({ razon, principal }: { razon: Razon; principal: boolean }) {
  const estilos = crearEstilos(useTheme());
  const trozos = trozosFuente(razon.fuente);
  return (
    <View style={estilos.razon}>
      <Texto estilo="texto">{razon.texto}</Texto>
      <View style={estilos.pie}>
        <Texto estilo="mini" tono="secundario" estiloExtra={estilos.fuente}>
          {'Fuente: '}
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
        {principal ? null : <NivelDe razon={razon} />}
      </View>
    </View>
  );
}

export function Ejercicio({ dia, idExterno }: PropsEjercicio) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const ejercicios = usePlanActual().data?.dias.find((d) => d.dia === dia)?.ejercicios ?? [];
  const indice = ejercicios.findIndex((e) => e.idExterno === idExterno);
  const esta = indice >= 0;
  const { width, fontScale } = useWindowDimensions();
  // Lado a lado solo si «Reemplazar» y «Empezar» caben enteros.
  const apilar = width / fontScale < ANCHO_MINIMO_DOS_BOTONES;
  return (
    <Pantalla
      hueco="s3"
      bordes={['top', 'left', 'right']}
      barra={<BarraDeVuelta activo="entreno" />}
      pie={
        esta ? (
          <View style={[estilos.acciones, apilar && estilos.apiladas]}>
            <View style={apilar ? null : estilos.accion}>
              <Boton
                variante="secundario"
                grande
                etiqueta="Reemplazar"
                onPress={() => router.push({ pathname: '/vista-previa', params: { tipo: 'reemplazar', id: idExterno } })}
              />
            </View>
            <View style={apilar ? null : estilos.accion}>
              <Boton grande etiqueta="Empezar" onPress={() => router.push('/sesion')} />
            </View>
          </View>
        ) : null
      }
    >
      <View style={estilos.encabezado}>
        <BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />
        {esta ? (
          <View style={estilos.rotulo}>
            <Texto estilo="heading" encabezado centrado>{ejercicios[indice]!.nombre}</Texto>
            <Texto estilo="etiquetaEstrecha" tono="secundario" centrado>{`Día ${dia} · ejercicio ${numeroDeOrden(indice)}`}</Texto>
          </View>
        ) : <View style={estilos.rotulo} />}
        {/* Del ancho del botón de volver, para que el título quede centrado. */}
        <View style={estilos.contrapeso} />
      </View>
      <ConPlan>{(plan) => <Detalle plan={plan} dia={dia} idExterno={idExterno} />}</ConPlan>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    encabezado: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    contrapeso: { width: tema.hit.icono },
    rotulo: { flex: 1 },
    ilustracion: { alignSelf: 'center', borderRadius: tema.radius.hoja },
    ficha: { ...estiloTarjeta(tema), alignItems: 'center', paddingVertical: tema.space.s3, borderRadius: tema.radius.hoja },
    numero: { width: tema.space.s6, height: tema.space.s6, borderRadius: tema.radius.xl, borderWidth: tema.border.control, borderColor: tema.color.primary, alignItems: 'center', justifyContent: 'center' },
    rango: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s25, borderWidth: tema.border.fino, borderRadius: tema.radius.md },
    musculo: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    // Mitad nombre y mitad barra: con un ancho fijo, «Isquiotibiales» se partía.
    nombreMusculo: { flex: 1 },
    // Con la letra grande el nombre va en su línea y la barra debajo: en media fila, «Cuádriceps» se partía.
    musculoGrande: { flexWrap: 'wrap' },
    nombreEntero: { width: '100%' },
    pista: { flex: 1, height: tema.space.s2, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceHighest },
    barra: { width: '100%', height: '100%', borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
    barraMedia: { width: '50%', backgroundColor: tema.color.secondary },
    dibujo: { alignItems: 'center' },
    acciones: { flexDirection: 'row', gap: tema.space.s3 },
    apiladas: { flexDirection: 'column' },
    accion: { flex: 1 },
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
