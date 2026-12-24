// En PC y navegador no hay avisos programados: las opciones no se enseñan.
export const HAY_AVISOS = false;
export const hayPermiso = async (): Promise<boolean> => false;
export const pedirPermiso = async (): Promise<boolean> => false;
export const programarEntrenos = async (_dias: readonly number[], _hora: string): Promise<void> => undefined;
export const programarDescanso = async (_finEn: number): Promise<void> => undefined;
export const cancelarDescanso = async (): Promise<void> => undefined;
export const cancelarTodo = async (): Promise<void> => undefined;
