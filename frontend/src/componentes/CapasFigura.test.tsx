import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Cuerpo } from './Cuerpo';
import { FiguraSesion } from './FiguraSesion';

/** En web, una imagen posicionada tapa a un SVG sin posicionar: las capas deben ir posicionadas. */
describe('capas de músculos sobre la figura', () => {
  it.each([
    ['cuerpo girable', <Cuerpo key="g" />],
    ['cuerpo fijo', <Cuerpo key="f" girable={false} />],
    ['figura de sesión', <FiguraSesion key="s" ancho={100} musculos={[{ grupo: 'pecho', rol: 'primario' }]} />],
  ])('%s', async (_, elemento) => {
    const vista = await render(<GestureHandlerRootView>{elemento}</GestureHandlerRootView>);
    const capas = vista.root!.queryAll((n) => n.type === 'RNSVGSvgView' && n.props.vbWidth > 100, { includeSelf: true }); // los iconos miden 24

    expect(capas.length).toBeGreaterThan(0);
    for (const capa of capas) expect(StyleSheet.flatten(capa.props.style).position).toBe('absolute');
  });
});
