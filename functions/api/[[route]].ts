import { handleApiRequest } from '../../src/server/router';
import type { EnvBindings } from '../../src/server/cacheAndRateLimit';

export const onRequest: PagesFunction<EnvBindings> = async (context) => {
  return handleApiRequest(context.request, context.env);
};
