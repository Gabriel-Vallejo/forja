package es.forja.entreno.catalogo.repositorio;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import es.forja.entreno.catalogo.modelo.Ejercicio;

public interface EjercicioRepositorio extends JpaRepository<Ejercicio, Long> {

	/** Variantes de una familia de sustitución con el origen de etiquetado dado, por nombre en español. */
	List<Ejercicio> findByFamiliaSustitucionAndOrigenEtiquetadoOrderByNombreEsAsc(
			String familiaSustitucion, String origenEtiquetado);

	/** Una fila por ejercicio y músculo primario, de todo el catálogo. */
	@Query(value = """
			SELECT e.id_externo AS idExterno, m.codigo AS musculo
			FROM ejercicio e
			JOIN ejercicio_musculo em ON em.ejercicio_id = e.id
			JOIN musculo m ON m.id = em.musculo_id
			WHERE em.rol = 'primario'""", nativeQuery = true)
	List<MusculoPrimario> musculosPrimarios();

	/** Los músculos primarios de cada ejercicio, por {@code idExterno}; los que no tienen ninguno no salen. */
	default Map<String, Set<String>> primariosPorIdExterno() {
		return musculosPrimarios().stream().collect(Collectors.groupingBy(MusculoPrimario::getIdExterno,
				Collectors.mapping(MusculoPrimario::getMusculo, Collectors.toSet())));
	}

	interface MusculoPrimario {

		String getIdExterno();

		String getMusculo();
	}

}
