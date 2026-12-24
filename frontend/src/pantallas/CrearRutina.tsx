import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { AjustesDePlan, Material, OpcionTipo, PerfilEntreno, TipoRutina, VistaPreviaPlan } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { AvisoBloqueo } from '../componentes/AvisoBloqueo';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion, Seleccion } from '../componentes/Seleccion';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { useBloqueoSalud } from '../limitaciones/consultas';
import { DIAS_POSIBLES, MINUTOS_POSIBLES, resumenMaterial, useGuardarAjustes, useMateriales, usePerfilEntreno } from '../plan/ajustes';
import { useGenerarPlan } from '../plan/generar';
import { usePlanActual } from '../plan/plan';
import { MAXIMO_ENFOQUE, MUSCULOS_ENFOCABLES } from '../plan/preferencias';
import { useSesion } from '../sesion/sesion';
import { ListaPlantillas } from './Plantillas';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no ofrece la vista previa. Puedes generar tu plan desde Entreno.';

const TAM_MARCA = 110;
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

/** Cómo repartir la semana. Sin respuesta del servidor no sale nada y decide Forja, como hasta ahora. */
function SelectorTipo({ tipos, elegido, alElegir }: { tipos: readonly OpcionTipo[]; elegido: TipoRutina; alElegir: (tipo: TipoRutina) => void }) {
  const estilos = crearEstilos(useTheme());
  if (tipos.length === 0) return null;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de rutina" style={estilos.grupo}>
      <Texto peso="700">Tipo de rutina</Texto>
      {tipos.map((t) => {
        const marcada = t.codigo === elegido;
        return (
          <Pressable
            key={t.codigo}
            accessibilityRole="radio"
            accessibilityLabel={t.nombre}
            accessibilityHint={t.cabe ? t.descripcion : (t.motivo ?? t.descripcion)}
            accessibilityState={{ selected: marcada, checked: marcada, disabled: !t.cabe }}
            disabled={!t.cabe}
            onPress={() => alElegir(t.codigo)}
            style={[estilos.tipo, marcada && estilos.tipoElegido]}
          >
            <Texto estilo="texto" peso="700" tono={t.cabe ? undefined : 'secundario'}>{t.nombre}</Texto>
            <Texto estilo="mini" tono="secundario">{t.descripcion}</Texto>
            {t.cabe && t.reparto.length > 0 ? <Texto estilo="dataMini" tono="secundario">{t.reparto.join(' · ')}</Texto> : null}
            {t.cabe ? null : <Texto estilo="mini" peso="700">{t.motivo}</Texto>}
          </Pressable>
        );
      })}
    </View>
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
  const tipos = useQuery({ queryKey: ['rutinas', 'tipos', ajustes.diasPorSemana, material], queryFn: () => api.tiposRutina(ajustes.diasPorSemana, material) });
  const [elegido, setElegido] = useState<TipoRutina>();
  const delActual = usePlanActual().data?.tipo;
  // Lo que has tocado; si no, el del plan que tienes. Si ya no cabe con esos días, decide Forja.
  const pedido = elegido ?? tipos.data?.find((t) => t.codigo === delActual)?.codigo;
  const tipoValido = tipos.data?.some((t) => t.codigo === pedido && t.cabe) ? pedido : pedido ? 'AUTO' : undefined;
  // Sin ninguno no se manda nada y el solver usa los guardados con «Enfocar músculos».
  const conEnfoque = prioritarios.length > 0 ? { ...ajustes, prioritarios } : ajustes;
  // «Lo decide Forja» se manda como AUTO: sin tipo, el servidor conserva el del plan.
  const delPlan = tipoValido ? { ...conEnfoque, tipo: tipoValido } : conEnfoque;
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
      <SelectorTipo
        tipos={tipos.data ?? []}
        elegido={tipoValido ?? 'AUTO'}
        alElegir={(t) => {
          setElegido(t);
          olvidarVista();
        }}
      />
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

/** Lo que hay al entrar: Forja la arma, una plantilla o desde cero. */
function Portada({ perfil, alArmar }: { perfil: ReturnType<typeof usePerfilEntreno>; alArmar: () => void }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <>
      <View style={estilos.recomendado}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={estilos.marcaDeAgua}>鍛</Text>
        <Texto estilo="etiqueta" color={tema.color.primary}>Recomendado</Texto>
        <Texto estilo="subtitulo" encabezado>Que Forja la arme por ti</Texto>
        <Texto estilo="nota" tono="secundario">Con tus días, minutos, material y limitaciones. Cada ejercicio, con su porqué.</Texto>
        <View style={estilos.accion}>
          <Boton etiqueta="Generar mi plan" onPress={alArmar} />
        </View>
      </View>
      <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
        {(datos) => <ListaPlantillas perfil={datos} />}
      </ConConsulta>
      <Pressable accessibilityRole="button" accessibilityLabel="Desde cero. Eliges tú; Forja te avisa si te pasas de series" onPress={() => router.push('/plan-manual')} style={estilos.desdeCero}>
        <Texto estilo="subtitulo">+</Texto>
        <View style={estilos.nombre}>
          <Texto estilo="body" peso="700">Desde cero</Texto>
          <Texto estilo="mini" tono="secundario">Eliges tú; Forja te avisa si te pasas de series</Texto>
        </View>
        <Texto estilo="texto" tono="secundario">›</Texto>
      </Pressable>
    </>
  );
}

/** Crear rutina: la portada y, si eliges que la arme Forja, sus ajustes y la vista previa antes de aplicarla. */
export function CrearRutina() {
  const perfil = usePerfilEntreno();
  const materiales = useMateriales();
  const [armando, setArmando] = useState(false);
  return (
    <Pantalla hueco="s25" bordes={armando ? undefined : ['top', 'left', 'right']} barra={armando ? undefined : <BarraDeVuelta activo="entreno" />}>
      <EncabezadoAtras titulo="Crear rutina" alVolver={armando ? () => setArmando(false) : undefined} />
      {armando ? (
        <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
          {(datos) => (
            <ConConsulta consulta={materiales} cargando="Cargando el material…">
              {(lista) => <Formulario perfil={datos} materiales={lista} />}
            </ConConsulta>
          )}
        </ConConsulta>
      ) : (
        <Portada perfil={perfil} alArmar={() => setArmando(true)} />
      )}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tipo: { gap: tema.space.s05, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.control, borderColor: tema.color.outline, backgroundColor: tema.color.surface },
    tipoElegido: { borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
    recomendado: { gap: tema.space.s2, padding: tema.space.s4, overflow: 'hidden', borderRadius: tema.radius.md, borderWidth: tema.border.control, borderColor: tema.color.primary, backgroundColor: tema.color.surface },
    marcaDeAgua: { position: 'absolute', right: 0, bottom: -tema.space.s4, fontFamily: tema.font.kanji, fontSize: TAM_MARCA, color: tema.color.primaryContainer },
    accion: { alignSelf: 'flex-start' },
    desdeCero: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.control, borderStyle: 'dashed', borderColor: tema.color.outline },
    bloque: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s35 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    nombre: { flex: 1 },
    grupo: { gap: tema.space.s2 },
    fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
  });
}
