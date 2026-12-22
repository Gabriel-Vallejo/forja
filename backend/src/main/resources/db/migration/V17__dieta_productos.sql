-- Productos de la cesta (PRD v0.3, RF-35 y RF-36). Cada usuario tiene los suyos: no se comparten ni se moderan.
-- No son dato de salud. Todo cuelga de `usuario` con ON DELETE CASCADE: borrar la cuenta lo borra. Fechas en UTC.

CREATE TABLE producto (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id              BIGINT       NOT NULL,
    nombre                  VARCHAR(120) NOT NULL,
    codigo_barras           VARCHAR(14)  NULL,
    gramos_envase           INT          NOT NULL,
    proteina_100g           DECIMAL(4,1) NOT NULL,
    carbohidratos_100g      DECIMAL(4,1) NOT NULL,
    kcal_100g               DECIMAL(4,1) NOT NULL,
    maximo_envases          TINYINT      NOT NULL,
    creado_en               DATETIME(6)  NOT NULL,
    actualizado_en          DATETIME(6)  NOT NULL,
    CONSTRAINT ck_producto_envase CHECK (gramos_envase BETWEEN 1 AND 20000 AND maximo_envases BETWEEN 1 AND 50),
    CONSTRAINT ck_producto_nutricion CHECK (proteina_100g BETWEEN 0 AND 100 AND carbohidratos_100g BETWEEN 0 AND 100
        AND kcal_100g BETWEEN 0 AND 900),
    CONSTRAINT fk_producto_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX ix_producto_usuario ON producto (usuario_id);

-- Historial: cada precio con su fuente y su fecha. El vigente es el último.
CREATE TABLE precio (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    producto_id BIGINT            NOT NULL,
    centimos    INT               NOT NULL,
    cadena      VARCHAR(60)       NULL,
    fuente      ENUM ('usuario')  NOT NULL,
    fecha       DATETIME(6)       NOT NULL,
    CONSTRAINT ck_precio_centimos CHECK (centimos BETWEEN 1 AND 100000),
    CONSTRAINT fk_precio_producto FOREIGN KEY (producto_id) REFERENCES producto (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX ix_precio_producto ON precio (producto_id, fecha);
