// «Cuéntame» (RF-05, RF-20): texto libre → banderas por reglas → un modelo propone y la persona confirma.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { mensajeDeError } from '../api/errores';
import { esquemaTranscripcion, type SolicitudBanderas } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { usePreguntasDolor } from '../componentes/PreguntasDolor';
import { Texto } from '../componentes/Texto';
import { CLAVE_BLOQUEO } from '../limitaciones/consultas';
import { uuidv7 } from '../registro/uuidv7';
import { useSesion } from '../sesion/sesion';
import { useTrabajo } from '../trabajos/consultas';
import { ConConsentimiento } from './ConConsentimiento';
import { Entendido } from './Entendido';

const MAXIMO = 2000;

function Formulario() {
  const router = useRouter();
  return <Boton variante="secundario" etiqueta="Usar el formulario" onPress={() => router.push('/limitacion')} />;
}

function Espera({ uuid }: { uuid: string }) {
  const { estado, resultado } = useTrabajo(uuid);
  if (estado === 'esperando') return <Texto>Leyendo lo que has escrito…</Texto>;
  if (estado === 'tarda') {
    return (
      <>
        <Texto>Puede tardar: el modelo no siempre está encendido. Puedes salir y usar el formulario guiado.</Texto>
        <Formulario />
      </>
    );
  }
  const leido = estado === 'hecho' ? esquemaTranscripcion.safeParse(resultado) : undefined;
  if (!leido?.success || leido.data.restricciones.length + leido.data.ambiguedades.length === 0) {
    return (
      <>
        <Aviso tipo="aviso" mensaje="No he podido sacar ninguna limitación de tu texto. Añádela con el formulario guiado." />
        <Formulario />
      </>
    );
  }
  return <Entendido transcripcion={leido.data} />;
}

function Contenido() {
  const { api } = useSesion();
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  // Mismo texto, misma clave: un doble toque o un reintento no encolan dos trabajos.
  const clave = useRef<{ texto: string; clave: string } | null>(null);
  const contar = useMutation({
    mutationFn: ({ limpio, senales }: { limpio: string; senales: SolicitudBanderas }) => {
      if (clave.current?.texto !== limpio) clave.current = { texto: limpio, clave: uuidv7() };
      return api.contarLimitaciones(limpio, senales, clave.current.clave);
    },
    // Con bandera o sin ella, el bloqueo que recuerda el backend puede haber cambiado.
    onSuccess: () => consultas.invalidateQueries({ queryKey: CLAVE_BLOQUEO }),
    gcTime: 0,
  });
  // Las diez preguntas van en el mismo envío que el texto (INV-26): el texto solo puede añadir un aviso.
  const preguntas = usePreguntasDolor(() => contar.reset());
  const limpio = texto.trim();
  return (
    <>
      <Texto estilo="mini" tono="secundario">Te responde una IA: propone limitaciones y tú las confirmas.</Texto>
      <Texto tono="secundario">Primero contesta estas preguntas. No se guardan: solo sirven para saber si puedo proponerte algo.</Texto>
      {preguntas.vista}
      <CampoTexto
        etiqueta="Cuéntame qué te limita"
        ayuda="Con tus palabras: qué zona, qué lado y qué no puedes hacer. Sin nombres de nadie."
        valor={texto}
        alCambiar={(t) => {
          setTexto(t);
          contar.reset();
        }}
        multiline
        maxLength={MAXIMO}
      />
      {contar.isError ? (
        <>
          <Aviso tipo="error" mensaje={mensajeDeError(contar.error)} />
          <Formulario />
        </>
      ) : null}
      <Boton etiqueta="Enviar" etiquetaCargando="Enviando…" cargando={contar.isPending} deshabilitado={limpio === '' || !preguntas.solicitud} onPress={() => preguntas.solicitud && contar.mutate({ limpio, senales: preguntas.solicitud })} />
      {contar.data?.banderas.map((b) => <Aviso key={b.codigo} tipo="aviso" mensaje={b.motivo} />)}
      {contar.data && contar.data.banderas.length === 0 && contar.data.trabajo ? <Espera key={contar.data.trabajo} uuid={contar.data.trabajo} /> : null}
    </>
  );
}

export function Cuentame() {
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Cuéntame" />
      <ConConsentimiento>
        <Contenido />
      </ConConsentimiento>
    </Pantalla>
  );
}
