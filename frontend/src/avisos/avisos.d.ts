export declare const HAY_AVISOS: boolean;
export declare function hayPermiso(): Promise<boolean>;
export declare function pedirPermiso(): Promise<boolean>;
export declare function programarEntrenos(dias: readonly number[], hora: string): Promise<void>;
export declare function programarDescanso(finEn: number): Promise<void>;
export declare function cancelarDescanso(): Promise<void>;
export declare function cancelarTodo(): Promise<void>;
