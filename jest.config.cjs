module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: { module: 'commonjs', esModuleInterop: true, types: ['jest', 'node', 'vite/client'] },
      diagnostics: { ignoreCodes: [1343] },
      // supaya import.meta.env (punya Vite) bisa dibaca Jest
      astTransformers: {
        before: [{
          path: 'ts-jest-mock-import-meta',
          options: { metaObjectReplacement: { env: { VITE_API_URL: 'http://localhost/api' } } },
        }],
      },
    }],
  },
};
