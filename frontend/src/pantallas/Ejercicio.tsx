import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { PlanActual, Razon } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { Chips } from '../componentes/Chips';
import { ConConsulta } from '../componentes/ConConsulta';
import { CuerpoDoble } from '../componentes/CuerpoDoble';
import { InsigniaNivel } from '../componentes/InsigniaNivel';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { cabeJuntoAlCuerpo } from '../plan/anchoFicha';
import { etiquetaMusculo } from '../plan/musculos';
import { NOMBRE_ESTADO, numeroDeOrden, prescripcion } from '../plan/plan';
import { textoDolorRepetido, useDolorRepetido } from '../plan/dolorRepetido';
import { EXPLICACION_DISPONIBLE } from '../ia/disponible';
import { Explicacion } from '../plan/Explicacion';
import { HistorialEjercicio } from '../plan/HistorialEjercicio';
import { usePorQue } from '../plan/porQue';
import { trozosFuente } from '../plan/referencias';
import { Sustitutos } from '../plan/Sustitutos';
import { useCargasSiguientes } from '../registro/sincronizacion';
import { useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

// Frente y espalda lado a lado: así se ve cualquier músculo, también gemelos o espalda.
const ANCHO_CUERPO = 56;

const PESTANAS = ['Por qué', 'Cómo se hace', 'Historial'] as const;
export const SIN_INSTRUCCIONES = 'Forja todavía no tiene instrucciones con licencia para este ejercicio, y no se las inventa.';

interface PropsEjercicio {
  dia: number;
  idExterno: string;
}

function Detalle({ plan, dia, idExterno }: PropsEjercicio & { plan: PlanActual }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const ventana = useWindowDimensions();
  const cargas = useCargasSiguientes(plan);
  useUnidad();
  const dolor = useDolorRepetido().get(idExterno);
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Por qué');
  const ejercicios = plan.dias.find((d) => d.dia === dia)?.ejercicios ?? [];
  const indice = ejercicios.findIndex((e) => e.idExterno === idExterno);
  const e = ejercicios[indice];
  if (!e) return <Aviso tipo="aviso" mensaje="Este ejercicio ya no está en tu plan." />;
  // Lo que no es columna de texto: márgenes de pantalla y ficha, hueco y las dos figuras.
  const ocupado = tema.space.s4 * 4 + tema.space.s3 + ANCHO_CUERPO * 2 + tema.space.s2;
  const alLado = cabeJuntoAlCuerpo(e.nombre.toUpperCase(), ventana.width, ocupado, tema.type.ejercicio.size, ventana.fontScale);

  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" centrado>{`Día ${dia} · ejercicio ${numeroDeOrden(indice)}`}</Texto>
      <View style={[estilos.ficha, !alLado && estilos.fichaApilada]}>
        <View style={alLado ? estilos.fichaTextos : estilos.fichaTextosApilados}>
          <Texto estilo="ejercicio" encabezado>{e.nombre.toUpperCase()}</Texto>
          <Texto estilo="data" tono="secundario">{prescripcion(e, cargas.get(e.idExterno))}</Texto>
          <Chips textos={e.musculos.map(etiquetaMusculo)} />
        </View>
        <CuerpoDoble musculos={e.musculos} ancho={ANCHO_CUERPO} />
      </View>
      <View accessibilityRole="tablist" accessibilityLabel="Ficha" style={estilos.pestanas}>
        {PESTANAS.map((nombre) => (
          <Pressable
            key={nombre}
            accessibilityRole="tab"
            accessibilityState={{ selected: pestana === nombre }}
            onPress={() => setPestana(nombre)}
            style={[estilos.pestana, pestana === nombre && estilos.pestanaActiva]}
          >
            <Texto estilo="nota" peso="700" tono={pestana === nombre ? 'principal' : 'secundario'}>{nombre}</Texto>
          </Pressable>
        ))}
      </View>
      {pestana === 'Cómo se hace' ? (
        <View style={estilos.tarjeta}>
          <Texto tono="secundario">{SIN_INSTRUCCIONES}</Texto>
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
    ficha: {
      flexDirection: 'row',
      gap: tema.space.s3,
      padding: tema.space.s4,
      borderRadius: tema.radius.md,
      backgroundColor: tema.color.surface,
      overflow: 'hidden',
    },
    fichaApilada: { flexDirection: 'column', alignItems: 'center' },
    fichaTextos: { flex: 1, gap: tema.space.s2 },
    fichaTextosApilados: { alignSelf: 'stretch', gap: tema.space.s2 },
    tarjeta: {
      gap: tema.space.s25,
      paddingVertical: tema.space.s35,
      paddingHorizontal: tema.space.s4,
      borderRadius: tema.radius.md,
      backgroundColor: tema.color.surface,
    },
    pestanas: { flexDirection: 'row', borderBottomWidth: tema.border.fino, borderBottomColor: tema.color.surfaceVariant },
    pestana: { flexGrow: 1, minHeight: tema.hit.icono, alignItems: 'center', justifyContent: 'center', borderBottomWidth: tema.border.foco, borderBottomColor: 'transparent' },
    pestanaActiva: { borderBottomColor: tema.color.primary },
    cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    razon: { gap: tema.space.s1 },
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
