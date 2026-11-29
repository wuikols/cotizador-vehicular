import next from 'eslint-config-next/core-web-vitals';

const config = [...next, { ignores: ['.next/**', 'mockups/**', 'node_modules/**'] }];

export default config;
