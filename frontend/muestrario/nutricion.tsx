// Tablero «09 · Nutrición»: todo inventado, para revisar el diseño. La función sigue apagada.
import { useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { BarraDeVuelta } from '../src/componentes/BarraDeVuelta';
import { EncabezadoForja } from '../src/componentes/EncabezadoForja';
import { Pantalla } from '../src/componentes/Pantalla';
import { Segmentado } from '../src/componentes/Segmentado';
import { estiloTarjeta } from '../src/componentes/Tarjeta';
import { Texto } from '../src/componentes/Texto';
import { type Theme, useTheme } from '../src/theme';

const PESTANAS = ['Hoy', 'Cesta'] as const;
const LADO = 140;
const GROSOR = 12;
const KCAL = { llevas: 1485, total: 1800 };
const MACROS = [
  { nombre: 'Proteína', llevas: 112, total: 170, color: 'success' },
  { nombre: 'Carbohidratos', llevas: 168, total: 200, color: 'warning' },
  { nombre: 'Grasas', llevas: 42, total: 60, color: 'warning' },
] as const;
const COMIDAS = [
  { nombre: 'Desayuno', detalle: '512 kcal · 42 g prot.', imagen: require('../assets/originales/comidas/tostada-huevo-aguacate.webp') },
  { nombre: 'Comida', detalle: '678 kcal · 41 g prot.', imagen: require('../assets/originales/comidas/pollo-arroz-verduras.webp') },
  { nombre: 'Cena', detalle: '295 kcal · 29 g prot.', imagen: require('../assets/originales/comidas/salmon-quinoa.webp') },
];

export default function Nutricion() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const radio = (LADO - GROSOR) / 2;
  const vuelta = 2 * Math.PI * radio;
  return (
    <Pantalla hueco="s3" bordes={['left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <EncabezadoForja titulo="Nutrición" />
      <Segmentado subrayado etiqueta="Nutrición" opciones={PESTANAS} valor="Hoy" alElegir={(p) => p === 'Cesta' && router.push('/dieta')} />
      <View style={estilos.resumen}>
        <View accessible accessibilityLabel={`${KCAL.llevas} de ${KCAL.total} kcal`} style={estilos.anillo}>
          <Svg width={LADO} height={LADO}>
            <Circle cx={LADO / 2} cy={LADO / 2} r={radio} stroke={tema.color.surfaceVariant} strokeWidth={GROSOR} fill="none" />
            <Circle cx={LADO / 2} cy={LADO / 2} r={radio} stroke={tema.color.primary} strokeWidth={GROSOR} strokeLinecap="round" strokeDasharray={`${vuelta} ${vuelta}`} strokeDashoffset={vuelta * (1 - KCAL.llevas / KCAL.total)} transform={`rotate(-90 ${LADO / 2} ${LADO / 2})`} fill="none" />
          </Svg>
          <View style={estilos.centro}>
            <Texto estilo="cifraPequena" color={tema.color.primary}>{KCAL.llevas}</Texto>
            <Texto estilo="dataMini" tono="secundario">{`${KCAL.total} kcal`}</Texto>
          </View>
        </View>
        <View style={estilos.macros}>
          {MACROS.map((m) => (
            <View key={m.nombre} style={estilos.macro}>
              <Texto estilo="mini" peso="700">{m.nombre}</Texto>
              <Texto estilo="dataMini" tono="secundario">{`${m.llevas} / ${m.total} g`}</Texto>
              <View style={estilos.carril}>
                <View style={[estilos.avance, { width: `${Math.round((m.llevas / m.total) * 100)}%`, backgroundColor: tema.color[m.color] }]} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <Texto estilo="seccion" encabezado>Comidas de hoy</Texto>
      {COMIDAS.map((c) => (
        <View key={c.nombre} style={estilos.fila}>
          <Image source={c.imagen} style={estilos.plato} />
          <View style={estilos.textos}>
            <Texto peso="700">{c.nombre}</Texto>
            <Texto estilo="dataMini" tono="secundario">{c.detalle}</Texto>
          </View>
        </View>
      ))}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    resumen: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: tema.space.s4 },
    anillo: { width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' },
    centro: { position: 'absolute', alignItems: 'center' },
    macros: { flexGrow: 1, flexBasis: LADO, gap: tema.space.s2 },
    macro: { gap: tema.space.s05 },
    carril: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant, overflow: 'hidden' },
    avance: { height: tema.space.s15 },
    fila: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, padding: tema.space.s35 },
    plato: { width: tema.hit.icono + tema.space.s3, height: tema.hit.icono + tema.space.s3, borderRadius: tema.radius.sm },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
