import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Pantalla } from '../src/componentes/Pantalla';
import { ResultadoProporciones } from '../src/componentes/ResultadoProporciones';
import { MEDIDAS } from './apiSintetica';

export default function ResultadoDeVision() {
  return (
    <Pantalla hueco="s25">
      <EncabezadoForja titulo="Proporciones" />
      <ResultadoProporciones medidas={MEDIDAS} />
    </Pantalla>
  );
}
