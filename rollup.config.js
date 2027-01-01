import nodeResolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import commonjs from "@rollup/plugin-commonjs";

const plugins = () => [
  commonjs(),
  typescript({ tsconfig: "./tsconfig.json" }),
  nodeResolve({
    extensions: [".mjs", ".js", ".json", ".node", ".ts"],
  }),
];

export default [
  {
    input: "src/conductor/SchemeEvaluator.ts",
    output: {
      file: "dist/scheme-evaluator.cjs",
      format: "cjs",
      name: "SchemeSlangEvaluator",
      sourcemap: true,
    },
    external: ["@sourceacademy/conductor"],
    plugins: plugins(),
  },
  // Runs a program without the conductor, for tests outside this repository
  {
    input: "src/runner/schemeRunner.ts",
    output: {
      file: "dist/scheme-runner.cjs",
      format: "cjs",
      sourcemap: true,
    },
    external: ["@sourceacademy/conductor"],
    plugins: plugins(),
  },
];
