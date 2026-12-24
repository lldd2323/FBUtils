import { readFileSync } from "node:fs";
import { build } from "esbuild";

const { dependencies } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url)));

await build({
  entryPoints: ["src/server.ts"],
  outfile: "dist/server.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  sourcemap: true,
  // The shared package is TypeScript source, so it is bundled; the rest is installed by npm.
  external: Object.keys(dependencies).filter((name) => name !== "@fbutils/shared"),
});
