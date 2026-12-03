-- ADR 0010: cola de trabajos del worker GPU (§5.3), tramos de las proporciones corporales (§4.3) y bloqueo por texto
-- libre (§4). Fechas en UTC. Todo cuelga de `usuario` con ON DELETE CASCADE: borrar la cuenta lo borra.

-- Las banderas de texto libre ponen su propio bloqueo; cada origen levanta solo el suyo.
ALTER TABLE bloqueo_salud MODIFY origen ENUM ('cribado', 'banderas', 'texto') NOT NULL;

-- Tramos de proporción (corto, medio o largo; nunca la medida ni la foto), dato de salud. Una sola columna cifrada
-- (AES-GCM, JSON con las proporciones; la tabla, la columna y el UUID del usuario van como datos asociados, que no
-- cambian). Exigen el consentimiento `fotos_cuerpo`: revocarlo borra la fila.
CREATE TABLE ratio_corporal (
    usuario_id     BIGINT         NOT NULL PRIMARY KEY,
    datos          VARBINARY(512) NOT NULL,
    actualizado_en DATETIME(6)    NOT NULL,
    CONSTRAINT fk_ratio_corporal_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Trabajos del LLM. El worker no tiene credenciales de MySQL: reclama por HTTPS y el backend hace el
-- SELECT … FOR UPDATE SKIP LOCKED. `carga` y `resultado` van cifrados (tabla, columna y `uuid` como datos asociados):
-- pueden llevar el texto libre de las limitaciones. Caducan a las 24 h y los terminados se borran 24 h después.
CREATE TABLE trabajo (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    uuid               BINARY(16)       NOT NULL,
    usuario_id         BIGINT           NOT NULL,
    tipo               ENUM ('transcribir_limitaciones', 'explicar_ejercicio') NOT NULL,
    estado             ENUM ('pendiente', 'en_curso', 'hecho', 'fallido', 'expirado') NOT NULL,
    carga              VARBINARY(16384) NOT NULL,
    resultado          VARBINARY(16384) NULL,
    intentos           INT              NOT NULL DEFAULT 0,
    max_intentos       INT              NOT NULL DEFAULT 3,
    disponible_en      DATETIME(6)      NOT NULL,
    lease_hasta        DATETIME(6)      NULL,
    lease_token        BINARY(16)       NULL,
    worker_id          VARCHAR(64)      NULL,
    modelo_usado       VARCHAR(100)     NULL,
    codigo_fallo       VARCHAR(40)      NULL,
    clave_idempotencia VARCHAR(100)     NULL,
    creado_en          DATETIME(6)      NOT NULL,
    actualizado_en     DATETIME(6)      NOT NULL,
    terminado_en       DATETIME(6)      NULL,
    caduca_en          DATETIME(6)      NOT NULL,
    CONSTRAINT uk_trabajo_uuid UNIQUE (uuid),
    -- Única por usuario (no global): dos usuarios pueden mandar la misma clave.
    CONSTRAINT uk_trabajo_idempotencia UNIQUE (usuario_id, clave_idempotencia),
    CONSTRAINT fk_trabajo_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Reclamar: el pendiente más antiguo de los tipos pedidos.
CREATE INDEX ix_trabajo_reclamar ON trabajo (estado, tipo, disponible_en, id);
-- Leases vencidos.
CREATE INDEX ix_trabajo_lease ON trabajo (estado, lease_hasta);
-- Caducidad de los vivos y purga de los terminados.
CREATE INDEX ix_trabajo_caduca ON trabajo (estado, caduca_en);
CREATE INDEX ix_trabajo_terminado ON trabajo (terminado_en);
-- Tope de trabajos vivos por usuario (y el bloqueo de su rango al contarlos).
CREATE INDEX ix_trabajo_usuario_estado ON trabajo (usuario_id, estado);
