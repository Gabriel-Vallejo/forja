// Tablero «10 · Suplementos»: todo inventado, para revisar el diseño. Sin dosis: Forja no las recomienda.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BarraDeVuelta } from '../src/componentes/BarraDeVuelta';
import { Boton } from '../src/componentes/Boton';
import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Icono } from '../src/componentes/Icono';
import { Pantalla } from '../src/componentes/Pantalla';
import { estiloTarjeta } from '../src/componentes/Tarjeta';
import { Texto } from '../src/componentes/Texto';
import { type Theme, useTheme } from '../src/theme';

const PRODUCTOS = [
  { nombre: 'Creatina monohidrato (ejemplo)', detalle: 'Diario' },
  { nombre: 'Proteína de suero (ejemplo)', detalle: 'Después de entrenar' },
  { nombre: 'Omega-3 (ejemplo)', detalle: 'Diario' },
  { nombre: 'Vitamina D (ejemplo)', detalle: 'Diario' },
];

export default function Suplementos() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Pantalla hueco="s3" bordes={['left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <EncabezadoForja titulo="Suplementos" />
      <Texto estilo="seccion" encabezado>Mi plan</Texto>
      {PRODUCTOS.map((p) => (
        <View key={p.nombre} style={estilos.fila}>
          <View style={estilos.textos}>
            <Texto peso="700">{p.nombre}</Texto>
            <Texto estilo="mini" tono="secundario">{p.detalle}</Texto>
          </View>
          <Icono nombre="check" color={tema.color.success} />
        </View>
      ))}
      <Boton variante="secundario" icono="camara" etiqueta="Escanear una etiqueta" onPress={() => router.push('/escaner')} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, padding: tema.space.s35 },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
