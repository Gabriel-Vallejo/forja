package es.forja.dieta.repositorio;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import es.forja.comun.repositorio.Conversiones;
import es.forja.dieta.modelo.NuevoProducto;
import es.forja.dieta.modelo.ProductoGuardado;
import es.forja.dieta.modelo.ProductoGuardado.Precio;

/** Acceso a {@code producto} y {@code precio}. Toda consulta filtra por el dueño. */
@Repository
public class ProductoRepositorio {

	private static final String LISTAR = """
			SELECT p.id, p.nombre, p.codigo_barras, p.gramos_envase, p.proteina_100g, p.carbohidratos_100g,
			       p.kcal_100g, p.maximo_envases, pr.centimos, pr.cadena, pr.fuente, pr.fecha
			FROM producto p JOIN precio pr ON pr.producto_id = p.id
			WHERE p.usuario_id = :u
			ORDER BY p.id, pr.fecha DESC, pr.id DESC""";

	private final JdbcClient jdbc;

	public ProductoRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public List<ProductoGuardado> listar(long usuarioId) {
		Map<Long, ProductoGuardado> productos = new LinkedHashMap<>();
		jdbc.sql(LISTAR).param("u", usuarioId).query(rs -> {
			long id = rs.getLong("id");
			ProductoGuardado producto = productos.get(id);
			if (producto == null) {
				producto = new ProductoGuardado(id, rs.getString("nombre"), rs.getString("codigo_barras"),
						rs.getInt("gramos_envase"), rs.getDouble("proteina_100g"),
						rs.getDouble("carbohidratos_100g"), rs.getDouble("kcal_100g"), rs.getInt("maximo_envases"),
						new ArrayList<>());
				productos.put(id, producto);
			}
			producto.precios().add(new Precio(rs.getInt("centimos"), rs.getString("cadena"), rs.getString("fuente"),
					Conversiones.instante(rs, "fecha")));
		});
		return List.copyOf(productos.values());
	}

	public int contar(long usuarioId) {
		return jdbc.sql("SELECT COUNT(*) FROM producto WHERE usuario_id = :u").param("u", usuarioId)
				.query(Integer.class).single();
	}

	public long insertar(long usuarioId, NuevoProducto p, Instant ahora) {
		KeyHolder clave = new GeneratedKeyHolder();
		jdbc.sql("""
				INSERT INTO producto (usuario_id, nombre, codigo_barras, gramos_envase, proteina_100g,
				    carbohidratos_100g, kcal_100g, maximo_envases, creado_en, actualizado_en)
				VALUES (:u, :nombre, :codigo, :gramos, :proteina, :carbos, :kcal, :maximo, :ahora, :ahora)""")
				.param("u", usuarioId).param("nombre", p.nombre()).param("codigo", p.codigoBarras())
				.param("gramos", p.gramosEnvase()).param("proteina", p.proteinaPor100g())
				.param("carbos", p.carbohidratosPor100g()).param("kcal", p.kcalPor100g())
				.param("maximo", p.maximoEnvases()).param("ahora", Conversiones.aSql(ahora)).update(clave);
		return clave.getKey().longValue();
	}

	/** {@code false} si el producto no existe o es de otro. */
	public boolean actualizar(long usuarioId, long id, NuevoProducto p, Instant ahora) {
		return jdbc.sql("""
				UPDATE producto SET nombre = :nombre, codigo_barras = :codigo, gramos_envase = :gramos,
				    proteina_100g = :proteina, carbohidratos_100g = :carbos, kcal_100g = :kcal,
				    maximo_envases = :maximo, actualizado_en = :ahora
				WHERE id = :id AND usuario_id = :u""").param("u", usuarioId).param("id", id)
				.param("nombre", p.nombre()).param("codigo", p.codigoBarras()).param("gramos", p.gramosEnvase())
				.param("proteina", p.proteinaPor100g()).param("carbos", p.carbohidratosPor100g())
				.param("kcal", p.kcalPor100g()).param("maximo", p.maximoEnvases())
				.param("ahora", Conversiones.aSql(ahora)).update() == 1;
	}

	public void insertarPrecio(long productoId, int centimos, String cadena, Instant ahora) {
		jdbc.sql("""
				INSERT INTO precio (producto_id, centimos, cadena, fuente, fecha)
				VALUES (:p, :centimos, :cadena, 'usuario', :fecha)""").param("p", productoId)
				.param("centimos", centimos).param("cadena", cadena).param("fecha", Conversiones.aSql(ahora))
				.update();
	}

	public Optional<ProductoGuardado> buscar(long usuarioId, long id) {
		return listar(usuarioId).stream().filter(p -> p.id() == id).findFirst();
	}

	public boolean borrar(long usuarioId, long id) {
		return jdbc.sql("DELETE FROM producto WHERE id = :id AND usuario_id = :u").param("u", usuarioId)
				.param("id", id).update() == 1;
	}
}
