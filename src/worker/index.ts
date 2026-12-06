import { handleApiRequest } from '../server/router';
import type { EnvBindings } from '../server/cacheAndRateLimit';

export default {
  async fetch(request: Request, env: EnvBindings): Promise<Response> {
    return handleApiRequest(request, env);
  },
};
