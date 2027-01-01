module.exports = {
  preset: "ts-jest",
  transform: {
    "^.+\\.(ts|tsx)?$": "ts-jest",
    // Conductor is ESM only; diagnostics are for this repository's own sources
    "^.+\\.(js|jsx)$": [
      "ts-jest",
      { tsconfig: { allowJs: true }, diagnostics: false },
    ],
  },
  // Conductor is ESM only, and its types are needed as values
  transformIgnorePatterns: ["/node_modules/(?!@sourceacademy/conductor/)"],
  moduleNameMapper: {
    "^@sourceacademy/conductor/types$":
      "<rootDir>/node_modules/@sourceacademy/conductor/dist/conductor/types/index.js",
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  maxWorkers: 1,
};
