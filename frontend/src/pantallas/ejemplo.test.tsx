import { fireEvent, screen } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { AVISO_MUCHAS_REPETICIONES, Calculadora } from './Calculadora';
import { Escala } from './Escala';
import { ForjaIA, LLEGA } from './ForjaIA';
import { Progreso } from './Progreso';
import { Proximamente } from './Proximamente';
import { Racha } from './Racha';
import { RangoDetalle } from './RangoDetalle';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

// Cada miniatura de «Por zona» dibuja unos `Defs`: sirven para contar cuántas se redibujan.
const mockDibujosDeZona = jest.fn();
jest.mock('react-native-svg', () => {
  const real = jest.requireActual('react-native-svg');
  const Defs = (props: object) => {
    mockDibujosDeZona();
    return <real.Defs {...props} />;
  };
  return { __esModule: true, ...real, default: real.default, Defs };
});

beforeEach(() => jest.clearAllMocks());

// Una cuenta con banca y aperturas, hombre de 85 kg: banca 102 kg de e1RM → top 47 %, Plata III.
const conMarcas = () =>
  apiFalsa({
    marcas: jest.fn().mockResolvedValue([
      { idExterno: 'Barbell_Bench_Press_-_Medium_Grip', nombre: 'Press de banca con barra', grupos: ['pecho'], pesoKg: 80.5, repeticiones: 8, e1rmKg: 102, levantamiento: 'banca' },
      { idExterno: 'Cable_Crossover', nombre: 'Aperturas en polea', grupos: ['pecho'], pesoKg: 15, repeticiones: 15, e1rmKg: 22, levantamiento: null },
    ]),
    estandares: jest.fn().mockResolvedValue([{ levantamiento: 'banca', metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 93455, kg: Array.from({ length: 99 }, (_, i) => 50 + i) }]),
    perfilDatos: jest.fn().mockResolvedValue({ sexo: 'hombre' }),
    tieneConsentimientoMedidas: jest.fn().mockResolvedValue(true),
    medidas: jest.fn().mockResolvedValue({ pesoKg: 85 }),
  });

describe('Progreso', () => {
  test('una cuenta nueva sale sin rango, sin datos de ejemplo y sin ejercicios en el panel', async () => {
    await renderizar(<Progreso />);

    expect(await screen.findByRole('button', { name: /^Aún sin rango Forja\. Registra sentadilla, banca, peso muerto, dominadas o fondos/ })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Datos de ejemplo')).toBeNull();
    expect(screen.getByRole('header', { name: 'Pecho' })).toBeOnTheScreen();
    expect(screen.getByText(/Aún no has registrado ejercicios de este músculo/)).toBeOnTheScreen();
  });

  test('con marcas reales: rango global y del músculo; lo que no tiene estándar sale sin rango', async () => {
    await renderizar(<Progreso />, conMarcas());

    expect(await screen.findByRole('button', { name: 'Tu rango Forja: Plata III. Ver la escala' })).toBeOnTheScreen();
    expect(screen.queryByText(/top \d+ %/i)).toBeNull();
    expect(screen.getByText('Press de banca con barra')).toBeOnTheScreen();
    expect(screen.getByText('80,5 kg × 8')).toBeOnTheScreen();
    expect(screen.getByText('Aperturas en polea')).toBeOnTheScreen();
    expect(screen.getByText('Sin estándar')).toBeOnTheScreen();
    await fireEvent.press(screen.getAllByTestId('grupo-cuadriceps-frente')[0]!);
    expect(screen.getByRole('header', { name: 'Cuádriceps' })).toBeOnTheScreen();
  });

  test('la sentadilla frontal enseña una franja estimada y de dónde sale', async () => {
    const sentadilla = { levantamiento: 'sentadilla', metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 1000, kg: Array.from({ length: 99 }, (_, i) => 50 + i) };
    await renderizar(<Progreso />, apiFalsa({
      ...conMarcas(),
      marcas: jest.fn().mockResolvedValue([
        { idExterno: 'Front_Barbell_Squat', nombre: 'Sentadilla frontal con barra', grupos: ['cuadriceps'], pesoKg: 70, repeticiones: 6, e1rmKg: 84, levantamiento: null },
      ]),
      estandares: jest.fn().mockResolvedValue([sentadilla]),
    }));

    await fireEvent.press((await screen.findAllByTestId('grupo-cuadriceps-frente'))[0]!);

    expect(screen.getByText('Entre Plata I y Oro I')).toBeOnTheScreen();
    expect(screen.getByText('Estimado desde la sentadilla (Ray 2017, solo hombres)')).toBeOnTheScreen();
    // Hay un ejercicio en la lista: «Sin datos todavía» diría lo contrario.
    expect(screen.getByText('Sin ejercicio con estándar')).toBeOnTheScreen();
  });

  test('con marcas de banca pero sin peso, pide completar el perfil', async () => {
    await renderizar(<Progreso />, apiFalsa({ marcas: conMarcas().marcas }));

    expect(await screen.findByRole('button', { name: /^Aún sin rango Forja\. Completa tu sexo y tu peso/ })).toBeOnTheScreen();
  });

  test('una fila de «Por zona» abre su músculo en el panel', async () => {
    await renderizar(<Progreso />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Core: SIN RANGO' }));

    expect(screen.getByRole('header', { name: 'Abdomen' })).toBeOnTheScreen();
  });

  test('la tarjeta del rango abre la escala', async () => {
    await renderizar(<Progreso />);

    await fireEvent.press(await screen.findByRole('button', { name: /rango Forja/ }));

    expect(mockRouter.push).toHaveBeenCalledWith('/escala');
  });
});

describe('Escala', () => {
  test('25 escalones; sin rango no marca ninguno como tuyo', async () => {
    await renderizar(<Escala />);

    expect(screen.getByLabelText('Forjado, top 1 %')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/tu rango$/)).toBeNull();
    expect(screen.getAllByLabelText(/^Emblema /)).toHaveLength(25);
  });

  test('con marcas reales marca el tuyo', async () => {
    await renderizar(<Escala />, conMarcas());

    expect(await screen.findByLabelText('Plata III, top 50 %, tu rango')).toBeOnTheScreen();
  });
});

describe('Resultado del rango', () => {
  // Banca, hombre de 80 a 90 kg: percentiles 1-99 de 50 a 148 kg.
  const banca80 = { levantamiento: 'banca', metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 93455, kg: Array.from({ length: 99 }, (_, i) => 50 + i) } as const;
  const conPerfil = (cambios = {}) =>
    apiFalsa({
      estandares: jest.fn().mockResolvedValue([banca80]),
      perfilDatos: jest.fn().mockResolvedValue({ sexo: 'hombre' }),
      tieneConsentimientoMedidas: jest.fn().mockResolvedValue(true),
      medidas: jest.fn().mockResolvedValue({ pesoKg: 85 }),
      ...cambios,
    });

  test('con sexo y peso, el rango sale de la tabla de OpenPowerlifting', async () => {
    await renderizar(<RangoDetalle ejercicio="Press de banca con barra" levantamiento="banca" peso={80.5} repeticiones={8} />, conPerfil());

    // e1RM 102 kg: 53 de los 99 cortes por debajo → top 47 % → Plata III.
    expect(await screen.findByRole('header', { name: 'PLATA III' })).toBeOnTheScreen();
    expect(screen.getByText('80,5 kg × 8 reps · e1RM ≈ 102 kg')).toBeOnTheScreen();
    expect(screen.getByText('TOP 47 %')).toBeOnTheScreen();
    expect(screen.getByText(/Frente a 93.455 personas de tu sexo y tu peso .* Datos de OpenPowerlifting/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Datos de ejemplo')).toBeNull();
  });

  test('sin sexo ni peso no se inventa un rango: pide completar el perfil', async () => {
    await renderizar(<RangoDetalle ejercicio="Sentadilla con barra" levantamiento="sentadilla" peso={100} repeticiones={5} />, apiFalsa());

    expect(await screen.findByText(/nos falta tu sexo y tu peso/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar mi perfil' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/perfil-datos');
  });

  test.each(['tieneConsentimientoMedidas', 'medidas'] as const)('si falla %s es un error con reintento, no un perfil incompleto', async (consulta) => {
    const falla = jest.fn().mockRejectedValue(new ErrorApi(500, 'x'));
    await renderizar(
      <RangoDetalle ejercicio="Press de banca con barra" levantamiento="banca" peso={80} repeticiones={5} />,
      conPerfil({ [consulta]: falla }),
    );

    await screen.findByRole('button', { name: 'Reintentar' });
    expect(screen.queryByRole('button', { name: 'Completar mi perfil' })).toBeNull();
    const antes = falla.mock.calls.length;
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(falla.mock.calls.length).toBeGreaterThan(antes);
  });

  test('sin tabla para su peso lo dice en vez de dar un rango', async () => {
    await renderizar(
      <RangoDetalle ejercicio="Press de banca con barra" levantamiento="banca" peso={80} repeticiones={5} />,
      conPerfil({ medidas: jest.fn().mockResolvedValue({ pesoKg: 60 }) }),
    );

    expect(await screen.findByText(/No hay suficientes personas de tu sexo y tu peso/)).toBeOnTheScreen();
  });
});

describe('Calculadora', () => {
  async function elegirBanca() {
    await renderizar(<Calculadora />);
    await fireEvent.press(screen.getByRole('button', { name: /^Press de banca con barra/ }));
  }

  test('con 80,5 kg × 8 el e1RM de Epley es 102 kg', async () => {
    await elegirBanca();

    expect(screen.getByText('e1RM ≈ 102 kg · Epley')).toBeOnTheScreen();
  });

  test('las repeticiones llegan hasta 12 y desde 11 avisa de que afina menos', async () => {
    await elegirBanca();
    const reps = screen.getByRole('adjustable', { name: 'Repeticiones' });
    expect(screen.queryByText(AVISO_MUCHAS_REPETICIONES)).toBeNull();

    for (let i = 0; i < 20; i++) await fireEvent(reps, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });

    expect(reps.props.accessibilityValue).toMatchObject({ text: '12 repeticiones' });
    expect(screen.getByText(AVISO_MUCHAS_REPETICIONES)).toBeOnTheScreen();
  });

  test('mover las reglas recalcula el e1RM', async () => {
    await elegirBanca();

    const peso = screen.getByRole('adjustable', { name: 'Peso en kilos' });
    const reps = screen.getByRole('adjustable', { name: 'Repeticiones' });
    await fireEvent(peso, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    await fireEvent(reps, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });

    // 80 × (1 + 9 / 30) = 104
    expect(screen.getByText('e1RM ≈ 104 kg · Epley')).toBeOnTheScreen();
  });

  test('«Obtener mi rango» pasa la serie al resultado', async () => {
    await elegirBanca();

    await fireEvent.press(screen.getByRole('button', { name: 'Obtener mi rango' }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/rango',
      params: { ejercicio: 'Press de banca con barra', levantamiento: 'banca', peso: '80.5', reps: '8' },
    });
  });

  test('«Atrás» en la serie vuelve a la lista', async () => {
    await elegirBanca();

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    expect(screen.getByRole('header', { name: 'Elige un ejercicio y dinos tu mejor serie' })).toBeOnTheScreen();
  });
});

describe('Racha', () => {
  test('la racha, las estadísticas y el mapa salen de las sesiones reales, sin aviso de ejemplo', async () => {
    await renderizar(<Racha />);

    expect(await screen.findByRole('header', { name: '4' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Datos de ejemplo')).toBeNull();
    expect(screen.getByText('9')).toBeOnTheScreen();
    expect(screen.getByText('88 %')).toBeOnTheScreen();
    expect(screen.getByLabelText('2 de 3 días hechos')).toBeOnTheScreen();
    expect(screen.getByLabelText('Has entrenado 35 días en las últimas 12 semanas')).toBeOnTheScreen();
    expect(screen.getByText('31 ago – 22 nov')).toBeOnTheScreen();
  });

  test('enseña los días hechos frente a los previstos (INV-24)', async () => {
    await renderizar(<Racha />);

    expect(await screen.findByText('33 de 33 días previstos en tus últimas 11 semanas completas, contando con tus 3 días de ahora.')).toBeOnTheScreen();
  });

  test('si no se puede cargar lo dice y deja reintentar', async () => {
    await renderizar(<Racha />, apiFalsa({ resumenProgreso: jest.fn().mockRejectedValue(new ErrorApi(0, 'Sin conexión.')) }));

    expect(await screen.findByText('Sin conexión.')).toBeOnTheScreen();
  });
});

describe('Forja IA', () => {
  test('enviar dice que llega en la v0.2', async () => {
    await renderizar(<ForjaIA />);

    await fireEvent.changeText(screen.getByLabelText('Escribe a Forja'), 'Me molesta el hombro');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));

    expect(screen.getByLabelText(`Información: ${LLEGA}`)).toBeOnTheScreen();
  });
});

describe('Próximamente', () => {
  test('dice qué llega y deja volver', async () => {
    await renderizar(<Proximamente titulo="Sesión en curso" />);

    expect(screen.getByRole('header', { name: 'Sesión en curso' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));

    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe('Progreso: respuesta al tocar', () => {
  // En el móvil, redibujar todas las figuras a cada toque dejaba la pantalla sin responder un buen rato.
  test('elegir un músculo no redibuja las miniaturas de las zonas', async () => {
    await renderizar(<Progreso />, conMarcas());
    await screen.findByRole('button', { name: 'Tu rango Forja: Plata III. Ver la escala' });
    mockDibujosDeZona.mockClear();

    await fireEvent.press(screen.getAllByTestId('grupo-cuadriceps-frente')[0]!);

    expect(screen.getByRole('header', { name: 'Cuádriceps' })).toBeOnTheScreen();
    expect(mockDibujosDeZona).not.toHaveBeenCalled();
  });

  test('salen todos los grupos grandes, y la espalda y los glúteos abren su músculo', async () => {
    await renderizar(<Progreso />);

    for (const zona of ['Pecho', 'Espalda', 'Hombros', 'Brazos', 'Tríceps', 'Piernas', 'Glúteos', 'Isquios y gemelos', 'Core']) {
      expect(await screen.findByRole('button', { name: `${zona}: SIN RANGO` })).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Glúteos: SIN RANGO' }));
    expect(screen.getByRole('header', { name: 'Glúteos' })).toBeOnTheScreen();
  });
});
