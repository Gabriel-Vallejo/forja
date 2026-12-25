import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Pantalla } from '../src/componentes/Pantalla';
import { FotoProporciones } from '../src/pantallas/FotoProporciones';

/** La app no la enseña mientras la visión está apagada: aquí se revisa su diseño. */
export default function FotoDeVision() {
  return (
    <Pantalla hueco="s25">
      <EncabezadoForja titulo="Proporciones" />
      <FotoProporciones />
    </Pantalla>
  );
}
