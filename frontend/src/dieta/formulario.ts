// Lo que se teclea en la pantalla de dieta, convertido y comprobado. Los límites son los mismos que valida el backend.

export interface Campo {
  etiqueta: string;
  min: number;
  max: number;
  entero?: boolean;
}

export const CAMPOS_OBJETIVOS = {
  edad: { etiqueta: 'Edad', min: 18, max: 100, entero: true },
  alturaCm: { etiqueta: 'Altura (cm)', min: 120, max: 230 },
  pesoKg: { etiqueta: 'Peso (kg)', min: 35, max: 250 },
} as const satisfies Record<string, Campo>;

export const CAMPOS_PRODUCTO = {
  gramosEnvase: { etiqueta: 'Gramos del envase', min: 1, max: 20000, entero: true },
  precio: { etiqueta: 'Precio (€)', min: 0.01, max: 1000 },
  proteinaPor100g: { etiqueta: 'Proteína por 100 g', min: 0, max: 100 },
  carbohidratosPor100g: { etiqueta: 'Carbohidratos por 100 g', min: 0, max: 100 },
  kcalPor100g: { etiqueta: 'Kilocalorías por 100 g', min: 0, max: 900 },
  maximoEnvases: { etiqueta: 'Máximo de envases a la semana', min: 1, max: 50, entero: true },
} as const satisfies Record<string, Campo>;

export const PROTEINA_DIARIA: Campo = { etiqueta: 'Proteína al día (g)', min: 1, max: 600, entero: true };
export const CARBOHIDRATOS_DIARIOS: Campo = { etiqueta: 'Tope de carbohidratos al día (g)', min: 0, max: 2000 };

/** El número del texto (admite coma decimal) o el mensaje de por qué no vale. */
export function leer(texto: string, campo: Campo): number | string {
  const limpio = texto.trim().replace(',', '.');
  const valor = Number(limpio);
  if (limpio === '' || !Number.isFinite(valor)) return 'Escribe un número.';
  if (campo.entero && !Number.isInteger(valor)) return 'Sin decimales.';
  if (valor < campo.min || valor > campo.max) return `Entre ${campo.min} y ${campo.max}.`;
  return valor;
}

/** Lee varios campos a la vez: o todos los números o los errores de los que fallan. */
export function leerCampos<K extends string>(
  campos: Record<K, Campo>,
  textos: Record<K, string>,
): { valores: Record<K, number> } | { errores: Partial<Record<K, string>> } {
  const valores = {} as Record<K, number>;
  const errores: Partial<Record<K, string>> = {};
  for (const clave of Object.keys(campos) as K[]) {
    const resultado = leer(textos[clave], campos[clave]);
    if (typeof resultado === 'string') errores[clave] = resultado;
    else valores[clave] = resultado;
  }
  return Object.keys(errores).length > 0 ? { errores } : { valores };
}

export const euros = (centimos: number) => `${(centimos / 100).toFixed(2).replace('.', ',')} €`;
