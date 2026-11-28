-- «hombros» se parte en tres: con un solo código el plan podía salir sin elevaciones laterales ni pájaros.
-- La fila antigua pasa a ser el lateral: conserva su id y quien enfocaba «hombros» sigue enfocando.
-- El reparto de cada ejercicio lo rehace después la semilla repetible del catálogo.
UPDATE musculo SET codigo = 'deltoides_lateral', nombre = 'Deltoides lateral' WHERE codigo = 'hombros';

INSERT INTO musculo (codigo, nombre) VALUES
    ('deltoides_anterior', 'Deltoides anterior'),
    ('deltoides_posterior', 'Deltoides posterior');
