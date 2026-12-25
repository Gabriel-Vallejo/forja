// Escáner de la etiqueta de un suplemento (RF-37, RF-40): foto o archivo y ficha de riesgo.
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { Escaneo } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { Confirmacion } from '../componentes/Confirmacion';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { EncabezadoForja } from '../componentes/EncabezadoForja';
import { PuntosConsentimiento } from '../componentes/PuntosConsentimiento';
import { VisorEtiqueta } from '../componentes/VisorEtiqueta';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import type { Foto } from '../proporciones/foto';
import {
  useConsentimientoSuplementos,
  useDarConsentimientoSuplementos,
  useEscanearSuplemento,
  useRetirarConsentimientoSuplementos,
} from '../suplementos/consultas';
import { textoAmbito, textoSellos, TIPO_AVISO, TITULO_VEREDICTO } from '../suplementos/textos';
import { type Theme, useTheme } from '../theme';

// v1. Pendiente de que la asesoría lo vea antes de activar el escáner en producción.
export const PUNTOS_SUPLEMENTOS = [
  { titulo: 'Qué se guarda', texto: 'Nada. Ni la foto ni el resultado del escaneo.' },
  {
    titulo: 'Qué pasa con la foto',
    texto: 'Viaja cifrada a un servidor de Forja en Azure (UE), se lee en memoria y se descarta. No va a tu galería, a ninguna base de datos ni a los registros técnicos.',
  },
  { titulo: 'Para qué', texto: 'Para buscar en los ingredientes declarados las sustancias de la lista del BOE y las alertas cargadas.' },
  { titulo: 'Si no lo das', texto: 'El resto de la app sigue funcionando igual.' },
  { titulo: 'Si te arrepientes', texto: 'Retirarlo es igual de fácil, en esta misma pantalla.' },
] as const;

function PideConsentimiento() {
  const router = useRouter();
  const dar = useDarConsentimientoSuplementos();
  return (
    <>
      <Texto estilo="seccion" encabezado>Antes de escanear</Texto>
      <Texto estilo="mini" tono="secundario">Tú decides si usarlo: lee qué pasa antes de dar permiso.</Texto>
      <PuntosConsentimiento puntos={PUNTOS_SUPLEMENTOS} />
      {dar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(dar.error)} /> : null}
      <Boton grande etiqueta="Acepto" etiquetaCargando="Guardando…" cargando={dar.isPending} onPress={() => dar.mutate()} />
      <Boton variante="secundario" etiqueta="Ahora no" deshabilitado={dar.isPending} onPress={() => router.back()} />
    </>
  );
}

export function Ficha({ escaneo }: { escaneo: Escaneo }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <View style={estilos.ficha}>
      <Texto estilo="nota" tono="secundario">Riesgo por ingredientes declarados</Texto>
      <Aviso tipo={TIPO_AVISO[escaneo.veredicto]} mensaje={TITULO_VEREDICTO[escaneo.veredicto]} />
      {escaneo.listaCaducada ? (
        <Aviso tipo="aviso" mensaje="La lista de sustancias cargada ya no está vigente: puede faltar alguna incorporación nueva." />
      ) : null}
      {escaneo.lecturaIncompleta ? (
        <Texto>La lectura está incompleta: puede haber ingredientes que no se han leído. Repite la foto de la lista entera, con luz y sin brillos.</Texto>
      ) : null}
      {escaneo.hallazgos.map((h) => (
        <View key={`${h.categoria}-${h.sustancia}`} style={estilos.punto}>
          <Texto peso="700">{h.sustancia}</Texto>
          <Texto estilo="nota" tono="secundario">
            {`${h.categoria}, ${textoAmbito(h.ambito)}. Leído: «${h.textoLeido}»${h.coincidencia === 'exacta' ? '' : ' (parecido, no exacto)'}.`}
          </Texto>
          {h.url ? <Boton variante="texto" etiqueta="Ver la alerta" etiquetaAccesible={`Ver la alerta de ${h.sustancia}`} onPress={() => void Linking.openURL(h.url as string)} /> : null}
        </View>
      ))}
      <Texto>{textoSellos(escaneo.sellos)}</Texto>
      <Texto estilo="nota" tono="secundario">{escaneo.aviso}</Texto>
      <Texto estilo="data" tono="secundario">{`Lista ${escaneo.versionLista} · alertas hasta ${escaneo.coberturaAlertas.fechaCorte}`}</Texto>
    </View>
  );
}

function Camara({ alDisparar, alCerrar }: { alDisparar: (foto: Foto) => void; alCerrar: () => void }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const camara = useRef<CameraView>(null);
  const [fallo, setFallo] = useState(false);
  const disparar = async () => {
    try {
      const foto = await camara.current?.takePictureAsync({ quality: 0.9 });
      if (foto) alDisparar(foto);
    } catch {
      setFallo(true);
    }
  };
  return (
    <View style={estilos.punto}>
      <Boton etiqueta="Disparar" onPress={() => void disparar()} />
      <View style={estilos.visor}>
        <CameraView ref={camara} style={StyleSheet.absoluteFill} facing="back" />
      </View>
      <Texto estilo="nota" tono="secundario">Que la lista de ingredientes entre entera y se lea.</Texto>
      {fallo ? <Aviso tipo="error" mensaje="La cámara no ha podido hacer la foto. Repite o sube un archivo." /> : null}
      <Boton variante="texto" etiqueta="Cerrar la cámara" onPress={alCerrar} />
    </View>
  );
}

function Lector() {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [abierta, setAbierta] = useState(false);
  const escanear = useEscanearSuplemento();
  const retirar = useRetirarConsentimientoSuplementos();
  const [confirmando, setConfirmando] = useState(false);

  const disparada = (foto: Foto) => {
    setAbierta(false);
    escanear.mutate(foto);
  };
  const subir = async () => {
    const elegida = await launchImageLibraryAsync({ mediaTypes: ['images'] });
    const foto = elegida.canceled ? undefined : elegida.assets[0];
    if (foto) escanear.mutate(foto);
  };
  const abrir = async () => {
    if (permiso?.granted || (await pedirPermiso())?.granted) setAbierta(true);
  };

  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Lee la lista de ingredientes</Texto>
      {abierta ? (
        <Camara alDisparar={disparada} alCerrar={() => setAbierta(false)} />
      ) : (
        <>
          <VisorEtiqueta titulo="Haz una foto a la lista de ingredientes del envase." detalle="Que se lea entera y sin brillos." />
          {Platform.OS === 'web' ? null : <Boton etiqueta="Hacer la foto" deshabilitado={escanear.isPending} onPress={() => void abrir()} />}
          <Boton variante="secundario" etiqueta="Subir foto" etiquetaCargando="Leyendo la etiqueta…" cargando={escanear.isPending} onPress={() => void subir()} />
        </>
      )}
      {permiso?.status === 'denied' ? <Texto estilo="nota" tono="secundario">Sin permiso de cámara puedes subir una foto.</Texto> : null}
      {escanear.isError ? <Aviso tipo="error" mensaje={mensajeDeError(escanear.error)} /> : null}
      {escanear.data ? <Ficha escaneo={escanear.data} /> : null}
      {retirar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(retirar.error)} /> : null}
      <Boton variante="texto" etiqueta="Retirar mi consentimiento" onPress={() => setConfirmando(true)} />
      {confirmando ? (
        <Confirmacion
          mensaje="El escáner dejará de funcionar hasta que lo vuelvas a dar. No hay nada guardado que borrar."
          etiquetaConfirmar="Retirar"
          etiquetaCargando="Retirando…"
          cargando={retirar.isPending}
          alConfirmar={() => retirar.mutate()}
          alCancelar={() => setConfirmando(false)}
        />
      ) : null}
    </>
  );
}

export function Escaner() {
  const consentimiento = useConsentimientoSuplementos();
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <EncabezadoForja titulo="Escáner de suplementos" />
      <ConConsulta consulta={consentimiento}>{(dado) => (dado ? <Lector /> : <PideConsentimiento />)}</ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    punto: { gap: tema.space.s1 },
    ficha: { ...estiloTarjeta(tema), gap: tema.space.s3, padding: tema.space.s4 },
    visor: { aspectRatio: 3 / 4, overflow: 'hidden', borderRadius: tema.radius.md },
  });
}
