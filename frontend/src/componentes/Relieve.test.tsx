import { render } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Cuerpo } from './Cuerpo';
import { FiguraSesion } from './FiguraSesion';

type Nodo = { type: unknown; props: Record<string, unknown>; children: (Nodo | string)[] };
const imagenes = (n: Nodo): Nodo[] => [
  ...(String(n.type) === 'RNSVGImage' ? [n] : []),
  ...n.children.flatMap((h) => (typeof h === 'string' ? [] : imagenes(h))),
];

/** El color no puede aplanar la figura: el relieve del músculo se pinta encima, recortado a las zonas con color. */
describe('relieve sobre los músculos resaltados', () => {
  const relieves = async (elemento: React.ReactElement) => {
    const vista = await render(<GestureHandlerRootView>{elemento}</GestureHandlerRootView>);
    return vista.queryAllByTestId(/^relieve-/, { includeHiddenElements: true });
  };

  it.each([
    ['cuerpo fijo', <Cuerpo key="f" girable={false} colores={{ pecho: '#e5383b' }} />, ['relieve-frente']],
    ['figura de sesión', <FiguraSesion key="s" ancho={100} musculos={[{ grupo: 'pecho', rol: 'primario' }]} />, ['relieve-frente']],
    ['cuerpo girable', <Cuerpo key="g" colores={{ pecho: '#e5383b', dorsal: '#2fa596' }} />, ['relieve-frente', 'relieve-espalda']],
  ])('%s', async (_, elemento, esperados) => {
    expect((await relieves(elemento)).map((n) => n.props.testID)).toEqual(esperados);
  });

  it('sin músculos pintados no hay capa de relieve', async () => {
    expect(await relieves(<Cuerpo girable={false} />)).toHaveLength(0);
  });

  // En Android, el grupo de un SVG no mira su propio `pointerEvents` al repartir un toque (GroupView.hitTest de
  // react-native-svg): solo lo respeta cada dibujo. Sin él, la imagen se queda el toque de los músculos pintados.
  it('la imagen del relieve deja pasar los toques por sí misma', async () => {
    const [frente] = await relieves(<Cuerpo girable={false} colores={{ pecho: '#e5383b' }} />);
    const [imagen, ...otras] = imagenes(frente as unknown as Nodo);
    expect(otras).toHaveLength(0);
    expect(imagen?.props.pointerEvents).toBe('none');
  });
});
