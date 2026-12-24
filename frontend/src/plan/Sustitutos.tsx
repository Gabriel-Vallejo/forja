import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { Texto } from '../componentes/Texto';
import { useSesion } from '../sesion/sesion';

/** Ejercicios del mismo movimiento; se piden solo al abrirlos. */
export function Sustitutos({ idExterno }: { idExterno: string }) {
  const { api } = useSesion();
  const [pedidos, setPedidos] = useState(false);
  const consulta = useQuery({ queryKey: ['catalogo', 'sustitutos', idExterno], queryFn: () => api.sustitutos(idExterno), enabled: pedidos });
  if (!pedidos) return <Boton variante="secundario" etiqueta="Ver sustitutos" onPress={() => setPedidos(true)} />;
  return (
    <ConConsulta consulta={consulta} cargando="Buscando sustitutos…">
      {(sustitutos) =>
        sustitutos.length === 0 ? (
          <Texto estilo="nota" tono="secundario">No hay sustitutos para este ejercicio.</Texto>
        ) : (
          <>
            {sustitutos.map((s) => (
              <Texto key={s.idExterno} estilo="texto">{s.nombre}</Texto>
            ))}
          </>
        )
      }
    </ConConsulta>
  );
}
