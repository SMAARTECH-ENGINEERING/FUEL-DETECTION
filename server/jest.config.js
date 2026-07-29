process.env.NODE_ENV = 'test';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  verbose: true,
  forceExit: true,
  // Default 5000ms was calibrated for fast unit tests; this suite is real
  // integration tests against bcrypt + a real MongoDB test database. Hit the
  // same class of load-dependent timeout three separate times across prior
  // modules (each patched as an isolated "growing pain") before concluding
  // the default itself, not any individual test, was miscalibrated.
  testTimeout: 15000,
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/config/**'],
  coverageDirectory: 'coverage',
  // V8's native coverage, not Babel/Istanbul AST instrumentation — this
  // suite is 30 real-MongoDB integration test files under --runInBand;
  // full instrumentation of every required module repeatedly ran out of
  // memory partway through the run (crashed silently, no coverage output).
  coverageProvider: 'v8',
};
