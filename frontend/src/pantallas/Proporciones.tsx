import { useState } from 'react';

import { mensajeDeError } from '../api/errores';
import { type NombreProporcion, type Proporcion, type TramoProporcion } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { Confirmacion } from '../componentes/Confirmacion';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { EncabezadoForja } from '../componentes/EncabezadoForja';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { useConsentimientoFotos, useGuardarProporciones, useProporciones, useRetirarConsentimientoFotos } from '../proporciones/consultas';
import { FOTO_PROPORCIONES_DISPONIBLE } from '../proporciones/disponible';
import { DEFINICIONES, HEURISTICA_PALANCAS, VIGENTES } from '../proporciones/textos';
import { PideConsentimientoFotos } from './ConsentimientoFotos';
import { FotoProporciones } from './FotoProporciones';

type Elegidos = Partial<Record<NombreProporcion, TramoProporcion>>;

function Formulario({ guardadas, guardar }: { guardadas: Proporcion[]; guardar: ReturnType<typeof useGuardarProporciones> }) {
  const [elegidos, setElegidos] = useState<Elegidos>(() => Object.fromEntries(guardadas.map((p) => [p.nombre, p.tramo])));
  const enviar = () =>
    guardar.mutate(VIGENTES.flatMap((nombre) => {
      const tramo = elegidos[nombre];
      return tramo ? [{ nombre, tramo }] : [];
    }));
  return (
    <>
      <Texto>Con una cinta métrica: divide el primer número entre el segundo y elige el tramo. Deja sin elegir lo que no sepas.</Texto>
      {VIGENTES.map((nombre) => {
        const d = DEFINICIONES[nombre];
        return (
          <Seleccion
            key={nombre}
            etiqueta={d.titulo}
            ayuda={d.medir}
            opciones={d.opciones}
            valor={elegidos[nombre]}
            alCambiar={(tramo) => setElegidos({ ...elegidos, [nombre]: tramo })}
            opcional
          />
        );
      })}
      <Texto estilo="nota" tono="secundario">{HEURISTICA_PALANCAS}</Texto>
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      {guardar.isSuccess ? <Aviso tipo="exito" mensaje="Guardado. Cuenta la próxima vez que generes tu plan." /> : null}
      <Boton etiqueta="Guardar" etiquetaCargando="Guardando…" cargando={guardar.isPending} onPress={enviar} />
    </>
  );
}

function Retirar() {
  const [confirmando, setConfirmando] = useState(false);
  const retirar = useRetirarConsentimientoFotos();
  if (!confirmando) return <Boton variante="texto" etiqueta="Retirar mi consentimiento" onPress={() => setConfirmando(true)} />;
  return (
    <Confirmacion
      mensaje="Se borrarán tus tramos de proporciones. Forja seguirá funcionando sin ellos. No se puede deshacer."
      etiquetaConfirmar="Sí, retirar y borrar"
      etiquetaCargando="Borrando…"
      cargando={retirar.isPending}
      error={retirar.isError ? mensajeDeError(retirar.error) : undefined}
      alConfirmar={() => retirar.mutate()}
      alCancelar={() => setConfirmando(false)}
    />
  );
}

function Contenido() {
  const guardadas = useProporciones();
  // Fuera del formulario: al guardar cambia la lista y la clave lo rehace, y el aviso de «Guardado» se perdería.
  const guardar = useGuardarProporciones();
  return (
    <>
      <ConConsulta consulta={guardadas}>
        {(lista) => (
          <>
            {FOTO_PROPORCIONES_DISPONIBLE ? <FotoProporciones /> : null}
            {/* La clave rehace el formulario cuando la foto cambia lo guardado. */}
            <Formulario key={JSON.stringify(lista)} guardadas={lista} guardar={guardar} />
          </>
        )}
      </ConConsulta>
      <Retirar />
    </>
  );
}

export function Proporciones() {
  const consentimiento = useConsentimientoFotos();
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <EncabezadoForja titulo="Proporciones" />
      <ConConsulta consulta={consentimiento}>{(dado) => (dado ? <Contenido /> : <PideConsentimientoFotos />)}</ConConsulta>
    </Pantalla>
  );
}
