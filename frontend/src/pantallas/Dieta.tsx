import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { Cesta, DatosObjetivos, Producto } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { CampoTexto } from '../componentes/CampoTexto';
import { ConConsulta } from '../componentes/ConConsulta';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { EncabezadoForja } from '../componentes/EncabezadoForja';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { useBorrarProducto, useCesta, useCrearProducto, useObjetivosDieta, useProductos } from '../dieta/consultas';
import { CAMPOS_OBJETIVOS, CAMPOS_PRODUCTO, CARBOHIDRATOS_DIARIOS, euros, leer, leerCampos, PROTEINA_DIARIA } from '../dieta/formulario';
import { type Theme, useTheme } from '../theme';

const DECIMAL = 'decimal-pad';
const SEXOS = [
  { valor: 'hombre', etiqueta: 'Hombre' },
  { valor: 'mujer', etiqueta: 'Mujer' },
  { valor: 'no_indica', etiqueta: 'Prefiero no decirlo' },
] as const;
const ACTIVIDADES = [
  // «Ligera» no se ofrece: en NASEM cae en la misma categoría. La API la sigue aceptando.
  { valor: 'sedentaria', etiqueta: 'Poco o nada activa' },
  { valor: 'moderada', etiqueta: 'Moderada' },
  { valor: 'alta', etiqueta: 'Alta' },
  { valor: 'muy_alta', etiqueta: 'Muy alta' },
] as const;

type Sexo = DatosObjetivos['sexo'];
type Actividad = DatosObjetivos['actividad'];

function Objetivos({ alCalcular }: { alCalcular: (proteina: number) => void }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const calcular = useObjetivosDieta();
  const [sexo, setSexo] = useState<Sexo>('no_indica');
  const [actividad, setActividad] = useState<Actividad>('moderada');
  const [textos, setTextos] = useState({ edad: '', alturaCm: '', pesoKg: '' });
  const [errores, setErrores] = useState<Partial<typeof textos>>({});

  const enviar = () => {
    const leido = leerCampos(CAMPOS_OBJETIVOS, textos);
    if ('errores' in leido) {
      setErrores(leido.errores);
      return;
    }
    setErrores({});
    calcular.mutate({ sexo, actividad, ...leido.valores }, { onSuccess: (o) => alCalcular(o.proteinaGramos) });
  };

  return (
    <View style={estilos.seccion}>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Tus objetivos · no se guardan</Texto>
      <Texto estilo="seccion" encabezado>Calcula tu rango diario</Texto>
      <Texto estilo="mini" tono="secundario">Estimación, no pauta médica.</Texto>
      <Seleccion etiqueta="Sexo" opciones={SEXOS} valor={sexo} alCambiar={(v) => v && setSexo(v)} />
      {(Object.keys(CAMPOS_OBJETIVOS) as (keyof typeof textos)[]).map((clave) => (
        <CampoTexto
          key={clave}
          etiqueta={CAMPOS_OBJETIVOS[clave].etiqueta}
          valor={textos[clave]}
          keyboardType={DECIMAL}
          error={errores[clave]}
          alCambiar={(v) => setTextos((t) => ({ ...t, [clave]: v }))}
        />
      ))}
      <Seleccion etiqueta="Actividad diaria" opciones={ACTIVIDADES} valor={actividad} alCambiar={(v) => v && setActividad(v)} />
      {calcular.isError ? <Aviso tipo="error" mensaje={mensajeDeError(calcular.error)} /> : null}
      <Boton grande etiqueta="Calcular objetivos" etiquetaCargando="Calculando…" cargando={calcular.isPending} onPress={enviar} />
      {calcular.data ? (
        <View style={estilos.resultado} accessibilityRole="summary">
          <Texto estilo="heading">{`Entre ${calcular.data.kcalMinimas} y ${calcular.data.kcalMaximas} kcal y ${calcular.data.proteinaGramos} g de proteína al día`}</Texto>
          <Texto estilo="nota" tono="secundario">
            Es una estimación: el rango de energía sale de las ecuaciones de gasto total de NASEM, 2023 (lo más probable, unas {calcular.data.kcalDiarias} kcal). Aproximadamente una de cada tres personas queda fuera de este rango. La proteína, de 1,6 g por kilo (Morton 2018). No es una pauta médica.
          </Texto>
        </View>
      ) : null}
    </View>
  );
}

const PRODUCTO_VACIO = { gramosEnvase: '', precio: '', proteinaPor100g: '', carbohidratosPor100g: '', kcalPor100g: '', maximoEnvases: '14' };

function NuevoProductoForm() {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const crear = useCrearProducto();
  const [nombre, setNombre] = useState('');
  const [textos, setTextos] = useState(PRODUCTO_VACIO);
  const [errores, setErrores] = useState<Partial<typeof PRODUCTO_VACIO> & { nombre?: string }>({});
  const [abierto, setAbierto] = useState(false);

  const enviar = () => {
    const leido = leerCampos(CAMPOS_PRODUCTO, textos);
    const sinNombre = nombre.trim() === '' ? 'Ponle un nombre.' : undefined;
    if ('errores' in leido || sinNombre) {
      setErrores({ ...('errores' in leido ? leido.errores : {}), nombre: sinNombre });
      return;
    }
    setErrores({});
    const { precio, ...resto } = leido.valores;
    crear.mutate(
      { nombre: nombre.trim(), precioCentimos: Math.round(precio * 100), ...resto },
      {
        onSuccess: () => {
          setNombre('');
          setTextos(PRODUCTO_VACIO);
        },
      },
    );
  };

  if (!abierto) return <Boton etiqueta="+ Añadir producto" etiquetaAccesible="Nuevo producto" onPress={() => setAbierto(true)} />;
  return (
    <View style={estilos.formulario}>
      <Texto estilo="seccion" encabezado>Añadir un producto</Texto>
      <Texto estilo="nota" tono="secundario">Copia la nutrición de la etiqueta y el precio del lineal.</Texto>
      <CampoTexto etiqueta="Nombre del producto" valor={nombre} maxLength={120} error={errores.nombre} alCambiar={setNombre} />
      {(Object.keys(CAMPOS_PRODUCTO) as (keyof typeof textos)[]).map((clave) => (
        <CampoTexto
          key={clave}
          etiqueta={CAMPOS_PRODUCTO[clave].etiqueta}
          valor={textos[clave]}
          keyboardType={DECIMAL}
          error={errores[clave]}
          alCambiar={(v) => setTextos((t) => ({ ...t, [clave]: v }))}
        />
      ))}
      {crear.isError ? <Aviso tipo="error" mensaje={mensajeDeError(crear.error)} /> : null}
      <Boton variante="secundario" etiqueta="Añadir producto" etiquetaCargando="Guardando…" cargando={crear.isPending} onPress={enviar} />
    </View>
  );
}

function ListaProductos({ productos }: { productos: Producto[] }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const borrar = useBorrarProducto();
  if (productos.length === 0) return <Texto tono="secundario">Todavía no tienes productos.</Texto>;
  return (
    <View style={estilos.seccion}>
      {borrar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(borrar.error)} /> : null}
      {productos.map((p) => (
        <View key={p.id} style={estilos.fila}>
          <View style={estilos.textos}>
            <Texto estilo="texto" peso="700">{p.nombre}</Texto>
            <Texto estilo="mini" tono="secundario">
              {`${p.gramosEnvase} g · ${p.precios[0] ? euros(p.precios[0].centimos) : 'sin precio'} · ${p.proteinaPor100g} g de proteína por 100 g`}
            </Texto>
          </View>
          <Boton variante="texto" etiqueta="Borrar" etiquetaAccesible={`Borrar ${p.nombre}`} onPress={() => borrar.mutate(p.id)} />
        </View>
      ))}
    </View>
  );
}

function Resultado({ cesta }: { cesta: Cesta }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  if (!cesta.posible) return <Aviso tipo="aviso" mensaje={cesta.motivo ?? 'No hay una cesta que cumpla esos límites.'} />;
  return (
    <View style={estilos.resultado} accessibilityRole="summary">
      <Texto estilo="heading">{`${euros(cesta.costeCentimos)} a la semana`}</Texto>
      <Aviso tipo="aviso" mensaje="La cesta no tiene en cuenta alergias ni intolerancias: revisa cada producto antes de comprarlo." />
      {cesta.lineas.map((l) => (
        <Texto key={l.id}>{`${l.envases} × ${l.nombre} · ${euros(l.costeCentimos)}`}</Texto>
      ))}
      <Texto estilo="nota" tono="secundario">
        {`Al día: ${cesta.proteinaPorDia} g de proteína, ${cesta.carbohidratosPorDia} g de carbohidratos y ${cesta.kcalPorDia} kcal.`}
      </Texto>
    </View>
  );
}

function CestaBarata({ proteina, alCambiarProteina }: { proteina: string; alCambiarProteina: (v: string) => void }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const cesta = useCesta();
  const [carbos, setCarbos] = useState('');
  const [errores, setErrores] = useState<{ proteina?: string; carbos?: string }>({});

  const enviar = () => {
    const p = leer(proteina, PROTEINA_DIARIA);
    const c = carbos.trim() === '' ? undefined : leer(carbos, CARBOHIDRATOS_DIARIOS);
    if (typeof p === 'string' || typeof c === 'string') {
      setErrores({ proteina: typeof p === 'string' ? p : undefined, carbos: typeof c === 'string' ? c : undefined });
      return;
    }
    setErrores({});
    cesta.mutate({ proteinaGramos: p, ...(c !== undefined && { carbohidratosMaximos: c }) });
  };

  return (
    <View style={estilos.seccion}>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Cesta semanal más barata</Texto>
      <Texto estilo="seccion" encabezado>Define tus mínimos y topes</Texto>
      <View style={estilos.pareja}>
        <View style={estilos.textos}>
          <CampoTexto etiqueta={PROTEINA_DIARIA.etiqueta} valor={proteina} keyboardType={DECIMAL} error={errores.proteina} alCambiar={alCambiarProteina} />
        </View>
        <View style={estilos.textos}>
          <CampoTexto
            etiqueta={CARBOHIDRATOS_DIARIOS.etiqueta}
            ayuda="Vacío: sin tope."
            valor={carbos}
            keyboardType={DECIMAL}
            error={errores.carbos}
            alCambiar={setCarbos}
          />
        </View>
      </View>
      {cesta.isError ? <Aviso tipo="error" mensaje={mensajeDeError(cesta.error)} /> : null}
      <Boton grande etiqueta="Calcular cesta" etiquetaCargando="Calculando…" cargando={cesta.isPending} onPress={enviar} />
      {cesta.data ? <Resultado cesta={cesta.data} /> : null}
    </View>
  );
}

/** ProteEuro: objetivos, tus productos y la cesta semanal más barata que llega a tu proteína. */
export function Dieta() {
  const productos = useProductos();
  const [proteina, setProteina] = useState('');
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <EncabezadoForja titulo="Dieta" />
      <Objetivos alCalcular={(g) => setProteina(String(g))} />
      <Texto estilo="etiquetaEstrecha" tono="secundario">Productos que guardas</Texto>
      <Texto estilo="seccion" encabezado>Tu lista de precios y nutrientes</Texto>
      <ConConsulta consulta={productos} cargando="Cargando tus productos…">
        {(lista) => <ListaProductos productos={lista} />}
      </ConConsulta>
      <NuevoProductoForm />
      <CestaBarata proteina={proteina} alCambiarProteina={setProteina} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    seccion: { gap: tema.space.s25 },
    formulario: { gap: tema.space.s3, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    pareja: { flexDirection: 'row', gap: tema.space.s3 },
    resultado: { gap: tema.space.s2, padding: tema.space.s4, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.cta, paddingHorizontal: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
