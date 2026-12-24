-- Un plan puede estar armado a mano por la persona, además de venir del solver. Aditiva: añade un valor al final del
-- ENUM, que MySQL aplica sin reescribir la tabla.
ALTER TABLE plan_version MODIFY COLUMN estado ENUM ('optimo', 'factible', 'manual') NOT NULL;
