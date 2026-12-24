// Nombres de los códigos del catálogo (migraciones V1 y V14 del backend).
export const NOMBRE_MUSCULO: Readonly<Record<string, string>> = {
  pecho: 'Pecho',
  dorsales: 'Dorsales',
  espalda_media: 'Espalda media',
  trapecio: 'Trapecio',
  lumbares: 'Lumbares',
  hombros: 'Hombros',
  deltoides_anterior: 'Deltoides anterior',
  deltoides_lateral: 'Deltoides lateral',
  deltoides_posterior: 'Deltoides posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
  abdominales: 'Abdominales',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  gluteos: 'Glúteos',
  aductores: 'Aductores',
  abductores: 'Abductores',
  gemelos: 'Gemelos',
  cuello: 'Cuello',
};

export const NOMBRE_MATERIAL: Readonly<Record<string, string>> = {
  barra: 'Barra',
  mancuerna: 'Mancuerna',
  maquina: 'Máquina',
  polea: 'Polea',
  peso_corporal: 'Peso corporal',
  kettlebell: 'Kettlebell',
  banda: 'Banda elástica',
  barra_ez: 'Barra EZ',
  balon_medicinal: 'Balón medicinal',
  fitball: 'Fitball',
  rodillo: 'Rodillo',
  otro: 'Otro',
};

/** Para buscar sin tildes ni mayúsculas. */
export const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Si `buscado` (ya sin tildes) sale en el nombre en español o en el original del catálogo. */
export const coincideNombre = (e: { nombre: string; nombreOriginal?: string | null }, buscado: string) =>
  [e.nombre, e.nombreOriginal ?? ''].some((n) => sinTildes(n).includes(buscado));

export const nombreMusculo = (codigo: string) => NOMBRE_MUSCULO[codigo] ?? codigo;
export const nombreMaterial = (codigo: string) => NOMBRE_MATERIAL[codigo] ?? codigo;
