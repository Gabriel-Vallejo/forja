-- Ajustes de la app (unidades, tema, descanso, días preferidos y avisos). Son preferencias, no dato de salud: van en
-- claro. Las cargas se guardan siempre en kg: la unidad solo cambia cómo se muestran. Sin fila, valen los valores por
-- defecto. Todo cuelga de `usuario` con ON DELETE CASCADE. Fechas en UTC.

CREATE TABLE ajustes_app (
    usuario_id           BIGINT                              NOT NULL PRIMARY KEY,
    unidad               ENUM ('kg', 'lb')                   NOT NULL,
    tema                 ENUM ('sistema', 'oscuro', 'claro') NOT NULL,
    descanso_segundos    SMALLINT                            NULL,     -- nulo: el descanso que marque el plan
    aviso_entreno        BOOLEAN                             NOT NULL,
    hora_aviso_entreno   CHAR(5)                             NULL,     -- HH:mm en la hora del móvil
    aviso_descanso       BOOLEAN                             NOT NULL,
    aviso_sincronizacion BOOLEAN                             NOT NULL,
    actualizado_en       DATETIME(6)                         NOT NULL,
    CONSTRAINT ck_ajustes_app_descanso CHECK (descanso_segundos IS NULL OR descanso_segundos BETWEEN 15 AND 600),
    CONSTRAINT fk_ajustes_app_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE ajustes_app_dia (
    usuario_id BIGINT  NOT NULL,
    dia        TINYINT NOT NULL,                                      -- 1 lunes ... 7 domingo
    PRIMARY KEY (usuario_id, dia),
    CONSTRAINT ck_ajustes_app_dia CHECK (dia BETWEEN 1 AND 7),
    CONSTRAINT fk_ajustes_app_dia_ajustes FOREIGN KEY (usuario_id)
        REFERENCES ajustes_app (usuario_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
