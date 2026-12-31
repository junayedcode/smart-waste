import { env, integrations } from './env';

export const sslCommerz = {
  configured: integrations.sslcommerz,
  mode: env.sslcommerzMode,
  storeId: env.sslcommerzStoreId,
  storePasswd: env.sslcommerzStorePasswd,
  get baseUrl() {
    return env.sslcommerzMode === 'production'
      ? 'https://securepay.sslcommerz.com'
      : 'https://sandbox.sslcommerz.com';
  },
  get initiationUrl() {
    return `${this.baseUrl}/gwprocess/v4/api.php`;
  },
  get validationUrl() {
    return `${this.baseUrl}/validator/api/validationserverAPI.php`;
  },
};
