import { QueryClient } from '@tanstack/react-query';

import { CLAVE_PLAN_ACTUAL } from '../plan/plan';
import { olvidarLimitaciones } from './consultas';

test('retirar el consentimiento borra del móvil el dolor y el plan, que nombra lo que las limitaciones quitaban', async () => {
  const consultas = new QueryClient();
  consultas.setQueryData(CLAVE_PLAN_ACTUAL, { retirados: ['Sentadilla con barra'] });
  const outbox = { olvidarDolor: jest.fn().mockResolvedValue(undefined), guardarPlan: jest.fn().mockResolvedValue(undefined) };

  await olvidarLimitaciones(consultas, outbox);

  expect(outbox.olvidarDolor).toHaveBeenCalled();
  expect(outbox.guardarPlan).toHaveBeenCalledWith(null);
  expect(consultas.getQueryData(CLAVE_PLAN_ACTUAL)).toBeUndefined();
});
