import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["node_modules/", "coverage/"] },
  js.configs.recommended, //Mga pangunahing patakaran ng ESLint para mahuli ang karaniwang bugs
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.node }, //Para alam ng ESLint na may process at console sa Node
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }], //Babala sa hindi ginagamit na variable, maliban kung nagsisimula sa _
      "prefer-const": "error", //Babala sa hindi ginagamit na variable, maliban kung nagsisimula sa _
      eqeqeq: ["error", "always"], //Bawal ang ==. Laging === para iwas sa sorpresa ng type coercion
    },
  },
  prettier, //Pinapatay ang mga style rule ng ESLint para si Prettier lang ang bahala sa format
];
