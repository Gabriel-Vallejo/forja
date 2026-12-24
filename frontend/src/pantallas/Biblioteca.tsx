import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ErrorApi } from '../api/errores';
import type { EjercicioBiblioteca } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { ConConsulta } from '../componentes/ConConsulta';
import { CuerpoDoble } from '../componentes/CuerpoDoble';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { FichaOpcion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { coincideNombre, NOMBRE_MATERIAL, NOMBRE_MUSCULO, nombreMaterial, nombreMusculo, sinTildes } from '../plan/nombresCatalogo';
import { Sustitutos } from '../plan/Sustitutos';
import { musculosDeVolumen } from '../plan/volumenCuerpo';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_RESULTADOS = 'Ningún ejercicio coincide. Quita algún filtro.';
export const SIN_SERVIDOR = 'El servidor todavía no tiene la biblioteca: llegará cuando se actualice.';
const POR_TANDA = 30;
const ICONO_ABRIR = 18;
const ANCHO_MINIATURA = 24;
const UN_DIA_MS = 24 * 60 * 60 * 1000;
const NO_ENCONTRADO = 404;

const lista = (codigos: readonly string[], nombre: (c: string) => string) => codigos.map(nombre).join(', ');

function Fila({ e }: { e: EjercicioBiblioteca }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [abierto, setAbierto] = useState(false);
  return (
    <View style={estilos.tarjeta}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={e.nombre}
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto(!abierto)}
        style={estilos.cabecera}
      >
        <View style={estilos.icono}>
          <CuerpoDoble musculos={musculosDeVolumen(e.musculosPrimarios.map((musculo) => ({ musculo, ponderadas: 1 })))} ancho={ANCHO_MINIATURA} hueco={0} />
        </View>
        <View style={estilos.textos}>
          <Texto estilo="body" peso="700">{e.nombre}</Texto>
          <Texto estilo="mini" tono="secundario">{`${lista(e.musculosPrimarios, nombreMusculo)} · ${lista(e.material, nombreMaterial)}`}</Texto>
        </View>
        <Icono nombre={abierto ? 'menos' : 'mas'} tam={ICONO_ABRIR} color={tema.color.onSurfaceVariant} />
      </Pressable>
      {abierto ? (
        <>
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
  const [busqueda, setBusqueda] = useState('');
  const [musculo, setMusculo] = useState<string>();
  const [material, setMaterial] = useState<string>();
  const [tandas, setTandas] = useState(1);
  const buscado = sinTildes(busqueda.trim());
  const filtrados = ejercicios.filter(
    (e) =>
      coincideNombre(e, buscado) &&
      (!musculo || e.musculosPrimarios.includes(musculo)) &&
      (!material || e.material.includes(material)),
  );
  const visibles = filtrados.slice(0, tandas * POR_TANDA);
  const alCambiar = <T,>(poner: (v: T) => void) => (v: T) => {
    poner(v);
    setTandas(1);
  };

  return (
    <>
      <CampoTexto etiqueta="Buscar" valor={busqueda} alCambiar={alCambiar(setBusqueda)} />
      <Filtro titulo="Músculo" opciones={usadas(NOMBRE_MUSCULO, new Set(ejercicios.flatMap((e) => e.musculosPrimarios)))} valor={musculo} alCambiar={alCambiar(setMusculo)} />
      <Filtro titulo="Material" opciones={usadas(NOMBRE_MATERIAL, new Set(ejercicios.flatMap((e) => e.material)))} valor={material} alCambiar={alCambiar(setMaterial)} />
      <Texto estilo="data" tono="secundario">{`${filtrados.length} ${filtrados.length === 1 ? 'ejercicio' : 'ejercicios'}`}</Texto>
      {filtrados.length === 0 ? <EstadoVacio mensaje={SIN_RESULTADOS} /> : null}
      {visibles.map((e) => <Fila key={e.idExterno} e={e} />)}
      {visibles.length < filtrados.length ? <Boton variante="secundario" etiqueta="Ver más" onPress={() => setTandas((t) => t + 1)} /> : null}
    </>
  );
}

/** El catálogo de ejercicios, con búsqueda y filtros. */
export function Biblioteca() {
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: ['catalogo', 'biblioteca'], queryFn: () => api.biblioteca(), staleTime: UN_DIA_MS });
  const sinRuta = consulta.error instanceof ErrorApi && consulta.error.estado === NO_ENCONTRADO;
  return (
    <Pantalla hueco="s3">
      <EncabezadoAtras titulo="Biblioteca" />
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
    tarjeta: { ...estiloTarjeta(tema), gap: tema.space.s2, paddingHorizontal: tema.space.s3, paddingVertical: tema.space.s2 },
    cabecera: { flexDirection: 'row', minHeight: tema.hit.min, alignItems: 'center', gap: tema.space.s3 },
    icono: { width: tema.hit.cta, height: tema.hit.cta, borderRadius: tema.radius.mini, backgroundColor: tema.color.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
