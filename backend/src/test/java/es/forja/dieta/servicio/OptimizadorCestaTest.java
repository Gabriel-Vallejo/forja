package es.forja.dieta.servicio;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import es.forja.dieta.modelo.Cesta;
import es.forja.dieta.modelo.LimitesCesta;
import es.forja.dieta.modelo.ProductoCesta;

class OptimizadorCestaTest {

	private final OptimizadorCesta optimizador = new OptimizadorCesta();

	/** Envase de 500 g: proteína, carbohidratos y kcal van por 100 g. */
	private static ProductoCesta producto(String id, int centimos, double proteina, double carbos, double kcal) {
		return new ProductoCesta(id, id, centimos, 500, proteina, carbos, kcal, 14);
	}

	@Test
	void eligeElProductoConLaProteinaMasBarata() {
		// 100 g al día = 700 g a la semana. «pollo»: 115 g por 3 €; «ternera»: 100 g por 6 €.
		Cesta cesta = optimizador.optimizar(List.of(producto("pollo", 300, 23, 0, 110), producto("ternera", 600, 20, 0, 180)),
				new LimitesCesta(100, null, null, null));

		assertThat(cesta.posible()).isTrue();
		assertThat(cesta.lineas()).extracting(l -> l.id() + "×" + l.envases()).containsExactly("pollo×7");
		assertThat(cesta.costeCentimos()).isEqualTo(2100);
		assertThat(cesta.proteinaPorDia()).isGreaterThanOrEqualTo(100);
	}

	@Test
	void respetaElMaximoDeEnvasesPorProducto() {
		ProductoCesta limitado = new ProductoCesta("pollo", "pollo", 300, 500, 23, 0, 110, 3);

		Cesta cesta = optimizador.optimizar(List.of(limitado, producto("ternera", 600, 20, 0, 180)),
				new LimitesCesta(100, null, null, null));

		assertThat(cesta.lineas()).anySatisfy(l -> {
			assertThat(l.id()).isEqualTo("pollo");
			assertThat(l.envases()).isEqualTo(3);
		});
	}

	@Test
	void respetaElTopeDeCarbohidratos() {
		// Las lentejas son más baratas por gramo de proteína, pero pasan del tope de carbohidratos.
		Cesta cesta = optimizador.optimizar(List.of(producto("lentejas", 100, 24, 60, 350), producto("pollo", 300, 23, 0, 110)),
				new LimitesCesta(100, 20.0, null, null));

		assertThat(cesta.posible()).isTrue();
		assertThat(cesta.carbohidratosPorDia()).isLessThanOrEqualTo(20);
	}

	@Test
	void conUnMinimoDeKcalCompraMasAunqueYaLlegueALaProteina() {
		Cesta cesta = optimizador.optimizar(List.of(producto("arroz", 100, 7, 78, 350), producto("pollo", 300, 23, 0, 110)),
				new LimitesCesta(100, null, 1000, null));

		assertThat(cesta.kcalPorDia()).isGreaterThanOrEqualTo(1000);
		assertThat(cesta.proteinaPorDia()).isGreaterThanOrEqualTo(100);
	}

	@Test
	void siNoSeLlegaALaProteinaDiceHastaDondeSeLlega() {
		ProductoCesta poco = new ProductoCesta("yogur", "yogur", 100, 500, 10, 4, 60, 7); // 350 g a la semana

		Cesta cesta = optimizador.optimizar(List.of(poco), new LimitesCesta(100, null, null, null));

		assertThat(cesta.posible()).isFalse();
		assertThat(cesta.lineas()).isEmpty();
		assertThat(cesta.motivo()).contains("50 g de proteína al día");
	}

	@Test
	void siNoSePuedeLlegarAlMinimoDeKcalLoDice() {
		ProductoCesta poco = new ProductoCesta("claras", "claras", 100, 500, 11, 0, 50, 14);

		Cesta cesta = optimizador.optimizar(List.of(poco), new LimitesCesta(50, null, 2000, null));

		assertThat(cesta.posible()).isFalse();
		assertThat(cesta.motivo()).contains("kilocalorías");
	}

	static List<Long> semillas() {
		return List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L, 10L, 11L, 12L);
	}

	@ParameterizedTest
	@MethodSource("semillas")
	void unaCestaPosibleSiempreCumpleLosLimites(long semilla) {
		Random azar = new Random(semilla);
		List<ProductoCesta> productos = new ArrayList<>();
		for (int i = 0; i < 8; i++) {
			productos.add(new ProductoCesta("p" + i, "p" + i, 50 + azar.nextInt(500), 100 + azar.nextInt(900),
					azar.nextDouble() * 30, azar.nextDouble() * 60, 40 + azar.nextDouble() * 400, 1 + azar.nextInt(10)));
		}
		LimitesCesta limites = new LimitesCesta(60 + azar.nextInt(100), 100.0 + azar.nextInt(200), null,
				1500 + azar.nextInt(2000));

		Cesta cesta = optimizador.optimizar(productos, limites);

		if (cesta.posible()) {
			assertThat(cesta.proteinaPorDia()).isGreaterThanOrEqualTo(limites.proteinaGramos());
			assertThat(cesta.carbohidratosPorDia()).isLessThanOrEqualTo(limites.carbohidratosMaximos());
			assertThat(cesta.kcalPorDia()).isLessThanOrEqualTo(limites.kcalMaximas());
			assertThat(cesta.costeCentimos())
					.isEqualTo(cesta.lineas().stream().mapToInt(l -> l.costeCentimos()).sum());
			assertThat(cesta).isEqualTo(optimizador.optimizar(productos, limites));
		} else {
			assertThat(cesta.motivo()).isNotBlank();
		}
	}
}
