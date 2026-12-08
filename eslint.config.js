import tseslint from "typescript-eslint";
import todoNeedsIssue from "./eslint-rules/todo-needs-issue.js";

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,js}"],
    plugins: { local: { rules: { "todo-needs-issue": todoNeedsIssue } } },
    rules: { "local/todo-needs-issue": "error" },
  },
  {
    files: ["**/*.ts", "**/*.js"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-unsafe-function-type": "off",
      "@typescript-eslint/no-namespace": "off",
      "prefer-const": "off",
      "no-var": "off",
      // your rules here
    },
  },
];
