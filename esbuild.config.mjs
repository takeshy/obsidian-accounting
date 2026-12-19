import esbuild from "esbuild";
import { readFileSync } from "node:fs";

const licenses = ["big.js/LICENCE.md", "fflate/LICENSE", "preact/LICENSE", "onto-ts/LICENSE", "onto-ts/NOTICE"]
  .map(path => path + "\n" + readFileSync(new URL("./node_modules/" + path, import.meta.url), "utf8").trim())
  .join("\n\n");

const options = {
  entryPoints: ["src/main.tsx"],
  outfile: "main.js",
  bundle: true,
  platform: "browser",
  format: "cjs",
  target: "es2020",
  external: ["obsidian"],
  loader: { ".png": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
  minify: true,
  footer: { js: `/*!\n${licenses}\n*/` },
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  const context = await esbuild.context(options);
  await context.watch();
} else {
  await esbuild.build(options);
  // Check the shipped bundle, including dependency code that is absent from src/.
  const bundle = readFileSync(options.outfile, "utf8");
  if (/\bcreateElement\s*\(\s*["'`]script["'`]|<script\b/i.test(bundle)) {
    throw new Error("The plugin bundle contains runtime script element creation.");
  }
}
