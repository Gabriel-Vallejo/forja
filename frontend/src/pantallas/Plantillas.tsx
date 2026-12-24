import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { PerfilEntreno, Plantilla } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { frasePerfil, usePerfilEntreno } from '../plan/ajustes';
import { AvisosGuardado } from '../plan/AvisosGuardado';
import { useGuardarPlanManual } from '../plan/manual';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no tiene plantillas: llegarán cuando se actualice.';
export const SIN_PLANTILLAS = 'Ninguna plantilla se puede hacer entera con tu material y tus limitaciones.';

function Detalle({ plantilla }: { plantilla: Plantilla }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const guardar = useGuardarPlanManual();
  const usar = () =>
    guardar.mutate(
      {
        dias: plantilla.dias.map((d) => ({
          dia: d.dia,
          ejercicios: d.ejercicios.map(({ idExterno, series, repeticionesMin, repeticionesMax, rirObjetivo }) => ({
            idExterno,
            series,
            repeticionesMin,
            repeticionesMax,
            rirObjetivo,
          })),
        })),
      },
      { onSuccess: ({ avisos }) => avisos.length === 0 && router.back() },
    );
  return (
    <>
      {plantilla.dias.map((d) => (
        <View key={d.dia} style={estilos.bloque}>
          <Texto estilo="seccion" encabezado>{`${d.nombre} · ${Math.round(d.segundos / 60)} min`}</Texto>
          {d.ejercicios.map((e) => (
            <View key={e.idExterno}>
              <Texto peso="700">{e.nombre}</Texto>
              <Texto estilo="nota" tono="secundario">{`${e.series} × ${e.repeticionesMin}-${e.repeticionesMax} · RIR ${e.rirObjetivo}`}</Texto>
            </View>
          ))}
        </View>
      ))}
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      {guardar.data ? (
        <AvisosGuardado avisos={guardar.data.avisos} alCerrar={() => router.back()} />
      ) : (
        <>
          <Texto estilo="nota" tono="secundario">Al usarla, sustituye al plan que tengas.</Texto>
          <Boton etiqueta="Usar esta plantilla" etiquetaCargando="Guardando…" cargando={guardar.isPending} onPress={usar} />
        </>
      )}
    </>
  );
}

function Lista({ perfil }: { perfil: PerfilEntreno }) {
  const { api } = useSesion();
  const { diasPorSemana, minutosPorSesion, material } = perfil;
  const consulta = useQuery({
    queryKey: ['plan', 'plantillas', diasPorSemana, minutosPorSesion, material],
    queryFn: () => api.plantillas({ diasPorSemana, minutosPorSesion, material }),
  });
  const [elegida, setElegida] = useState<string>();
  if (consulta.error instanceof ErrorApi && consulta.error.estado === 404) return <Aviso tipo="info" mensaje={SIN_SERVIDOR} />;
  return (
    <ConConsulta consulta={consulta} cargando="Cargando plantillas…">
      {(plantillas) => (
        <>
          <Texto estilo="nota" tono="secundario">{`Adaptadas a ${frasePerfil(perfil)}. El reparto y las series son heurísticas de entrenadores, no ciencia.`}</Texto>
          {plantillas.length === 0 ? <Texto>{SIN_PLANTILLAS}</Texto> : null}
          {plantillas.map((p) => (
            <View key={p.codigo}>
              <FilaEnlace
                etiqueta={p.nombre}
                detalle={p.descripcion}
                desplegada={elegida === p.codigo}
                alPulsar={() => setElegida(elegida === p.codigo ? undefined : p.codigo)}
              />
              {elegida === p.codigo ? <Detalle plantilla={p} /> : null}
            </View>
          ))}
        </>
      )}
    </ConConsulta>
  );
}

export function Plantillas() {
  const perfil = usePerfilEntreno();
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Plantillas" />
      <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
        {(datos) => <Lista perfil={datos} />}
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface, marginTop: tema.space.s2 },
  });
}
