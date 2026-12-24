import { ErrorApi, mensajeDeError } from '../api/errores';
import { Recordatorios } from '../avisos/Recordatorios';
import { Aviso } from '../componentes/Aviso';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { useAjustesApp, useGuardarAjustesApp } from '../plan/ajustesApp';
import { DESCANSO_MS, formatoDescanso } from '../registro/descanso';

export { SIN_PERMISO } from '../avisos/Recordatorios';
export const SIN_SERVIDOR = 'El servidor todavía no guarda estos ajustes: el descanso es de 2:00 hasta que se actualice.';

const OPCIONES_DESCANSO = [60, 90, 120, 150, 180, 240, 300].map((s) => ({ valor: String(s), etiqueta: formatoDescanso(s * 1000) }));

const OPCIONES_UNIDAD = [{ valor: 'kg', etiqueta: 'Kilos (kg)' }, { valor: 'lb', etiqueta: 'Libras (lb)' }];

const OPCIONES_TEMA = [
  { valor: 'oscuro', etiqueta: 'Oscuro' },
  { valor: 'claro', etiqueta: 'Claro' },
  { valor: 'sistema', etiqueta: 'Como el móvil' },
];

export function AjustesApp() {
  const consulta = useAjustesApp();
  const guardar = useGuardarAjustesApp();
  const sinServidor = consulta.error instanceof ErrorApi && consulta.error.estado === 404;
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Ajustes" />
      {sinServidor ? (
        <Aviso tipo="info" mensaje={SIN_SERVIDOR} />
      ) : (
        <ConConsulta consulta={consulta} cargando="Cargando tus ajustes…">
          {(ajustes) => (
            <>
              <Seleccion
                etiqueta="Descanso entre series"
                opciones={OPCIONES_DESCANSO}
                valor={String(guardar.isPending ? guardar.variables.descansoSegundos : (ajustes.descansoSegundos ?? DESCANSO_MS / 1000))}
                alCambiar={(v) => v && guardar.mutate({ ...ajustes, descansoSegundos: Number(v) })}
              />
              <Seleccion
                etiqueta="Tema"
                opciones={OPCIONES_TEMA}
                valor={guardar.isPending ? guardar.variables.tema : ajustes.tema}
                alCambiar={(v) => v && guardar.mutate({ ...ajustes, tema: v })}
              />
              <Seleccion
                etiqueta="Unidad de peso"
                opciones={OPCIONES_UNIDAD}
                valor={guardar.isPending ? guardar.variables.unidad : ajustes.unidad}
                alCambiar={(v) => v && guardar.mutate({ ...ajustes, unidad: v })}
              />
              <Texto estilo="nota" tono="secundario">La calculadora y los rangos siguen en kg.</Texto>
              <Texto estilo="nota" tono="secundario">Vale para los descansos que empiecen a partir de ahora.</Texto>
              <Recordatorios ajustes={ajustes} alGuardar={(nuevos) => guardar.mutate(nuevos)} />
              {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
            </>
          )}
        </ConConsulta>
      )}
    </Pantalla>
  );
}
