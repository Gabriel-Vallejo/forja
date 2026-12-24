import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorApi } from '../api/errores';
import type { EjercicioBiblioteca } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion, opcionesFila } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { NOMBRE_MATERIAL, NOMBRE_MUSCULO, nombreMaterial, nombreMusculo } from '../plan/nombresCatalogo';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_RESULTADOS = 'Ningún ejercicio coincide. Quita algún filtro.';
export const SIN_SERVIDOR = 'El servidor todavía no tiene la biblioteca: llegará cuando se actualice.';
const POR_TANDA = 30;
const UN_DIA_MS = 24 * 60 * 60 * 1000;
const NO_ENCONTRADO = 404;

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const lista = (codigos: readonly string[], nombre: (c: string) => string) => codigos.map(nombre).join(', ');

function Sustitutos({ idExterno }: { idExterno: string }) {
  const { api } = useSesion();
  const [pedidos, setPedidos] = useState(false);
  const consulta = useQuery({ queryKey: ['catalogo', 'sustitutos', idExterno], queryFn: () => api.sustitutos(idExterno), enabled: pedidos });
  if (!pedidos) return <Boton variante="secundario" etiqueta="Ver sustitutos" onPress={() => setPedidos(true)} />;
  return (
    <ConConsulta consulta={consulta} cargando="Buscando sustitutos…">
      {(sustitutos) =>
        sustitutos.length === 0 ? (
          <Texto estilo="nota" tono="secundario">No hay sustitutos para este ejercicio.</Texto>
        ) : (
          <>
            {sustitutos.map((s) => (
              <Texto key={s.idExterno} estilo="texto">{s.nombre}</Texto>
            ))}
          </>
        )
      }
    </ConConsulta>
  );
}

function Fila({ e }: { e: EjercicioBiblioteca }) {
  const estilos = crearEstilos(useTheme());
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
        <Texto estilo="body" peso="700">{e.nombre}</Texto>
        <Texto estilo="mini" tono="secundario">{`${lista(e.musculosPrimarios, nombreMusculo)} · ${lista(e.material, nombreMaterial)}`}</Texto>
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
    <View accessibilityRole="radiogroup" accessibilityLabel={titulo} style={estilos.fichas}>
      {Object.entries(opciones).map(([codigo, nombre]) => (
        <FichaOpcion key={codigo} etiqueta={nombre} rol="radio" marcada={valor === codigo} alPulsar={() => alCambiar(valor === codigo ? undefined : codigo)} />
      ))}
    </View>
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
      sinTildes(e.nombre).includes(buscado) &&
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
      {filtrados.length === 0 ? <Texto tono="secundario">{SIN_RESULTADOS}</Texto> : null}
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
    fichas: opcionesFila(tema),
    tarjeta: { gap: tema.space.s2, paddingHorizontal: tema.space.s35, paddingVertical: tema.space.s2, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    cabecera: { minHeight: tema.hit.min, justifyContent: 'center', gap: tema.space.s05 },
  });
}
