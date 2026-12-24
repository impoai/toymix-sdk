import { loadCatalog } from './api.mjs';

export { resolveSDK } from '../../../mini-games/sdk/linknext.mjs';

export function declarations(sdk = '2.0') {
  return loadCatalog(sdk).declarations;
}
