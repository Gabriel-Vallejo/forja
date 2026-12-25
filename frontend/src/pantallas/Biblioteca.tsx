import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ErrorApi } from '../api/errores';
import type { EjercicioBiblioteca } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { ConConsulta } from '../componentes/ConConsulta';
import { FigurasDeMusculos } from '../componentes/FigurasDeMusculos';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { FotoEjercicio } from '../componentes/FotoEjercicio';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion } from '../componentes/Seleccion';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { coincideNombre, NOMBRE_MATERIAL, NOMBRE_MUSCULO, nombreMaterial, nombreMusculo, sinTildes } from '../plan/nombresCatalogo';
import { Sustitutos } from '../plan/Sustitutos';
import { musculosDeVolumen } from '../plan/volumenCuerpo';
import { useResumenProgreso } from '../progreso/resumen';
import { useSesion } from '../sesion/sesion';
import { texto, type Theme, useTheme } from '../theme';

export const SIN_RESULTADOS = 'Ningún ejercicio coincide. Quita algún filtro.';
export const SIN_SERVIDOR = 'El servidor todavía no tiene la biblioteca: llegará cuando se actualice.';
const POR_TANDA = 30;
const ICONO_BUSCAR = 20;
const ANCHO_FIGURA = 110;
const CHEVRON = 18;
/** Los filtros rápidos: cada uno junta los músculos del catálogo de su zona. */
const ZONAS_RAPIDAS: Readonly<Record<string, readonly string[]>> = {
  Pecho: ['pecho'],
  Espalda: ['dorsales', 'espalda_media', 'trapecio', 'lumbares'],
  Pierna: ['cuadriceps', 'isquiotibiales', 'gluteos', 'aductores', 'abductores', 'gemelos'],
  Hombro: ['hombros', 'deltoides_anterior', 'deltoides_lateral', 'deltoides_posterior'],
  Core: ['abdominales'],
};
const COMPUESTOS = ['sentadilla', 'bisagra', 'zancada', 'empuje', 'traccion'];

/** «Compuesto» o «Aislamiento» según el patrón; del resto (core, cardio…) no se dice nada. */
const tipoDe = (patron: string) =>
  patron.startsWith('aislamiento') ? 'Aislamiento' : COMPUESTOS.some((p) => sinTildes(patron).startsWith(p)) ? 'Compuesto' : undefined;
const UN_DIA_MS = 24 * 60 * 60 * 1000;
const NO_ENCONTRADO = 404;

const lista = (codigos: readonly string[], nombre: (c: string) => string) => codigos.map(nombre).join(', ');

function Fila({ e }: { e: EjercicioBiblioteca }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [abierto, setAbierto] = useState(false);
  const datos = [lista(e.musculosPrimarios, nombreMusculo), tipoDe(e.patron), lista(e.material, nombreMaterial)].filter(Boolean).join(' · ');
  const musculos = musculosDeVolumen(e.musculosPrimarios.map((musculo) => ({ musculo, ponderadas: 1 })));
  return (
    <View style={[estilos.tarjeta, abierto && estilos.abierta]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={e.nombre}
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto(!abierto)}
        style={estilos.cabecera}
      >
        <FotoEjercicio id={e.idExterno} musculos={musculos} />
        <View style={estilos.nombre}>
          <Texto estilo="texto" peso="700">{e.nombre}</Texto>
          <Texto estilo="mini" tono="secundario">{datos}</Texto>
        </View>
        <Icono nombre="chevron" tam={CHEVRON} color={tema.color.onSurfaceVariant} />
      </Pressable>
      {abierto ? (
        <>
          <View style={estilos.figura}>
            <FigurasDeMusculos musculos={musculos} ancho={ANCHO_FIGURA} />
          </View>
          <Texto estilo="texto">{`Principal: ${lista(e.musculosPrimarios, nombreMusculo)}`}</Texto>
          {e.musculosSecundarios.length > 0 ? <Texto estilo="texto">{`Secundarios: ${lista(e.musculosSecundarios, nombreMusculo)}`}</Texto> : null}
          {e.planificable ? null : <Texto estilo="nota" tono="secundario">No entra en los planes: úsalo en un entreno libre.</Texto>}
          <Texto estilo="mini" tono="secundario">{[e.fuente, e.licencia, e.autor].filter(Boolean).join(' · ')}</Texto>
          <Sustitutos idExterno={e.idExterno} />
        </>
      ) : null}
    </View>
  );
}

function Filtro({ titulo, opciones, valor, alCambiar }: { titulo: string; opciones: Readonly<Record<string, string>>; valor: string | undefined; alCambiar: (v: string | undefined) => void }) {
  const estilos = crearEstilos(useTheme());
  return (
    // Una línea por filtro que se desliza: con todas las fichas envueltas, la lista quedaba fuera de la pantalla.
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={titulo}
      style={estilos.deBordeABorde}
      contentContainerStyle={estilos.fichas}
    >
      {Object.entries(opciones).map(([codigo, nombre]) => (
        <FichaOpcion key={codigo} etiqueta={nombre} rol="radio" marcada={valor === codigo} alPulsar={() => alCambiar(valor === codigo ? undefined : codigo)} />
      ))}
    </ScrollView>
  );
}

/** Solo las opciones que alguno de los ejercicios tiene. */
const usadas = (nombres: Readonly<Record<string, string>>, codigos: Set<string>) =>
  Object.fromEntries(Object.entries(nombres).filter(([c]) => codigos.has(c)));

function Contenido({ ejercicios }: { ejercicios: readonly EjercicioBiblioteca[] }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [busqueda, setBusqueda] = useState('');
  const [zona, setZona] = useState<string>();
  const [musculo, setMusculo] = useState<string>();
  const [material, setMaterial] = useState<string>();
  const [conFiltros, setConFiltros] = useState(false);
  const [tandas, setTandas] = useState(1);
  const buscado = sinTildes(busqueda.trim());
  const deLaZona = zona ? ZONAS_RAPIDAS[zona] : undefined;
  const filtrados = ejercicios.filter(
    (e) =>
      (coincideNombre(e, buscado) ||
        e.musculosPrimarios.some((m) => sinTildes(nombreMusculo(m)).includes(buscado)) ||
        sinTildes(e.patron.replace(/_/g, ' ')).includes(buscado)) &&
      (!deLaZona || e.musculosPrimarios.some((m) => deLaZona.includes(m))) &&
      (!musculo || e.musculosPrimarios.includes(musculo)) &&
      (!material || e.material.includes(material)),
  );
  const visibles = filtrados.slice(0, tandas * POR_TANDA);
  const alCambiar = <T,>(poner: (v: T) => void) => (v: T) => {
    poner(v);
    setTandas(1);
  };
  const elegirZona = alCambiar(setZona);

  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Encuentra y sustituye</Texto>
      <View style={estilos.buscador}>
        <Icono nombre="lupa" tam={ICONO_BUSCAR} color={tema.color.onSurfaceVariant} />
        <TextInput
          accessibilityLabel="Buscar"
          value={busqueda}
          onChangeText={alCambiar(setBusqueda)}
          placeholder="Buscar ejercicio, músculo o patrón…"
          placeholderTextColor={tema.color.onSurfaceVariant}
          selectionColor={tema.color.primary}
          autoCapitalize="none"
          autoCorrect={false}
          style={estilos.entrada}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="Zona" style={estilos.deBordeABorde} contentContainerStyle={estilos.fichas}>
        <FichaOpcion pildora etiqueta="Todos" rol="radio" marcada={!zona && !musculo} alPulsar={() => { elegirZona(undefined); setMusculo(undefined); }} />
        {Object.keys(ZONAS_RAPIDAS).map((z) => (
          <FichaOpcion key={z} pildora etiqueta={z} rol="radio" marcada={zona === z} alPulsar={() => elegirZona(zona === z ? undefined : z)} />
        ))}
      </ScrollView>
      <View style={estilos.cuenta}>
        <Texto estiloExtra={enFila.crece} estilo="texto" peso="700">{`${filtrados.length} ${filtrados.length === 1 ? 'ejercicio' : 'ejercicios'}`}</Texto>
        <Pressable accessibilityRole="button" accessibilityLabel="Filtrar" accessibilityState={{ expanded: conFiltros }} onPress={() => setConFiltros(!conFiltros)} style={estilos.filtrar}>
          <Texto estilo="texto" peso="700">Filtrar</Texto>
        </Pressable>
      </View>
      {conFiltros ? (
        <>
          <Filtro titulo="Músculo" opciones={usadas(NOMBRE_MUSCULO, new Set(ejercicios.flatMap((e) => e.musculosPrimarios)))} valor={musculo} alCambiar={alCambiar(setMusculo)} />
          <Filtro titulo="Material" opciones={usadas(NOMBRE_MATERIAL, new Set(ejercicios.flatMap((e) => e.material)))} valor={material} alCambiar={alCambiar(setMaterial)} />
        </>
      ) : null}
      {filtrados.length === 0 ? <EstadoVacio mensaje={SIN_RESULTADOS} /> : null}
      {visibles.map((e) => <Fila key={e.idExterno} e={e} />)}
      {visibles.length < filtrados.length ? <Boton variante="secundario" etiqueta="Ver más" onPress={() => setTandas((t) => t + 1)} /> : null}
    </>
  );
}

/** El catálogo de ejercicios, con búsqueda y filtros. */
export function Biblioteca() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: ['catalogo', 'biblioteca'], queryFn: () => api.biblioteca(), staleTime: UN_DIA_MS });
  const sinRuta = consulta.error instanceof ErrorApi && consulta.error.estado === NO_ENCONTRADO;
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="entreno" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Biblioteca de ejercicios</Texto>
      {sinRuta ? (
        <Aviso tipo="info" mensaje={SIN_SERVIDOR} />
      ) : (
        <ConConsulta consulta={consulta} cargando="Cargando el catálogo…">
          {(ejercicios) => <Contenido ejercicios={ejercicios} />}
        </ConConsulta>
      )}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    deBordeABorde: { marginHorizontal: -tema.space.s4 },
    fichas: { gap: tema.space.s2, paddingHorizontal: tema.space.s4 },
    buscador: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2, minHeight: tema.hit.min, paddingHorizontal: tema.space.s35, borderRadius: tema.radius.sm, borderWidth: tema.border.control, borderColor: tema.color.outline, backgroundColor: tema.color.surfaceVariant },
    entrada: { flex: 1, ...texto(tema, 'texto'), color: tema.color.onBackground, minHeight: tema.hit.min },
    cuenta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' },
    filtrar: { minHeight: tema.hit.icono, justifyContent: 'center', paddingLeft: tema.space.s3 },
    tarjeta: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s2 },
    abierta: { borderLeftWidth: tema.border.foco, borderLeftColor: tema.color.primary },
    cabecera: { flexDirection: 'row', alignItems: 'center', minHeight: tema.hit.min, gap: tema.space.s3 },
    nombre: { flex: 1, gap: tema.space.s05 },
    figura: { alignItems: 'center' },
  });
}
