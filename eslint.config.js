import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import react from "eslint-plugin-react";
import i18next from "eslint-plugin-i18next";

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "coverage/**",
      ".stryker-tmp/**",
      "src/generated/**",
      "scripts/**",
      "e2e/**",
      "eslint.config.js",
      "playwright.config.ts",
    ],
  },
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      react,
      i18next,
    },
    rules: {
      "react/no-danger": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      complexity: ["error", 8],
      "no-restricted-syntax": [
        "error",
        { selector: "TSEnumDeclaration", message: "Use a string union." },
      ],
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            exclude: [
              "data-testid",
              "className",
              "id",
              "to",
              "href",
              "type",
              "name",
              "role",
              "key",
              "rel",
              "target",
              "autoComplete",
              "accept",
              "htmlFor",
              "value",
            ],
          },
        },
      ],
    },
  },
);
