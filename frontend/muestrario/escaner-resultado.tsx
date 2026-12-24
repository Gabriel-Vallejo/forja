import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Pantalla } from '../src/componentes/Pantalla';
import { Ficha } from '../src/pantallas/Escaner';
import { ESCANEO } from './apiSintetica';

export default function ResultadoDeEscaner() {
  return (
    <Pantalla hueco="s25">
      <EncabezadoForja titulo="Escáner de suplementos" />
      <Ficha escaneo={ESCANEO} />
    </Pantalla>
  );
}
