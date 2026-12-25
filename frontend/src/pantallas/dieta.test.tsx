import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { leer, PROTEINA_DIARIA } from '../dieta/formulario';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Dieta } from './Dieta';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));

const escribir = (nombre: string, valor: string) => fireEvent.changeText(screen.getByLabelText(nombre), valor);
const pulsar = (nombre: string) => fireEvent.press(screen.getByRole('button', { name: nombre }));

const PRODUCTO = {
  id: 1,
  nombre: 'Pechuga',
  gramosEnvase: 500,
  proteinaPor100g: 23,
  carbohidratosPor100g: 0,
  kcalPor100g: 110,
  maximoEnvases: 14,
  precios: [{ centimos: 300, fuente: 'usuario', fecha: '2026-12-22T10:00:00Z' }],
};

describe('Dieta: objetivos', () => {
  test('calcula, explica de dónde sale y rellena la proteína de la cesta', async () => {
    const api = apiFalsa();
    await renderizar(<Dieta />, api);

    await fireEvent.press(within(screen.getByLabelText('Sexo')).getByRole('radio', { name: 'Hombre' }));
    await escribir('Edad', '30');
    await escribir('Altura (cm)', '180');
    await escribir('Peso (kg)', '80,5');
    await pulsar('Calcular objetivos');

    expect(await screen.findByText('Entre 2607 y 3285 kcal y 128 g de proteína al día')).toBeOnTheScreen();
    expect(screen.getByText(/NASEM, 2023/)).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Ligera' })).toBeNull();
    expect(api.objetivosDieta).toHaveBeenCalledWith({ sexo: 'hombre', actividad: 'moderada', edad: 30, alturaCm: 180, pesoKg: 80.5 });
    expect(screen.getByLabelText('Proteína al día (g)').props.value).toBe('128');
  });

  test('con un dato fuera de rango no llama al servidor', async () => {
    const api = apiFalsa();
    await renderizar(<Dieta />, api);

    await escribir('Edad', '17');
    await pulsar('Calcular objetivos');

    expect(await screen.findByText('Error: Entre 18 y 100.')).toBeOnTheScreen();
    expect(api.objetivosDieta).not.toHaveBeenCalled();
  });
});

describe('Dieta: productos y cesta', () => {
  test('guarda un producto con el precio en céntimos', async () => {
    const api = apiFalsa({ crearProducto: jest.fn().mockResolvedValue(PRODUCTO) });
    await renderizar(<Dieta />, api);
    await screen.findByText('Todavía no tienes productos.');
    await pulsar('Nuevo producto');

    await escribir('Nombre del producto', ' Pechuga ');
    await escribir('Gramos del envase', '500');
    await escribir('Precio (€)', '3,19');
    await escribir('Proteína por 100 g', '23');
    await escribir('Carbohidratos por 100 g', '0');
    await escribir('Kilocalorías por 100 g', '110');
    await pulsar('Añadir producto');

    await waitFor(() =>
      expect(api.crearProducto).toHaveBeenCalledWith({
        nombre: 'Pechuga',
        precioCentimos: 319,
        gramosEnvase: 500,
        proteinaPor100g: 23,
        carbohidratosPor100g: 0,
        kcalPor100g: 110,
        maximoEnvases: 14,
      }),
    );
  });

  test('enseña la cesta con su coste y permite borrar un producto', async () => {
    const api = apiFalsa({
      productos: jest.fn().mockResolvedValue([PRODUCTO]),
      cestaMasBarata: jest.fn().mockResolvedValue({
        posible: true,
        lineas: [{ id: '1', nombre: 'Pechuga', envases: 7, costeCentimos: 2100 }],
        costeCentimos: 2100,
        proteinaPorDia: 115,
        carbohidratosPorDia: 0,
        kcalPorDia: 550,
      }),
    });
    await renderizar(<Dieta />, api);
    await screen.findByText('Pechuga');

    await escribir('Proteína al día (g)', '100');
    await pulsar('Calcular cesta');

    expect(await screen.findByText('21,00 € a la semana')).toBeOnTheScreen();
    expect(screen.getByText(/no tiene en cuenta alergias ni intolerancias/)).toBeOnTheScreen();
    expect(screen.getByText('7 × Pechuga · 21,00 €')).toBeOnTheScreen();
    expect(api.cestaMasBarata).toHaveBeenCalledWith({ proteinaGramos: 100 });

    await pulsar('Borrar Pechuga');
    await waitFor(() => expect(api.borrarProducto).toHaveBeenCalledWith(1));
  });

  test('si no hay cesta posible dice por qué', async () => {
    const api = apiFalsa({
      cestaMasBarata: jest.fn().mockResolvedValue({
        posible: false, lineas: [], costeCentimos: 0, proteinaPorDia: 0, carbohidratosPorDia: 0, kcalPorDia: 0,
        motivo: 'Llegas como mucho a 50 g de proteína al día.',
      }),
    });
    await renderizar(<Dieta />, api);

    await escribir('Proteína al día (g)', '100');
    await escribir('Tope de carbohidratos al día (g)', '80');
    await pulsar('Calcular cesta');

    expect(await screen.findByText(/como mucho a 50 g/)).toBeOnTheScreen();
    expect(api.cestaMasBarata).toHaveBeenCalledWith({ proteinaGramos: 100, carbohidratosMaximos: 80 });
  });
});

describe('lectura de números', () => {
  test.each([
    ['', 'Escribe un número.'],
    ['abc', 'Escribe un número.'],
    ['1,5', 'Sin decimales.'],
    ['601', 'Entre 1 y 600.'],
  ])('«%s» no vale', (texto, mensaje) => {
    expect(leer(texto, PROTEINA_DIARIA)).toBe(mensaje);
  });
});
