package es.forja.entreno.catalogo.repositorio;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import es.forja.entreno.catalogo.modelo.EjercicioBiblioteca;

/** Lectura del catálogo entero para la biblioteca: una consulta por tabla, sin una por ejercicio. */
@Repository
public class BibliotecaRepositorio {

	private static final String MUSCULOS = """
			SELECT x.ejercicio_id, m.codigo FROM ejercicio_musculo x JOIN musculo m ON m.id = x.musculo_id
			WHERE x.rol = ? ORDER BY m.codigo""";

	private final JdbcClient jdbc;

	public BibliotecaRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public List<EjercicioBiblioteca> todos() {
		Map<Long, List<String>> material = porEjercicio("""
				SELECT x.ejercicio_id, m.codigo FROM ejercicio_material x JOIN material m ON m.id = x.material_id
				ORDER BY m.codigo""");
		Map<Long, List<String>> primarios = porEjercicio(MUSCULOS, "primario");
		Map<Long, List<String>> secundarios = porEjercicio(MUSCULOS, "secundario");
		Map<Long, List<String>> regiones = porEjercicio("""
				SELECT x.ejercicio_id, r.codigo FROM ejercicio_region x JOIN region r ON r.id = x.region_id
				ORDER BY r.codigo""");
		return jdbc.sql("""
				SELECT e.id, e.id_externo, COALESCE(e.nombre_es, e.nombre_original) AS nombre, e.nombre_original, e.instrucciones_es, p.codigo AS patron,
				    e.mecanica, e.nivel, e.origen_etiquetado, e.apto_fuerza, e.categoria, e.lateralidad, e.familia_sustitucion, e.revisado, e.fuente,
				    e.licencia, e.autor
				FROM ejercicio e JOIN patron_movimiento p ON p.id = e.patron_id
				ORDER BY nombre, e.id_externo""").query((rs, n) -> {
			long id = rs.getLong("id");
			return new EjercicioBiblioteca(rs.getString("id_externo"), rs.getString("nombre"),
					rs.getString("nombre_original"), rs.getString("patron"),
					rs.getString("mecanica"), rs.getString("nivel"), rs.getString("categoria"),
					rs.getString("lateralidad"), material.getOrDefault(id, List.of()),
					primarios.getOrDefault(id, List.of()), secundarios.getOrDefault(id, List.of()),
					regiones.getOrDefault(id, List.of()), rs.getString("familia_sustitucion"),
					rs.getBoolean("revisado"),
					"curado".equals(rs.getString("origen_etiquetado")) && rs.getBoolean("apto_fuerza"), rs.getString("fuente"), rs.getString("licencia"), rs.getString("autor"),
					pasos(rs.getString("instrucciones_es")));
		}).list();
	}

	private static List<String> pasos(String texto) {
		return texto == null ? List.of() : texto.lines().toList();
	}

	private Map<Long, List<String>> porEjercicio(String sql, Object... parametros) {
		Map<Long, List<String>> mapa = new HashMap<>();
		jdbc.sql(sql).params(parametros).query(rs -> {
			mapa.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>()).add(rs.getString(2));
		});
		return mapa;
	}
}
