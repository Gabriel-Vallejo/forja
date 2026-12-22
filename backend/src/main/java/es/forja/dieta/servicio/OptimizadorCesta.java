package es.forja.dieta.servicio;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.ToLongFunction;

import org.springframework.stereotype.Service;

import com.google.ortools.Loader;
import com.google.ortools.sat.CpModel;
import com.google.ortools.sat.CpSolver;
import com.google.ortools.sat.CpSolverStatus;
import com.google.ortools.sat.IntVar;
import com.google.ortools.sat.LinearExpr;
import com.google.ortools.sat.LinearExprBuilder;

import es.forja.dieta.modelo.Cesta;
import es.forja.dieta.modelo.LimitesCesta;
import es.forja.dieta.modelo.ProductoCesta;

/**
 * Cesta semanal al menor coste con envases enteros, en CP-SAT (RF-34). Las reglas son duras; si no se pueden cumplir,
 * se dice hasta dónde se llega. Los nutrientes van en décimas enteras, redondeados siempre en contra de la cesta:
 * abajo lo que tiene un mínimo y arriba lo que tiene un tope.
 */
@Service
public class OptimizadorCesta {

	private static final int DIAS = 7;
	private static final int DECIMAS = 10;
	private static final double GRAMOS_DE_REFERENCIA = 100;
	// Un céntimo pesa más que todos los envases juntos: a igual coste, la cesta con menos envases.
	private static final long PESO_DEL_COSTE = 10_000;
	private static final double LIMITE_DETERMINISTA = 2;
	private static final double LIMITE_SEGUNDOS = 5;

	static {
		Loader.loadNativeLibraries();
	}

	public Cesta optimizar(List<ProductoCesta> productos, LimitesCesta limites) {
		Modelo barata = new Modelo(productos, limites, true);
		barata.minimizarCoste();
		CpSolver solver = solver();
		if (resuelto(solver.solve(barata.modelo))) {
			return barata.cesta(solver);
		}
		return Cesta.imposible(porQueNo(productos, limites));
	}

	/** Sin mínimos, la cesta vacía siempre vale: se busca la máxima proteína que dejan los topes. */
	private String porQueNo(List<ProductoCesta> productos, LimitesCesta limites) {
		Modelo maxima = new Modelo(productos, limites, false);
		maxima.modelo.maximize(maxima.suma(OptimizadorCesta::proteinaAbajo));
		CpSolver solver = solver();
		if (resuelto(solver.solve(maxima.modelo))) {
			long alDia = (long) solver.objectiveValue() / DECIMAS / DIAS;
			if (alDia < limites.proteinaGramos()) {
				return String.format(Locale.ROOT,
						"Con estos productos y topes llegas como mucho a %d g de proteína al día, no a %d. Añade productos o sube algún tope.",
						alDia, limites.proteinaGramos());
			}
		}
		return "Con estos productos no se puede llegar a la vez a la proteína y al mínimo de kilocalorías sin pasar los topes.";
	}

	private static CpSolver solver() {
		CpSolver solver = new CpSolver();
		solver.getParameters().setNumWorkers(1).setRandomSeed(0).setMaxDeterministicTime(LIMITE_DETERMINISTA)
				.setMaxTimeInSeconds(LIMITE_SEGUNDOS);
		return solver;
	}

	private static boolean resuelto(CpSolverStatus estado) {
		return estado == CpSolverStatus.OPTIMAL || estado == CpSolverStatus.FEASIBLE;
	}

	private static double porEnvase(ProductoCesta p, double por100g) {
		return por100g * p.gramosEnvase() / GRAMOS_DE_REFERENCIA * DECIMAS;
	}

	private static long proteinaAbajo(ProductoCesta p) {
		return (long) Math.floor(porEnvase(p, p.proteinaPor100g()));
	}

	private static long carbohidratosArriba(ProductoCesta p) {
		return (long) Math.ceil(porEnvase(p, p.carbohidratosPor100g()));
	}

	private static long kcalAbajo(ProductoCesta p) {
		return (long) Math.floor(porEnvase(p, p.kcalPor100g()));
	}

	private static long kcalArriba(ProductoCesta p) {
		return (long) Math.ceil(porEnvase(p, p.kcalPor100g()));
	}

	/** Una variable entera por producto (envases a la semana) y los límites pedidos. */
	private static final class Modelo {

		private final CpModel modelo = new CpModel();
		private final List<ProductoCesta> productos;
		private final List<IntVar> envases = new ArrayList<>();

		Modelo(List<ProductoCesta> productos, LimitesCesta limites, boolean conMinimos) {
			this.productos = productos;
			for (int i = 0; i < productos.size(); i++) {
				envases.add(modelo.newIntVar(0, productos.get(i).maximoEnvases(), "envases" + i));
			}
			if (conMinimos) {
				modelo.addGreaterOrEqual(suma(OptimizadorCesta::proteinaAbajo), semana(limites.proteinaGramos()));
				if (limites.kcalMinimas() != null) {
					modelo.addGreaterOrEqual(suma(OptimizadorCesta::kcalAbajo), semana(limites.kcalMinimas()));
				}
			}
			if (limites.carbohidratosMaximos() != null) {
				modelo.addLessOrEqual(suma(OptimizadorCesta::carbohidratosArriba),
						semana(limites.carbohidratosMaximos()));
			}
			if (limites.kcalMaximas() != null) {
				modelo.addLessOrEqual(suma(OptimizadorCesta::kcalArriba), semana(limites.kcalMaximas()));
			}
		}

		private static long semana(double alDia) {
			return (long) Math.floor(alDia * DIAS * DECIMAS);
		}

		LinearExpr suma(ToLongFunction<ProductoCesta> coeficiente) {
			LinearExprBuilder suma = LinearExpr.newBuilder();
			for (int i = 0; i < productos.size(); i++) {
				suma.addTerm(envases.get(i), coeficiente.applyAsLong(productos.get(i)));
			}
			return suma.build();
		}

		void minimizarCoste() {
			modelo.minimize(suma(p -> p.precioCentimos() * PESO_DEL_COSTE + 1));
		}

		Cesta cesta(CpSolver solver) {
			List<Cesta.Linea> lineas = new ArrayList<>();
			int coste = 0;
			double proteina = 0;
			double carbohidratos = 0;
			double kcal = 0;
			for (int i = 0; i < productos.size(); i++) {
				int n = (int) solver.value(envases.get(i));
				if (n == 0) {
					continue;
				}
				ProductoCesta p = productos.get(i);
				lineas.add(new Cesta.Linea(p.id(), p.nombre(), n, n * p.precioCentimos()));
				coste += n * p.precioCentimos();
				proteina += n * porEnvase(p, p.proteinaPor100g()) / DECIMAS;
				carbohidratos += n * porEnvase(p, p.carbohidratosPor100g()) / DECIMAS;
				kcal += n * porEnvase(p, p.kcalPor100g()) / DECIMAS;
			}
			return new Cesta(true, lineas, coste, aDecima(proteina / DIAS), aDecima(carbohidratos / DIAS),
					aDecima(kcal / DIAS), null);
		}

		private static double aDecima(double valor) {
			return Math.round(valor * DECIMAS) / (double) DECIMAS;
		}
	}
}
