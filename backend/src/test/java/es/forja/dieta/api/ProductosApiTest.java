package es.forja.dieta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.cuenta.api.ApiCuentaSoporte;

/** Productos propios, su historial de precios y la cesta calculada con ellos. */
class ProductosApiTest extends ApiCuentaSoporte {

	private static final String RUTA = "/api/v1/dieta/productos";
	private static final String CESTA = "/api/v1/dieta/cesta/optimizar";

	private static Map<String, Object> pollo(int centimos) {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("nombre", "Pechuga");
		cuerpo.put("gramosEnvase", 500);
		cuerpo.put("proteinaPor100g", 23);
		cuerpo.put("carbohidratosPor100g", 0);
		cuerpo.put("kcalPor100g", 110);
		cuerpo.put("maximoEnvases", 14);
		cuerpo.put("precioCentimos", centimos);
		return cuerpo;
	}

	private ResultActions crear(Cliente cliente, Object cuerpo) throws Exception {
		return mvc.perform(post(RUTA).header("Authorization", cliente.cabecera())
				.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(cuerpo)));
	}

	private long idDelProducto(Cliente cliente) throws Exception {
		String cuerpo = crear(cliente, pollo(300)).andExpect(status().isCreated()).andReturn().getResponse()
				.getContentAsString();
		return json.readTree(cuerpo).get("id").asLong();
	}

	private ResultActions cambiar(Cliente cliente, long id, Object cuerpo) throws Exception {
		return mvc.perform(put(RUTA + "/" + id).header("Authorization", cliente.cabecera())
				.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(cuerpo)));
	}

	private ResultActions cesta(Cliente cliente) throws Exception {
		return mvc.perform(post(CESTA).header("Authorization", cliente.cabecera())
				.contentType(MediaType.APPLICATION_JSON).content("{\"limites\":{\"proteinaGramos\":100}}"));
	}

	@Test
	void unPrecioNuevoQuedaEnElHistorialYEsElDeLaCesta() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		long id = idDelProducto(cliente);

		cambiar(cliente, id, pollo(300)).andExpect(status().isOk()).andExpect(jsonPath("$.precios.length()").value(1));
		cambiar(cliente, id, pollo(350)).andExpect(status().isOk()).andExpect(jsonPath("$.precios.length()").value(2))
				.andExpect(jsonPath("$.precios[0].centimos").value(350))
				.andExpect(jsonPath("$.precios[0].fuente").value("usuario"));
		cesta(cliente).andExpect(status().isOk()).andExpect(jsonPath("$.costeCentimos").value(2450))
				.andExpect(jsonPath("$.lineas[0].nombre").value("Pechuga"));
	}

	@Test
	void nadieVeNiTocaLosProductosDeOtro() throws Exception {
		Cliente duenio = cuentaConSesion("Pixel");
		long id = idDelProducto(duenio);
		Cliente otro = cuentaConSesion("Otro");

		consultar(RUTA, otro).andExpect(jsonPath("$.length()").value(0));
		cambiar(otro, id, pollo(1)).andExpect(status().isNotFound());
		mvc.perform(delete(RUTA + "/" + id).header("Authorization", otro.cabecera())).andExpect(status().isNotFound());
		cesta(otro).andExpect(status().isUnprocessableContent());
		consultar(RUTA, duenio).andExpect(jsonPath("$.length()").value(1));
	}

	@Test
	void borrarQuitaElProductoYSusPrecios() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		long id = idDelProducto(cliente);

		mvc.perform(delete(RUTA + "/" + id).header("Authorization", cliente.cabecera()))
				.andExpect(status().isNoContent());

		assertThat(contar("SELECT COUNT(*) FROM precio WHERE producto_id = ?", id)).isZero();
	}

	@Test
	void rechazaNutricionImposible() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> imposible = pollo(300);
		imposible.put("proteinaPor100g", 101);

		crear(cliente, imposible).andExpect(status().isBadRequest());
	}
}
