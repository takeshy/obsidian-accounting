import obsidian from "eslint-plugin-obsidianmd";

export default [
  ...obsidian.configs.recommended,
  { ignores: ["src/**/*.test.ts"] },
  { files: ["src/**/*.{ts,tsx}"], languageOptions: { parserOptions: { projectService: true } } },
];
