// Tablero «10 · Suplementos»: todo inventado, para revisar el diseño. Sin dosis: Forja no las recomienda.
import { useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { BarraDeVuelta } from '../src/componentes/BarraDeVuelta';
import { Boton } from '../src/componentes/Boton';
import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Icono } from '../src/componentes/Icono';
import { Pantalla } from '../src/componentes/Pantalla';
import { estiloTarjeta } from '../src/componentes/Tarjeta';
import { Texto } from '../src/componentes/Texto';
import { type Theme, useTheme } from '../src/theme';

const PRODUCTOS = [
  { imagen: require('../assets/originales/suplementos/creatina.webp'), nombre: 'Creatina monohidrato (ejemplo)', detalle: 'Diario' },
  { imagen: require('../assets/originales/suplementos/proteina.webp'), nombre: 'Proteína de suero (ejemplo)', detalle: 'Después de entrenar' },
  { imagen: require('../assets/originales/suplementos/omega.webp'), nombre: 'Omega-3 (ejemplo)', detalle: 'Diario' },
  { imagen: require('../assets/originales/suplementos/multi.webp'), nombre: 'Multivitamínico (ejemplo)', detalle: 'Diario' },
  { imagen: require('../assets/originales/suplementos/electrolitos.webp'), nombre: 'Electrolitos (ejemplo)', detalle: 'Al entrenar' },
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
          <Image source={p.imagen} style={estilos.envase} />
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
    envase: { width: tema.hit.icono + tema.space.s3, height: tema.hit.icono + tema.space.s3 },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
