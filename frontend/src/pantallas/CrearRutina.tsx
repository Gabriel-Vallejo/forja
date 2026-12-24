import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { AjustesDePlan, Material, Musculo, OpcionTipo, PerfilEntreno, TipoRutina, VistaPreviaPlan } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { AvisoBloqueo } from '../componentes/AvisoBloqueo';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { ALTO_FOTO, ANCHO_FOTO, FotoEjercicio } from '../componentes/FotoEjercicio';
import { FiguraSesion } from '../componentes/FiguraSesion';
import { Icono } from '../componentes/Icono';
import { Segmentado } from '../componentes/Segmentado';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion, Seleccion } from '../componentes/Seleccion';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { useBloqueoSalud } from '../limitaciones/consultas';
import { DIAS_POSIBLES, MINUTOS_POSIBLES, resumenMaterial, useGuardarAjustes, useMateriales, usePerfilEntreno } from '../plan/ajustes';
import { useGenerarPlan } from '../plan/generar';
import { useMusculosDeCatalogo } from '../plan/musculosCatalogo';
import { usePlanActual } from '../plan/plan';
import { MAXIMO_ENFOQUE, MUSCULOS_ENFOCABLES } from '../plan/preferencias';
import { FOTOS } from '../recursos';
import { useSesion } from '../sesion/sesion';
import { ListaPlantillas } from './Plantillas';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no ofrece la vista previa. Puedes generar tu plan desde Entreno.';

const OPCIONES_DIAS = DIAS_POSIBLES.map((d) => ({ valor: String(d), etiqueta: String(d) }));
const OPCIONES_MINUTOS = MINUTOS_POSIBLES.map((m) => ({ valor: String(m), etiqueta: `${m} min` }));

/** La vista previa: lo que avisa el generador, un día cada vez y lo que ha quitado o cambiado. */
function Vista({ vista }: { vista: VistaPreviaPlan }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const musculosDe = useMusculosDeCatalogo();
  const nombres = vista.dias.map((d) => `Día ${d.dia}`);
  const [elegido, setElegido] = useState(nombres[0]);
  const d = vista.dias[Math.max(0, nombres.indexOf(elegido ?? ''))];
  const cambios = vista.descartes.filter((c) => c.tipo === 'restriccion' || c.tipo === 'sustitucion');
  return (
    <>
      {[...vista.notas, ...vista.holguras.map((h) => h.mensaje)].map((mensaje) => (
        <Aviso key={mensaje} tipo="info" mensaje={mensaje} />
      ))}
      {nombres.length > 1 ? <Segmentado etiqueta="Días del plan" opciones={nombres} valor={elegido ?? ''} alElegir={setElegido} /> : null}
      {d ? (
        <View style={estilos.bloque}>
          <Texto estilo="seccion" encabezado>{`Día ${d.dia} · ${Math.round(d.segundos / 60)} min`}</Texto>
          {d.ejercicios.map((e) => (
            <View key={e.idExterno} style={estilos.fila}>
              {/* La vista previa no trae músculos: salen del catálogo; sin foto ni catálogo, un icono. */}
              {FOTOS[e.idExterno] || musculosDe(e.idExterno).length > 0 ? (
                <FotoEjercicio id={e.idExterno} musculos={musculosDe(e.idExterno)} />
              ) : (
                <View style={estilos.sinFoto}>
                  <Icono nombre="entreno" color={tema.color.onSurfaceVariant} />
                </View>
              )}
              <View style={estilos.nombre}>
                <Texto peso="700">{e.nombre}</Texto>
                <Texto estilo="dataMini" tono="secundario">{`${e.series} ${e.series === 1 ? 'serie' : 'series'}`}</Texto>
              </View>
            </View>
          ))}
        </View>
      ) : null}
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

const de = (...grupos: Musculo['grupo'][]): Musculo[] => grupos.map((grupo) => ({ grupo, rol: 'primario' }));
/** Los bloques en que cada tipo parte el cuerpo, para reconocerlo de un vistazo. «Automático» no lleva. */
const BLOQUES: Partial<Record<TipoRutina, Musculo[][]>> = {
  TORSO_PIERNA: [de('pecho', 'hombros'), de('cuadriceps')],
  ANTERIOR_POSTERIOR: [de('pecho', 'abdomen'), de('dorsal', 'trapecio')],
  EMPUJE_TIRON_PIERNA: [de('pecho', 'hombros'), de('dorsal', 'trapecio'), de('cuadriceps')],
  FULL_BODY: [de('pecho', 'hombros', 'abdomen'), de('cuadriceps')],
};
/** Tres bloques caben a lo ancho en 320 dp. */
const ANCHO_BLOQUE = 80;

function FigurasDeTipo({ tipo }: { tipo: TipoRutina }) {
  const estilos = crearEstilos(useTheme());
  const bloques = BLOQUES[tipo];
  if (!bloques) return null;
  return (
    <View testID={`bloques-${tipo}`} style={estilos.bloques}>
      {bloques.map((musculos, i) => (
        <FiguraSesion key={i} musculos={musculos} ancho={ANCHO_BLOQUE} />
      ))}
    </View>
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
            <FigurasDeTipo tipo={t.codigo} />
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

  if (previa.data) {
    return (
      <>
        <Texto estilo="subtitulo" encabezado>Vista previa de tu plan</Texto>
        <Vista vista={previa.data} />
        {bloqueado ? <AvisoBloqueo nivel={bloqueo.data?.nivel} /> : null}
        <Texto estilo="nota" tono="secundario">Al aplicar, este plan sustituye al que tengas.</Texto>
        {falloAplicar ? <Aviso tipo="error" mensaje={mensajeDeError(falloAplicar)} /> : null}
        <View style={estilos.botones}>
          <View style={estilos.boton}>
            <Boton variante="secundario" etiqueta="Cancelar" deshabilitado={guardar.isPending || generar.isPending} onPress={olvidarVista} />
          </View>
          <View style={estilos.boton}>
            <Boton etiqueta="Aplicar plan" etiquetaCargando="Aplicando…" deshabilitado={bloqueado} cargando={guardar.isPending || generar.isPending} onPress={aplicar} />
          </View>
        </View>
      </>
    );
  }
  return (
    <>
      <Seleccion etiqueta="Días por semana" opciones={OPCIONES_DIAS} valor={dias} alCambiar={cambiar(setDias)} />
      <Seleccion etiqueta="Minutos por sesión" opciones={OPCIONES_MINUTOS} valor={minutos} alCambiar={cambiar(setMinutos)} />
      <FilaEnlace icono="entreno" etiqueta="Lugar y material" detalle={resumenMaterial(perfil)} alPulsar={() => router.push('/ajustes-plan')} />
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
      <FilaEnlace icono="escudo" etiqueta="Limitaciones" detalle="Lo que marques se tiene en cuenta al armar el plan." alPulsar={() => router.push('/limitaciones')} />
      {bloqueado ? <AvisoBloqueo nivel={bloqueo.data?.nivel} /> : null}
      {falloPrevia ? <Aviso tipo="error" mensaje={falloPrevia} /> : null}
      <Boton
        etiqueta="Generar rutina"
        deshabilitado={bloqueado || material.length === 0}
        cargando={previa.isPending}
        onPress={() => previa.mutate(delPlan)}
      />
    </>
  );
}

const PESTANAS = ['Forja la arma', 'Plantillas', 'Desde cero'] as const;

/** Crear rutina: que la arme Forja (con vista previa antes de aplicarla), una plantilla o desde cero. */
export function CrearRutina() {
  const router = useRouter();
  const perfil = usePerfilEntreno();
  const materiales = useMateriales();
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Forja la arma');
  // «Desde cero» no es una vista de aquí: abre el plan a mano.
  const elegir = (p: (typeof PESTANAS)[number]) => (p === 'Desde cero' ? router.push('/plan-manual') : setPestana(p));
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="entreno" />}>
      <EncabezadoAtras titulo="Crear rutina" />
      <Segmentado etiqueta="Cómo crearla" opciones={PESTANAS} valor={pestana} alElegir={elegir} />
      <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
        {(datos) =>
          pestana === 'Plantillas' ? (
            <ListaPlantillas perfil={datos} />
          ) : (
            <ConConsulta consulta={materiales} cargando="Cargando el material…">
              {(lista) => <Formulario perfil={datos} materiales={lista} />}
            </ConConsulta>
          )
        }
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloques: { flexDirection: 'row', gap: tema.space.s2 },
    tipo: { gap: tema.space.s05, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.control, borderColor: tema.color.outline, backgroundColor: tema.color.surface },
    tipoElegido: { borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
    bloque: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s35 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    nombre: { flex: 1 },
    grupo: { gap: tema.space.s2 },
    botones: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    boton: { flexGrow: 1 },
    sinFoto: { width: ANCHO_FOTO, height: ALTO_FOTO, borderRadius: tema.radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: tema.color.surfaceLow },
    fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
  });
}
