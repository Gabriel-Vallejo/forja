// Foto de frente para las proporciones (RF-10, RF-11): cámara con guía y temporizador en el móvil, o subir un archivo.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { AnalisisPose } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { CLAVE_PROPORCIONES } from '../proporciones/consultas';
import { type Foto, prepararFoto } from '../proporciones/foto';
import { DEFINICIONES, esVigente } from '../proporciones/textos';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SEGUNDOS = 10;
const POSTURA = 'De frente, entera la figura de la cabeza a los tobillos, recta, con los brazos algo separados y ropa ajustada ante una pared lisa. Móvil apoyado a la altura de la cadera.';

function lineaResultado(m: AnalisisPose['proporciones'][number]) {
  if (!esVigente(m.nombre)) return null;
  const titulo = DEFINICIONES[m.nombre].titulo;
  return m.tramo === 'indeterminado'
    ? `${titulo}: no se ve claro. Repite la foto o ponlo a mano abajo.`
    : `${titulo}: ${m.tramo} (confianza ${m.confianza})`;
}

function Camara({ alDisparar, alCerrar }: { alDisparar: (foto: Foto) => void; alCerrar: () => void }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const camara = useRef<CameraView>(null);
  const [cuenta, setCuenta] = useState<number | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (cuenta === null) return;
    const reloj = setTimeout(async () => {
      if (cuenta > 1) return setCuenta(cuenta - 1);
      setCuenta(null);
      try {
        const foto = await camara.current?.takePictureAsync({ quality: 0.9 });
        if (foto) alDisparar(foto);
      } catch {
        setFallo(true);
      }
    }, 1000);
    return () => clearTimeout(reloj);
  }, [cuenta, alDisparar]);

  return (
    <View style={estilos.camara}>
      {/* Arriba: bajo el visor quedaba fuera de la pantalla del móvil. */}
      <Boton etiqueta={cuenta === null ? `Disparar en ${SEGUNDOS} s` : `Quedan ${cuenta} s`} deshabilitado={cuenta !== null} onPress={() => setCuenta(SEGUNDOS)} />
      <View style={estilos.visor}>
        <CameraView ref={camara} style={StyleSheet.absoluteFill} facing="back" />
        <View style={estilos.guia} pointerEvents="none" />
      </View>
      <Texto estilo="nota" tono="secundario">Mete la figura entera dentro del marco.</Texto>
      {fallo ? <Aviso tipo="error" mensaje="La cámara no ha podido hacer la foto. Repite o sube un archivo." /> : null}
      <Boton variante="texto" etiqueta="Cerrar la cámara" onPress={alCerrar} />
    </View>
  );
}

export function FotoProporciones() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [abierta, setAbierta] = useState(false);
  const analizar = useMutation({
    mutationFn: (foto: Foto) => prepararFoto(foto, (jpeg) => api.analizarFoto(jpeg)),
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_PROPORCIONES }),
    gcTime: 0,
  });
  const { mutate } = analizar;
  const [disparada] = useState(() => (foto: Foto) => {
    setAbierta(false);
    mutate(foto);
  });

  const subir = async () => {
    const elegida = await launchImageLibraryAsync({ mediaTypes: ['images'] });
    const foto = elegida.canceled ? undefined : elegida.assets[0];
    if (foto) mutate(foto);
  };
  const abrir = async () => {
    if (permiso?.granted) setAbierta(true);
    else if ((await pedirPermiso())?.granted) setAbierta(true);
  };

  return (
    <>
      <Texto estilo="heading" encabezado>Con una foto</Texto>
      <Texto tono="secundario">{POSTURA}</Texto>
      {abierta ? (
        <Camara alDisparar={disparada} alCerrar={() => setAbierta(false)} />
      ) : (
        <>
          {Platform.OS === 'web' ? null : <Boton etiqueta="Hacer la foto" deshabilitado={analizar.isPending} onPress={() => void abrir()} />}
          <Boton variante="secundario" etiqueta="Subir foto" etiquetaCargando="Analizando…" cargando={analizar.isPending} onPress={() => void subir()} />
        </>
      )}
      {permiso?.status === 'denied' ? <Texto estilo="nota" tono="secundario">Sin permiso de cámara puedes subir una foto o usar la cinta.</Texto> : null}
      {analizar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(analizar.error)} /> : null}
      {analizar.data?.proporciones.map((m) => <Texto key={m.nombre}>{lineaResultado(m)}</Texto>)}
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    camara: { gap: tema.space.s2 },
    visor: { aspectRatio: 3 / 4, overflow: 'hidden', borderRadius: tema.radius.md },
    guia: {
      position: 'absolute',
      top: '4%',
      bottom: '4%',
      left: '22%',
      right: '22%',
      borderWidth: tema.border.control,
      borderColor: tema.color.secondary,
      borderRadius: tema.radius.md,
      borderStyle: 'dashed',
    },
  });
}
