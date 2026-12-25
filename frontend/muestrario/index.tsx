import { useRouter } from 'expo-router';

import { Boton } from '../src/componentes/Boton';
import { Pantalla } from '../src/componentes/Pantalla';
import { Texto } from '../src/componentes/Texto';

const VISTAS = [
  ['Forja IA', '/ia'],
  ['Nutrición', '/nutricion'],
  ['Nutrición: cesta', '/dieta'],
  ['Suplementos', '/suplementos'],
  ['Visión: proporciones', '/proporciones'],
  ['Escáner de suplementos', '/escaner'],
  ['Visión: tomar la foto', '/vision-foto'],
  ['Visión: resultado de la foto', '/vision-resultado'],
  ['Escáner: resultado', '/escaner-resultado'],
] as const;

export default function Indice() {
  const router = useRouter();
  return (
    <Pantalla hueco="s3">
      <Texto estilo="pantalla" encabezado>Pantallas apagadas</Texto>
      {VISTAS.map(([nombre, ruta]) => (
        <Boton key={ruta} variante="secundario" etiqueta={nombre} onPress={() => router.push(ruta)} />
      ))}
    </Pantalla>
  );
}
