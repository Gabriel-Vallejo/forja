import { screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { FotoEjercicio } from '../componentes/FotoEjercicio';
import { FigurasDeMusculos } from '../componentes/FigurasDeMusculos';
import { conCabezas } from '../plan/cabezas';
import { musculosDelDia } from '../plan/musculos';
import { musculosDeVolumen } from '../plan/volumenCuerpo';
import { apiFalsa, objetivo, planDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Ejercicio } from './Ejercicio';
import { Hoy } from './Hoy';
import { MiPlan } from './MiPlan';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: (efecto: () => void) => jest.requireActual('react').useEffect(efecto, [efecto]) }));

// Con la letra doble (la de Jest), Hoy quita la figura.
const ventana = Dimensions.get('window');
beforeEach(() => Dimensions.set({ window: { ...ventana, width: 390, fontScale: 1 } }));
afterAll(() => Dimensions.set({ window: ventana }));

const OCULTOS = { includeHiddenElements: true };
const HOMBRO = [{ grupo: 'hombros', rol: 'primario' }] as const;
const delCatalogo = (idExterno: string, ...musculosPrimarios: string[]) => ({
  idExterno, nombre: idExterno, instrucciones: [], patron: 'traccion_horizontal', nivel: 'intermedio', material: ['polea'],
  musculosPrimarios, musculosSecundarios: [], planificable: true, fuente: 'free-exercise-db', licencia: 'Unlicense', autor: null,
});
const planCon = (idExterno: string): PlanActual => ({
  ...planDePrueba(),
  dias: [{ dia: 1, nombre: 'TORSO', ejercicios: [objetivo({ idExterno, nombre: 'Face pull', musculos: [...HOMBRO] })] }],
});
const api = (catalogo: unknown[]) =>
  apiFalsa({
    planActual: jest.fn().mockResolvedValue(planCon('Face_Pull')),
    biblioteca: jest.fn().mockResolvedValue(catalogo),
  });

/** Las figuras con algo encendido en los hombros: en qué vista sale. */
const hombrosEncendidos = () =>
  screen
    .queryAllByTestId(/^figura-(torso|pierna|pantorrillas)/, OCULTOS)
    .filter((f) => within(f).queryByTestId('capa-hombros', OCULTOS))
    .map((f) => f.props.testID);

describe('el deltoides posterior se enciende en la espalda', () => {
  it('en la figura de un ejercicio de catálogo', async () => {
    await renderizar(<FotoEjercicio id="Face_Pull" musculos={musculosDeVolumen([{ musculo: 'deltoides_posterior', ponderadas: 1 }])} />);

    expect(hombrosEncendidos()).toEqual(['figura-torso-espalda']);
  });

  it('un press sigue encendiendo el hombro de frente, y los dos a la vez salen en las dos vistas', async () => {
    const [frente] = musculosDeVolumen([{ musculo: 'deltoides_anterior', ponderadas: 1 }]);
    const [detras] = musculosDeVolumen([{ musculo: 'deltoides_posterior', ponderadas: 1 }]);
    await renderizar(<FigurasDeMusculos musculos={[frente!, detras!]} ancho={100} />);

    expect(hombrosEncendidos()).toEqual(['figura-torso-frente', 'figura-torso-espalda']);
  });

  it.each([
    ['la ficha', <Ejercicio key="f" dia={1} idExterno="Face_Pull" />],
    ['Mi plan', <MiPlan key="m" />],
    ['Hoy', <Hoy key="h" />],
  ])('%s usa el catálogo para saber qué parte del hombro es', async (_, pantalla) => {
    await renderizar(pantalla, api([delCatalogo('Face_Pull', 'deltoides_posterior')]));

    await screen.findAllByTestId('capa-hombros', OCULTOS);
    expect(hombrosEncendidos()).toEqual(['figura-torso-espalda']);
  });

  it.each([
    ['la ficha', <Ejercicio key="f" dia={1} idExterno="Face_Pull" />],
    ['Mi plan', <MiPlan key="m" />],
    ['Hoy', <Hoy key="h" />],
  ])('sin catálogo, %s no enciende ningún hombro antes que el equivocado', async (_, pantalla) => {
    const sinRed = api([]);
    sinRed.biblioteca.mockRejectedValue(new Error('sin red'));
    await renderizar(pantalla, sinRed);

    await screen.findAllByTestId(/^figura-/, OCULTOS);
    expect(hombrosEncendidos()).toEqual([]);
  });

  it('en el día, si algún ejercicio trabaja el hombro por delante manda la vista de frente', () => {
    const e = [objetivo({ musculos: conCabezas(delCatalogo('a', 'deltoides_posterior'), [...HOMBRO]) }), objetivo({ musculos: [...HOMBRO] })];

    expect(musculosDelDia({ dia: 1, nombre: 'TORSO', ejercicios: e })).toEqual([{ grupo: 'hombros', rol: 'primario' }]);
  });
});
