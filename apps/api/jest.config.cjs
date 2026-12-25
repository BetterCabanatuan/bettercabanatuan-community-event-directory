/** @type {import("jest").Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: ".",
  roots: ["<rootDir>/test"],
  testMatch: ["**/*.spec.ts"],
  setupFiles: ["<rootDir>/test/setup-env.ts"],
  moduleFileExtensions: ["ts", "js", "json"],
  clearMocks: true,
};
