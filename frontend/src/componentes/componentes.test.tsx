import { fireEvent, render as renderRtl, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { Marco } from '../pruebas/renderizar';

import { Cuerpo, destinoGiro } from './Cuerpo';
import { CuerpoDoble } from './CuerpoDoble';
import { grupoGuia } from '../plan/musculos';
import { vistaDe } from './FiguraSesion';
import { tamTitulo } from './TarjetaSesion';
import { Emblema, etiquetaEmblema, type Grado, TIPOS_RANGO } from './Emblema';
import { TabBar } from './TabBar';

const trazo = (testID: string) => screen.getAllByTestId(testID)[0]?.props;

const render = (ui: ReactElement) => renderRtl(ui, { wrapper: Marco });

describe('Cuerpo', () => {
  test('tocar un grupo llama a alTocar con su nombre', async () => {
    const alTocar = jest.fn();
    await render(<Cuerpo alTocar={alTocar} />);

    await fireEvent.press(screen.getAllByTestId('grupo-pecho-frente')[0]!);

    expect(alTocar).toHaveBeenCalledTimes(1);
    expect(alTocar).toHaveBeenCalledWith('pecho');
  });

  test('solo responde la cara que se ve: con el frente, la espalda no recibe toques, y al girar, al revés', async () => {
    const alTocar = jest.fn();
    await render(<Cuerpo alTocar={alTocar} etiqueta="Mapa" />);

    await fireEvent.press(screen.getAllByTestId('grupo-isquios-espalda')[0]!);
    expect(alTocar).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver la espalda' }));
    await fireEvent.press(screen.getAllByTestId('grupo-pecho-frente')[0]!);
    expect(alTocar).not.toHaveBeenCalled();
    await fireEvent.press(screen.getAllByTestId('grupo-isquios-espalda')[0]!);
    expect(alTocar).toHaveBeenCalledTimes(1);
    expect(alTocar).toHaveBeenCalledWith('isquios');
  });

  test('el grupo seleccionado cambia su trazo', async () => {
    await render(<Cuerpo seleccion="pecho" />);

    expect(trazo('grupo-pecho-frente')).toMatchObject({ strokeWidth: 3.5 });
    expect(trazo('grupo-hombros-frente')).toMatchObject({ strokeWidth: 1.8 });
    expect(trazo('grupo-pecho-frente')?.stroke).not.toEqual(trazo('grupo-hombros-frente')?.stroke);
  });

  test('cada grupo de la cara visible es una acción del lector de pantalla', async () => {
    const alTocar = jest.fn();
    await render(<Cuerpo alTocar={alTocar} etiqueta="Mapa" />);
    const mapa = screen.getByLabelText('Mapa · frente');

    expect(mapa.props.accessibilityActions).toContainEqual({ name: 'cuadriceps', label: 'Cuádriceps' });
    await fireEvent(mapa, 'accessibilityAction', { nativeEvent: { actionName: 'cuadriceps' } });

    expect(alTocar).toHaveBeenCalledWith('cuadriceps');
  });

  test('el botón de giro pasa a la espalda y vuelve', async () => {
    await render(<Cuerpo alTocar={jest.fn()} etiqueta="Mapa" />);

    await fireEvent.press(screen.getByRole('button', { name: 'Ver la espalda' }));
    expect(screen.getByLabelText('Mapa · espalda').props.accessibilityActions).toContainEqual({ name: 'dorsal', label: 'Dorsal' });
    await fireEvent.press(screen.getByRole('button', { name: 'Ver de frente' }));

    expect(screen.getByLabelText('Mapa · frente')).toBeOnTheScreen();
  });

  test('sin girar no hay botón de giro', async () => {
    await render(<Cuerpo girable={false} etiqueta="Miniatura" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByLabelText('Miniatura')).toBeOnTheScreen();
  });

  test('sin girar se puede dibujar la espalda', async () => {
    await render(<Cuerpo girable={false} cara="espalda" />);

    expect(screen.getAllByTestId('grupo-dorsal-espalda').length).toBeGreaterThan(0);
    expect(screen.queryAllByTestId('grupo-pecho-frente')).toHaveLength(0);
  });
});

describe('destinoGiro', () => {
  test('un arrastre corto basta para dar media vuelta, hacia donde va el dedo', () => {
    expect(destinoGiro(0, 30)).toBe(180);
    expect(destinoGiro(0, -30)).toBe(-180);
    expect(destinoGiro(180, 30)).toBe(360);
  });

  test('un roce no gira: vuelve a la cara de partida', () => {
    expect(destinoGiro(180, 12)).toBe(180);
    expect(destinoGiro(0, -12)).toBe(0);
  });

  test('un arrastre largo puede dar más de media vuelta', () => {
    expect(destinoGiro(0, 200)).toBe(360);
  });
});

describe('CuerpoDoble', () => {
  test('dibuja el frente y la espalda a la vez, cada uno con sus músculos', async () => {
    await render(<CuerpoDoble ancho={50} musculos={[{ grupo: 'cuadriceps', rol: 'primario' }, { grupo: 'gluteos', rol: 'primario' }]} />);

    expect(screen.getAllByTestId('grupo-cuadriceps-frente', { includeHiddenElements: true }).length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('grupo-gluteos-espalda', { includeHiddenElements: true }).length).toBeGreaterThan(0);
  });
});

describe('Emblema', () => {
  test.each(TIPOS_RANGO.flatMap((tipo) => ([1, 2, 3] as Grado[]).map((grado) => [tipo, grado] as const)))(
    'renderiza %s %i',
    async (tipo, grado) => {
      await render(<Emblema tipo={tipo} grado={grado} tam={48} />);

      expect(screen.getByRole('image', { name: etiquetaEmblema(tipo, grado) })).toBeOnTheScreen();
    },
  );

  test('las etiquetas dicen nivel y grado', () => {
    expect(etiquetaEmblema('oro', 3)).toBe('Emblema Oro III');
    expect(etiquetaEmblema('forjado', 1)).toBe('Emblema Forjado');
  });
});

describe('TabBar', () => {
  test('tiene las pestañas y marca la activa', async () => {
    const alElegir = jest.fn();
    await render(<TabBar activo="progreso" alElegir={alElegir} />);

    const pestanas = screen.getAllByRole('tab');
    expect(pestanas.map((p) => p.props.accessibilityLabel)).toEqual(['Hoy', 'Entreno', 'Forja', 'Progreso', 'Perfil']);
    expect(screen.getByRole('tab', { name: 'Progreso' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Perfil' }));

    expect(alElegir).toHaveBeenCalledWith('perfil');
  });
});

describe('FiguraSesion', () => {
  test('la vista la decide el músculo que manda o, sin él, el primer principal', () => {
    expect(vistaDe([{ grupo: 'pecho', rol: 'primario' }])).toBe('torso-frente');
    expect(vistaDe([{ grupo: 'pecho', rol: 'secundario' }, { grupo: 'dorsal', rol: 'primario' }])).toBe('torso-espalda');
    expect(vistaDe([{ grupo: 'pecho', rol: 'primario' }], 'cuadriceps')).toBe('pierna-frente');
    expect(vistaDe([{ grupo: 'isquios', rol: 'primario' }])).toBe('pierna-espalda');
    expect(vistaDe([{ grupo: 'gemelos', rol: 'primario' }])).toBe('pantorrillas');
    expect(vistaDe([])).toBe('torso-frente');
  });
});

test('el nombre del día se encoge hasta que su palabra más larga cabe, sin pasarse ni quedarse minúsculo', () => {
  expect(tamTitulo('TORSO', 169, 52)).toBe(49);
  expect(tamTitulo('FULL BODY', 169, 52)).toBe(52);
  expect(tamTitulo('EMPUJE', 120, 52)).toBe(29);
  expect(tamTitulo('ANTERIOR', 80, 52)).toBe(24);
});

test('un día de cuerpo entero enseña el músculo del torso con más series; los demás, el que más lleve', () => {
  const e = (grupo: 'pecho' | 'dorsal' | 'cuadriceps', series: number) => ({ series, musculos: [{ grupo, rol: 'primario' as const }] });
  const dia = (nombre: string) => ({ nombre, ejercicios: [e('cuadriceps', 6), e('dorsal', 4), e('pecho', 3)] }) as unknown as Parameters<typeof grupoGuia>[0];
  expect(grupoGuia(dia('FULL BODY'))).toBe('dorsal');
  expect(grupoGuia(dia('PIERNA'))).toBe('cuadriceps');
});
