import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { EjercicioBiblioteca } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { CampoTexto } from '../componentes/CampoTexto';
import { ConConsulta } from '../componentes/ConConsulta';
import { aNumero, Contador } from '../componentes/Contador';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { AvisosGuardado } from '../plan/AvisosGuardado';
import { useGuardarPlanManual } from '../plan/manual';
import { coincideNombre, nombreMusculo, sinTildes } from '../plan/nombresCatalogo';
import { useResumenProgreso } from '../progreso/resumen';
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
  const [buscando, setBuscando] = useState(false);
  const [abierta, setAbierta] = useState<string | null>(null);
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

  const totalSeries = (d: readonly Fila[]) => d.reduce((t, f) => t + (aNumero(f.series) || 0), 0);
  // Series a la semana por músculo principal, con lo que llevas añadido.
  const porMusculo = new Map<string, number>();
  for (const f of dias.flat()) {
    for (const m of ejercicios.find((e) => e.idExterno === f.idExterno)?.musculosPrimarios ?? []) {
      porMusculo.set(m, (porMusculo.get(m) ?? 0) + (aNumero(f.series) || 0));
    }
  }
  const volumen = [...porMusculo].sort((x, y) => y[1] - x[1]);
  const conMayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const tope = Math.max(1, ...volumen.map(([, n]) => n));

  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">{`Tu rutina · día ${actual + 1}`}</Texto>
      <View style={estilos.dia}>
        <Texto estilo="seccion" encabezado>{`Día ${actual + 1}`}</Texto>
        <Texto estilo="mini" tono="secundario">{`${filas.length} ${filas.length === 1 ? 'ejercicio' : 'ejercicios'} · ${totalSeries(filas)} series previstas`}</Texto>
        <View accessibilityRole="radiogroup" accessibilityLabel="Día" style={estilos.campos}>
          {dias.map((_, i) => (
            <FichaOpcion
              key={i}
              etiqueta={`Día ${i + 1}`}
              rol="radio"
              compacta
              marcada={i === actual}
              alPulsar={() => {
                setActual(i);
                setBusqueda('');
              }}
            />
          ))}
          {dias.length < MAX_DIAS ? (
            <Boton
              variante="texto"
              etiqueta="+ Día"
              etiquetaAccesible="Añadir día"
              onPress={() => {
                setDias([...dias, []]);
                setActual(dias.length);
              }}
            />
          ) : null}
          {dias.length > 1 ? (
            <Boton
              variante="texto"
              etiqueta="Quitar"
              etiquetaAccesible={`Quitar el día ${actual + 1}`}
              onPress={() => {
                setDias(dias.filter((_, i) => i !== actual));
                setActual(Math.max(0, actual - 1));
              }}
            />
          ) : null}
        </View>
      </View>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Ejercicios añadidos</Texto>
      {filas.map((f, i) => {
        const abierto = abierta === f.idExterno;
        const prescripcion = `${f.series} × ${f.repeticionesMin}-${f.repeticionesMax} · RIR ${f.rirObjetivo}`;
        return (
          <View key={f.idExterno} style={[estilos.bloque, abierto && estilos.abierto]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${f.nombre}: ${prescripcion}`} accessibilityState={{ expanded: abierto }} onPress={() => setAbierta(abierto ? null : f.idExterno)} style={estilos.cabecera}>
              <Texto estilo="texto" peso="700">{f.nombre}</Texto>
              <Texto estilo="dataMini" tono="secundario">{prescripcion}</Texto>
            </Pressable>
            {abierto ? (
              <>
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
                <Boton variante="texto" etiqueta="Quitar" etiquetaAccesible={`Quitar ${f.nombre}`} onPress={() => cambiarDia(filas.filter((_, j) => j !== i))} />
              </>
            ) : null}
          </View>
        );
      })}
      {filas.length < MAX_EJERCICIOS ? (
        buscando ? (
          <>
            <CampoTexto etiqueta="Añadir ejercicio" valor={busqueda} alCambiar={setBusqueda} ayuda="Escribe parte del nombre." autoFocus />
            {resultados.map((e) => (
              <Boton
                key={e.idExterno}
                variante="secundario"
                etiqueta={e.nombre}
                etiquetaAccesible={`Añadir ${e.nombre}`}
                onPress={() => {
                  cambiarDia([...filas, { idExterno: e.idExterno, nombre: e.nombre, ...POR_DEFECTO }]);
                  setAbierta(e.idExterno);
                  setBusqueda('');
                  setBuscando(false);
                }}
              />
            ))}
          </>
        ) : (
          <Boton variante="secundario" etiqueta="+ Añadir ejercicio desde biblioteca" etiquetaAccesible="Añadir ejercicio desde biblioteca" onPress={() => setBuscando(true)} />
        )
      ) : null}
      {volumen.length > 0 ? (
        <>
          <Texto estilo="etiquetaEstrecha" tono="secundario">Control de volumen</Texto>
          {volumen.map(([m, n]) => (
            <View key={m} accessible accessibilityLabel={`${conMayuscula(nombreMusculo(m))}: ${n} series`} style={estilos.volumen}>
              <View style={estilos.entre}>
                <Texto estiloExtra={enFila.crece} estilo="mini">{conMayuscula(nombreMusculo(m))}</Texto>
                <Texto estiloExtra={enFila.alFinal} estilo="mini" peso="700">{`${n} series`}</Texto>
              </View>
              <View style={estilos.carril}>
                <View style={[estilos.barra, { width: `${(n / tope) * 100}%` }]} />
              </View>
            </View>
          ))}
        </>
      ) : null}
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      <View style={estilos.nota}>
        <Texto estilo="nota" peso="700">Forja revisa las series de la semana al guardar.</Texto>
        <Texto estilo="mini" tono="secundario">
          {completo ? 'Al guardar, sustituye al plan que tengas.' : 'Cada día necesita al menos un ejercicio y un rango de repeticiones válido.'}
        </Texto>
      </View>
      <Boton grande etiqueta="Guardar plan" etiquetaCargando="Guardando…" deshabilitado={!completo} cargando={guardar.isPending} onPress={enviar} />
    </>
  );
}

export function PlanManual() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: ['catalogo', 'ejercicios'], queryFn: () => api.biblioteca() });
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="entreno" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Crear plan desde cero</Texto>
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
    dia: { gap: tema.space.s05, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surfaceHigh },
    bloque: { gap: tema.space.s2, paddingHorizontal: tema.space.s3, paddingVertical: tema.space.s1, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    abierto: { borderLeftWidth: tema.border.foco, borderLeftColor: tema.color.primary },
    cabecera: { minHeight: tema.hit.min, justifyContent: 'center', gap: tema.space.s05 },
    campos: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s2 },
    volumen: { gap: tema.space.s1 },
    entre: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    carril: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant },
    barra: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
    nota: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
  });
}
