import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import { type Movilidad as DatosMovilidad, TESTS_MOVILIDAD, type Tramo, type TramosMovilidad, TRAMOS } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { BotonIcono } from '../componentes/BotonIcono';
import { Cabecera } from '../componentes/Cabecera';
import { ConConsulta } from '../componentes/ConConsulta';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { useConsentimientoMedidas, useGuardarMovilidad, useMovilidad } from '../movilidad/consultas';
import { type DefinicionTest, HEURISTICA, INTRO, NOTA_MOVILIDAD, TESTS } from '../movilidad/tests';
import { type Theme, useTheme } from '../theme';
import { PideConsentimientoMedidas, RetirarConsentimientoMedidas } from './ConsentimientoMedidas';

export { VERSION_TEXTO_MEDIDAS } from './ConsentimientoMedidas';

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

function textoResultado(resultado: DatosMovilidad[keyof DatosMovilidad]): string {
  return resultado ? `Resultado: ${resultado.tramo} · ${fecha(resultado.hechoEn)}` : 'Resultado: sin hacer';
}

interface PropsTarjetaTest {
  definicion: DefinicionTest;
  numero: number;
  hecho: boolean;
  tramo: Tramo | undefined;
  resultado: string;
  alCambiar: (tramo: Tramo | undefined) => void;
}

function TarjetaTest({ definicion, numero, tramo, hecho, resultado, alCambiar }: PropsTarjetaTest) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [abierta, setAbierta] = useState(false);
  const opciones = TRAMOS.map((t) => ({ valor: t, etiqueta: definicion.opciones[t] }));
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.cabeza}>
        <Texto estilo="dataMini" tono="secundario">{`0${numero}`}</Texto>
        <Texto estilo="seccion" encabezado estiloExtra={estilos.titulo}>{definicion.titulo}</Texto>
        <View style={estilos.estado}>
          <Texto estilo="mini" peso="700">{hecho ? 'Hecho' : 'Pendiente'}</Texto>
        </View>
      </View>
      <Texto estilo="mini" tono="secundario">{definicion.mide}</Texto>
      <Texto estilo="mini" peso="700">{resultado}</Texto>
      <Pressable accessibilityRole="button" accessibilityLabel={`Ver cómo se hace: ${definicion.titulo}`} accessibilityState={{ expanded: abierta }} onPress={() => setAbierta(!abierta)} style={estilos.ver}>
        <Texto estilo="mini" peso="700">{abierta ? 'Ocultar ⌃' : 'Ver cómo se hace →'}</Texto>
      </Pressable>
      {abierta ? (
        <>
          <View accessibilityRole="list" style={estilos.pasos}>
            {definicion.pasos.map((paso, i) => (
              <Texto key={paso} estilo="texto">{`${i + 1}. ${paso}`}</Texto>
            ))}
          </View>
          <Seleccion etiqueta={definicion.pregunta} opciones={opciones} valor={tramo} alCambiar={alCambiar} opcional />
        </>
      ) : null}
    </View>
  );
}

function Formulario({ datos }: { datos: DatosMovilidad }) {
  const estilos = crearEstilos(useTheme());
  const guardar = useGuardarMovilidad();
  const [tramos, setTramos] = useState<Partial<Record<keyof DatosMovilidad, Tramo>>>(() =>
    Object.fromEntries(TESTS_MOVILIDAD.map((t) => [t, datos[t]?.tramo])),
  );
  const enviar = () => {
    const cuerpo = Object.fromEntries(TESTS_MOVILIDAD.map((t) => [t, tramos[t] ?? null])) as TramosMovilidad;
    guardar.mutate(cuerpo);
  };
  return (
    <>
      {TESTS.map((d, i) => (
        <TarjetaTest
          key={d.test}
          definicion={d}
          numero={i + 1}
          hecho={datos[d.test] !== undefined && datos[d.test] !== null}
          tramo={tramos[d.test]}
          resultado={textoResultado(datos[d.test])}
          alCambiar={(tramo) => {
            guardar.reset();
            setTramos((actual) => ({ ...actual, [d.test]: tramo }));
          }}
        />
      ))}
      <View style={estilos.nota}>
        <Texto estilo="nota" peso="700">{NOTA_MOVILIDAD}</Texto>
      </View>
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      {guardar.isSuccess ? <Aviso tipo="exito" mensaje="Guardado. Cuenta la próxima vez que generes o regeneres tu plan." /> : null}
      <Boton grande etiqueta="Guardar" etiquetaCargando="Guardando…" cargando={guardar.isPending} onPress={enviar} />
      <RetirarConsentimientoMedidas />
    </>
  );
}

function ConTests() {
  const movilidad = useMovilidad();
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">{`${TESTS.length} pruebas · sin material`}</Texto>
      <Texto estilo="texto">{INTRO}</Texto>
      <Texto estilo="nota" tono="secundario">{HEURISTICA}</Texto>
      <ConConsulta consulta={movilidad} cargando="Cargando tus tests…">
        {(datos) => <Formulario datos={datos} />}
      </ConConsulta>
    </>
  );
}

function Contenido() {
  const consentimiento = useConsentimientoMedidas();
  return <ConConsulta consulta={consentimiento}>{(dado) => (dado ? <ConTests /> : <PideConsentimientoMedidas titulo="Tus tests de movilidad, solo si tú quieres" />)}</ConConsulta>;
}

/** Los tres tests caseros de movilidad (RF-08): instrucciones, una respuesta cerrada por tramo y el resultado. */
export function Movilidad() {
  const router = useRouter();
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <Cabecera derecha={<BotonIcono icono="atras" etiqueta="Volver" onPress={() => router.back()} />} />
      <Texto estilo="pantalla" encabezado>Tests de movilidad</Texto>
      <Contenido />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.outline, backgroundColor: tema.color.surface },
    cabeza: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    titulo: { flex: 1 },
    estado: { paddingHorizontal: tema.space.s3, paddingVertical: tema.space.s1, borderRadius: tema.radius.xl, borderWidth: tema.border.fino, borderColor: tema.color.outline },
    ver: { minHeight: tema.hit.min, justifyContent: 'center' },
    pasos: { gap: tema.space.s2 },
    nota: { padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
  });
}
