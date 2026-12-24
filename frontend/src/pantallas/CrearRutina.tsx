import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { AjustesDePlan, Material, PerfilEntreno, VistaPreviaPlan } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { AvisoBloqueo } from '../componentes/AvisoBloqueo';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { FichaOpcion, Seleccion } from '../componentes/Seleccion';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { useBloqueoSalud } from '../limitaciones/consultas';
import { DIAS_POSIBLES, MINUTOS_POSIBLES, resumenMaterial, useGuardarAjustes, useMateriales, usePerfilEntreno } from '../plan/ajustes';
import { useGenerarPlan } from '../plan/generar';
import { MAXIMO_ENFOQUE, MUSCULOS_ENFOCABLES } from '../plan/preferencias';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no ofrece la vista previa. Puedes generar tu plan desde Entreno.';

const OPCIONES_DIAS = DIAS_POSIBLES.map((d) => ({ valor: String(d), etiqueta: String(d) }));
const OPCIONES_MINUTOS = MINUTOS_POSIBLES.map((m) => ({ valor: String(m), etiqueta: `${m} min` }));

function Vista({ vista }: { vista: VistaPreviaPlan }) {
  const estilos = crearEstilos(useTheme());
  const cambios = vista.descartes.filter((d) => d.tipo === 'restriccion' || d.tipo === 'sustitucion');
  return (
    <>
      {[...vista.notas, ...vista.holguras.map((h) => h.mensaje)].map((mensaje) => (
        <Aviso key={mensaje} tipo="info" mensaje={mensaje} />
      ))}
      {vista.dias.map((d) => (
        <View key={d.dia} style={estilos.bloque}>
          <Texto estilo="seccion" encabezado>{`Día ${d.dia} · ${Math.round(d.segundos / 60)} min`}</Texto>
          {d.ejercicios.map((e) => (
            <View key={e.idExterno} style={estilos.fila}>
              <View style={estilos.nombre}>
                <Texto peso="700">{e.nombre}</Texto>
              </View>
              <Texto estilo="nota" tono="secundario">{`${e.series} ${e.series === 1 ? 'serie' : 'series'}`}</Texto>
            </View>
          ))}
        </View>
      ))}
      {cambios.length > 0 ? (
        <View style={estilos.bloque}>
          <Texto estilo="seccion" encabezado>Retirados o cambiados</Texto>
          {cambios.map((c) => (
            <View key={c.idExterno}>
              <Texto peso="700">{c.nombre}</Texto>
              <Texto estilo="nota" tono="secundario">{c.motivo}</Texto>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

function Formulario({ perfil, materiales }: { perfil: PerfilEntreno; materiales: readonly Material[] }) {
  const router = useRouter();
  const { api } = useSesion();
  const bloqueo = useBloqueoSalud();
  const guardar = useGuardarAjustes();
  const generar = useGenerarPlan();
  const previa = useMutation({ mutationFn: (ajustes: AjustesDePlan) => api.vistaPreviaPlan(ajustes) });
  const [dias, setDias] = useState(String(perfil.diasPorSemana));
  const [minutos, setMinutos] = useState(String(perfil.minutosPorSesion));
  // El material se cambia en «Ajustes del plan»; aquí solo el que el backend sigue ofreciendo.
  const material = perfil.material.filter((m) => materiales.some((o) => o.codigo === m));
  const [prioritarios, setPrioritarios] = useState<string[]>([]);
  const ajustes = { diasPorSemana: Number(dias), minutosPorSesion: Number(minutos), material };
  // Sin ninguno no se manda nada y el solver usa los guardados con «Enfocar músculos».
  const delPlan = prioritarios.length > 0 ? { ...ajustes, prioritarios } : ajustes;
  const estilos = crearEstilos(useTheme());
  const bloqueado = bloqueo.data?.bloquea === true;

  const olvidarVista = () => {
    previa.reset();
    guardar.reset();
    generar.reset();
  };
  const cambiar = (poner: (valor: string) => void) => (valor: string | undefined) => {
    if (!valor) return;
    poner(valor);
    olvidarVista();
  };
  const alternar = (codigo: string) => {
    const marcado = prioritarios.includes(codigo);
    if (!marcado && prioritarios.length >= MAXIMO_ENFOQUE) return;
    setPrioritarios(marcado ? prioritarios.filter((m) => m !== codigo) : [...prioritarios, codigo]);
    olvidarVista();
  };
  // Primero el perfil: así «Regenerar» y las sesiones usan los mismos ajustes que el plan que se aplica.
  const aplicar = () =>
    guardar.mutate(ajustes, { onSuccess: () => generar.mutate(delPlan, { onSuccess: () => router.back() }) });
  const falloPrevia =
    previa.error instanceof ErrorApi && previa.error.estado === 404 ? SIN_SERVIDOR : previa.isError ? mensajeDeError(previa.error) : null;
  const falloAplicar = guardar.error ?? generar.error;

  return (
    <>
      <Seleccion etiqueta="Días por semana" opciones={OPCIONES_DIAS} valor={dias} alCambiar={cambiar(setDias)} />
      <Seleccion etiqueta="Minutos por sesión" opciones={OPCIONES_MINUTOS} valor={minutos} alCambiar={cambiar(setMinutos)} />
      <Texto estilo="nota" tono="secundario">{`Material: ${resumenMaterial(perfil)}.`}</Texto>
      <Boton variante="texto" etiqueta="Cambiar el material" onPress={() => router.push('/ajustes-plan')} />
      <View accessibilityRole="group" accessibilityLabel="Músculos prioritarios" style={estilos.grupo}>
        <Texto peso="700">Músculos prioritarios</Texto>
        <Texto estilo="nota" tono="secundario">
          {`Hasta ${MAXIMO_ENFOQUE}. Valen para este plan y no se guardan al regenerar. Sin marcar ninguno, cuentan los de «Enfocar músculos».`}
        </Texto>
        <View style={estilos.fichas}>
          {MUSCULOS_ENFOCABLES.map((m) => (
            <FichaOpcion key={m.codigo} etiqueta={m.nombre} rol="checkbox" marcada={prioritarios.includes(m.codigo)} alPulsar={() => alternar(m.codigo)} />
          ))}
        </View>
      </View>
      {bloqueado ? <AvisoBloqueo nivel={bloqueo.data?.nivel} /> : null}
      {falloPrevia ? <Aviso tipo="error" mensaje={falloPrevia} /> : null}
      {previa.data ? (
        <>
          <Vista vista={previa.data} />
          <Texto estilo="nota" tono="secundario">Al aplicar, este plan sustituye al que tengas.</Texto>
          {falloAplicar ? <Aviso tipo="error" mensaje={mensajeDeError(falloAplicar)} /> : null}
          <Boton
            etiqueta="Aplicar plan"
            etiquetaCargando="Aplicando…"
            deshabilitado={bloqueado}
            cargando={guardar.isPending || generar.isPending}
            onPress={aplicar}
          />
        </>
      ) : (
        <Boton
          etiqueta="Ver vista previa"
          deshabilitado={bloqueado || material.length === 0}
          cargando={previa.isPending}
          onPress={() => previa.mutate(delPlan)}
        />
      )}
    </>
  );
}

const FORMAS = ['Forja la arma', 'Plantillas', 'Desde cero'] as const;

/** Forja arma la rutina: se ve antes de aplicarla. */
export function CrearRutina() {
  const perfil = usePerfilEntreno();
  const materiales = useMateriales();
  const router = useRouter();
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Crear rutina" />
      <Segmentado
        etiqueta="Cómo crearla"
        opciones={FORMAS}
        valor="Forja la arma"
        alElegir={(v) => v !== 'Forja la arma' && router.push(v === 'Plantillas' ? '/plantillas' : '/plan-manual')}
      />
      <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
        {(datos) => (
          <ConConsulta consulta={materiales} cargando="Cargando el material…">
            {(lista) => <Formulario perfil={datos} materiales={lista} />}
          </ConConsulta>
        )}
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s35 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    nombre: { flex: 1 },
    grupo: { gap: tema.space.s2 },
    fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
  });
}
