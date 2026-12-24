import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { EjercicioBiblioteca } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { ConConsulta } from '../componentes/ConConsulta';
import { aNumero, Contador } from '../componentes/Contador';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { AvisosGuardado } from '../plan/AvisosGuardado';
import { useGuardarPlanManual } from '../plan/manual';
import { coincideNombre, sinTildes } from '../plan/nombresCatalogo';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no tiene la biblioteca: llegará cuando se actualice.';
// Límites de `POST /planes/manual`.
const MAX_DIAS = 7;
const MAX_EJERCICIOS = 15;
const MAX_RESULTADOS = 8;

const CAMPOS = [
  { clave: 'series', etiqueta: 'Series', min: 1, max: 10 },
  { clave: 'repeticionesMin', etiqueta: 'Reps mínimas', min: 1, max: 100 },
  { clave: 'repeticionesMax', etiqueta: 'Reps máximas', min: 1, max: 100 },
  { clave: 'rirObjetivo', etiqueta: 'RIR', min: 0, max: 5 },
] as const;
type Clave = (typeof CAMPOS)[number]['clave'];
type Fila = { idExterno: string; nombre: string } & Record<Clave, string>;

const POR_DEFECTO = { series: '3', repeticionesMin: '8', repeticionesMax: '12', rirObjetivo: '2' };

function filaValida(fila: Fila): boolean {
  const enRango = CAMPOS.every((c) => {
    const n = aNumero(fila[c.clave]);
    return Number.isInteger(n) && n >= c.min && n <= c.max;
  });
  return enRango && aNumero(fila.repeticionesMin) <= aNumero(fila.repeticionesMax);
}

function Editor({ ejercicios }: { ejercicios: readonly EjercicioBiblioteca[] }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const guardar = useGuardarPlanManual();
  const [dias, setDias] = useState<Fila[][]>([[]]);
  const [actual, setActual] = useState(0);
  const [busqueda, setBusqueda] = useState('');
  const filas = dias[actual] ?? [];
  const texto = sinTildes(busqueda.trim());
  const resultados = texto
    ? ejercicios
        .filter((e) => e.planificable && coincideNombre(e, texto) && !filas.some((f) => f.idExterno === e.idExterno))
        .slice(0, MAX_RESULTADOS)
    : [];
  const completo = dias.every((d) => d.length > 0 && d.every(filaValida));

  const cambiarDia = (nuevas: Fila[]) => {
    guardar.reset();
    setDias(dias.map((d, i) => (i === actual ? nuevas : d)));
  };
  const enviar = () =>
    guardar.mutate(
      {
        dias: dias.map((d, i) => ({
          dia: i + 1,
          ejercicios: d.map((f) => ({
            idExterno: f.idExterno,
            series: aNumero(f.series),
            repeticionesMin: aNumero(f.repeticionesMin),
            repeticionesMax: aNumero(f.repeticionesMax),
            rirObjetivo: aNumero(f.rirObjetivo),
          })),
        })),
      },
      { onSuccess: ({ avisos }) => avisos.length === 0 && router.back() },
    );

  if (guardar.data) return <AvisosGuardado avisos={guardar.data.avisos} alCerrar={() => router.back()} />;

  return (
    <>
      <Seleccion
        etiqueta="Día"
        opciones={dias.map((_, i) => ({ valor: String(i), etiqueta: String(i + 1) }))}
        valor={String(actual)}
        alCambiar={(v) => {
          if (!v) return;
          setActual(Number(v));
          setBusqueda('');
        }}
      />
      {dias.length < MAX_DIAS ? (
        <Boton
          variante="texto"
          etiqueta="Añadir día"
          onPress={() => {
            setDias([...dias, []]);
            setActual(dias.length);
          }}
        />
      ) : null}
      {dias.length > 1 ? (
        <Boton
          variante="texto"
          etiqueta={`Quitar el día ${actual + 1}`}
          onPress={() => {
            setDias(dias.filter((_, i) => i !== actual));
            setActual(Math.max(0, actual - 1));
          }}
        />
      ) : null}
      {filas.map((f, i) => (
        <View key={f.idExterno} style={estilos.bloque}>
          <Texto peso="700">{f.nombre}</Texto>
          <View style={estilos.campos}>
            {CAMPOS.map((c) => (
              <Contador
                key={c.clave}
                etiqueta={c.etiqueta}
                contexto={f.nombre}
                valor={f[c.clave]}
                paso={1}
                min={c.min}
                max={c.max}
                alCambiar={(valor) => cambiarDia(filas.map((otra, j) => (j === i ? { ...otra, [c.clave]: valor } : otra)))}
              />
            ))}
          </View>
          <Boton
            variante="texto"
            etiqueta="Quitar"
            etiquetaAccesible={`Quitar ${f.nombre}`}
            onPress={() => cambiarDia(filas.filter((_, j) => j !== i))}
          />
        </View>
      ))}
      {filas.length < MAX_EJERCICIOS ? (
        <>
          <CampoTexto etiqueta="Añadir ejercicio" valor={busqueda} alCambiar={setBusqueda} ayuda="Escribe parte del nombre." />
          {resultados.map((e) => (
            <Boton
              key={e.idExterno}
              variante="secundario"
              etiqueta={e.nombre}
              etiquetaAccesible={`Añadir ${e.nombre}`}
              onPress={() => {
                cambiarDia([...filas, { idExterno: e.idExterno, nombre: e.nombre, ...POR_DEFECTO }]);
                setBusqueda('');
              }}
            />
          ))}
        </>
      ) : null}
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      <Texto estilo="nota" tono="secundario">
        {completo ? 'Al guardar, sustituye al plan que tengas.' : 'Cada día necesita al menos un ejercicio y un rango de repeticiones válido.'}
      </Texto>
      <Boton etiqueta="Guardar plan" etiquetaCargando="Guardando…" deshabilitado={!completo} cargando={guardar.isPending} onPress={enviar} />
    </>
  );
}

export function PlanManual() {
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Desde cero" />
      {consulta.error instanceof ErrorApi && consulta.error.estado === 404 ? (
        <Aviso tipo="info" mensaje={SIN_SERVIDOR} />
      ) : (
        <ConConsulta consulta={consulta} cargando="Cargando los ejercicios…">
          {(ejercicios) => <Editor ejercicios={ejercicios} />}
        </ConConsulta>
      )}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    campos: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
  });
}
