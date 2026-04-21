module.exports = {
  testEnvironment: 'node',

  roots: ['<rootDir>/backend'],

  testMatch: [
    '**/__tests__/**/*.+(js|mjs)',
    '**/?(*.)+(spec|test).+(js|mjs)'
  ],

  moduleFileExtensions: ['js', 'mjs', 'json'],

  // no transform = let Node handle ESM natively
  transform: {},

  testPathIgnorePatterns: [
    '/node_modules/',
    '/\\.aws-sam/'          // ignores all SAM build output
  ],
  modulePathIgnorePatterns: [
    '<rootDir>/.aws-sam/'   // helps with haste collision complaints??
  ],

  clearMocks: true,
  resetMocks: true,

  collectCoverage: true,
  coverageDirectory: './coverage-backend',
  coveragePathIgnorePatterns: ['/node_modules/', '/\\.aws-sam/']
};