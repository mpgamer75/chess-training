import next from 'eslint-config-next';
export default [...next, { ignores: ['legacy/**', 'public/**', '.next/**', 'playwright-report/**', 'test-results/**'] }];
