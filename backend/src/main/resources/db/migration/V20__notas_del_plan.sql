-- Las notas de la generación (avisos y cambios por limitaciones). Citan datos de salud: van cifradas (ADR 0004).
-- Los planes anteriores se quedan sin notas.
ALTER TABLE plan_version ADD COLUMN notas MEDIUMBLOB NULL;
