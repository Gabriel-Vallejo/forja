// «Explícamelo»: un modelo redacta las razones que ya han decidido las reglas. No cambia nada del plan.
import { useMutation } from '@tanstack/react-query';

import { mensajeDeError } from '../api/errores';
import { esquemaExplicacion, type Razon } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { useSesion } from '../sesion/sesion';
import { useTrabajo } from '../trabajos/consultas';

function Resultado({ uuid, razones, otraVez }: { uuid: string; razones: readonly Razon[]; otraVez: () => void }) {
  const { estado, resultado } = useTrabajo(uuid);
  if (estado === 'esperando') return <Texto tono="secundario">Redactando…</Texto>;
  if (estado === 'tarda') return <Texto tono="secundario">Puede tardar: el modelo no siempre está encendido. Las razones de arriba ya lo explican.</Texto>;
  const leido = estado === 'hecho' ? esquemaExplicacion.safeParse(resultado) : undefined;
  if (!leido?.success) {
    return (
      <>
        <Texto tono="secundario">No ha salido la explicación. Las razones de arriba siguen valiendo.</Texto>
        <Boton variante="texto" etiqueta="Pedirla otra vez" onPress={otraVez} />
      </>
    );
  }
  // El backend numera las fuentes distintas en orden de aparición: r1, r2… (`ServicioExplicacion.carga`).
  const fuentes = [...new Set(razones.map((r) => r.fuente))];
  const citadas = leido.data.referencias.flatMap((id) => fuentes[Number(id.slice(1)) - 1] ?? []);
  return (
    <>
      <Texto>{leido.data.texto}</Texto>
      {citadas.map((f) => <Texto key={f} estilo="mini" tono="secundario">{`Fuente: ${f}`}</Texto>)}
      <Texto estilo="mini" tono="secundario">Lo redacta un modelo a partir de las reglas de arriba.</Texto>
    </>
  );
}

export function Explicacion({ dia, idExterno, razones }: { dia: number; idExterno: string; razones: readonly Razon[] }) {
  const { api } = useSesion();
  const pedir = useMutation({ mutationFn: () => api.pedirExplicacion(dia, idExterno), gcTime: 0 });
  if (pedir.data) return <Resultado uuid={pedir.data} razones={razones} otraVez={pedir.reset} />;
  return (
    <>
      {pedir.isError ? <Aviso tipo="error" mensaje={mensajeDeError(pedir.error)} /> : null}
      <Boton variante="texto" etiqueta="Explícamelo" etiquetaCargando="Pidiendo…" cargando={pedir.isPending} onPress={() => pedir.mutate()} />
    </>
  );
}
