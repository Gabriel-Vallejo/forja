// Lo poco de Node que usan los tests (sin meter los tipos de Node en toda la app).
declare module 'node:sqlite' {
  type Valor = string | number | null;
  interface Sentencia {
    run(...params: Valor[]): unknown;
    all(...params: Valor[]): unknown[];
    get(...params: Valor[]): unknown;
  }
  export class DatabaseSync {
    constructor(ruta: string);
    exec(sql: string): void;
    prepare(sql: string): Sentencia;
  }
}

declare module 'node:fs' {
  export function existsSync(ruta: string): boolean;
  export function mkdtempSync(prefijo: string): string;
  export function readFileSync(ruta: string): { toString(codificacion: 'latin1'): string };
  export function rmSync(ruta: string, opciones: { recursive: boolean; force: boolean }): void;
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare module 'node:path' {
  export function join(...partes: string[]): string;
}
