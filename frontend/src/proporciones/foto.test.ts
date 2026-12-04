import { prepararFoto } from './foto';

const mockBorrados: string[] = [];
const mockResize = jest.fn();
const mockSave = jest.fn();

jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///cache/' } },
  File: function (uri: string) {
    return { exists: true, bytes: async () => new Uint8Array([9]), delete: () => mockBorrados.push(uri) };
  },
}));

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => {
      const contexto = { resize: mockResize, renderAsync: async () => ({ saveAsync: mockSave }) };
      mockResize.mockReturnValue(contexto);
      return contexto;
    },
  },
}));

beforeEach(() => {
  mockBorrados.length = 0;
  mockResize.mockReset();
  mockSave.mockReset().mockResolvedValue({ uri: 'file:///cache/reducida.jpg' });
});

const FOTO = { uri: 'file:///cache/original.heic', width: 6000, height: 8000 };

describe('prepararFoto', () => {
  test('manda un JPEG con el lado mayor a 3000 y borra las dos copias', async () => {
    const usar = jest.fn().mockResolvedValue('hecho');

    await expect(prepararFoto(FOTO, usar)).resolves.toBe('hecho');

    expect(mockResize).toHaveBeenCalledWith({ height: 3000 });
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ format: 'jpeg' }));
    expect(usar).toHaveBeenCalledWith(new Uint8Array([9]));
    expect(mockBorrados.sort()).toEqual(['file:///cache/original.heic', 'file:///cache/reducida.jpg']);
  });

  test('una foto pequeña no se amplía', async () => {
    await prepararFoto({ ...FOTO, width: 900, height: 1200 }, async () => 0);

    expect(mockResize).not.toHaveBeenCalled();
  });

  test('si el envío falla, se borran igual', async () => {
    await expect(prepararFoto(FOTO, () => Promise.reject(new Error('sin red')))).rejects.toThrow('sin red');

    expect(mockBorrados).toHaveLength(2);
  });

  test('si no se puede reducir, el original también se borra', async () => {
    mockSave.mockRejectedValue(new Error('formato raro'));

    await expect(prepararFoto(FOTO, async () => 0)).rejects.toThrow('formato raro');

    expect(mockBorrados).toEqual(['file:///cache/original.heic']);
  });

  test('nunca borra un archivo de fuera de la caché (el original de la galería)', async () => {
    await prepararFoto({ ...FOTO, uri: 'file:///galeria/mia.jpg' }, async () => 0);

    expect(mockBorrados).toEqual(['file:///cache/reducida.jpg']);
  });
});
