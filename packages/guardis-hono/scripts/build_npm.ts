import { build, emptyDir } from "jsr:@deno/dnt";

const denoConfig = JSON.parse(await Deno.readTextFile("./deno.json"));
const guardisConfig = JSON.parse(await Deno.readTextFile("../guardis/deno.json"));
const { name, version, description, license } = denoConfig;

await emptyDir("./npm");

await build({
  entryPoints: ["./mod.ts"],
  outDir: "./npm",
  shims: {
    deno: false,
  },
  test: false,
  typeCheck: false,
  skipNpmInstall: true,
  compilerOptions: {
    lib: ["ES2022", "DOM"],
  },
  importMap: "../../import_map.json",
  package: {
    name,
    version: Deno.args[0] || version,
    description,
    license,
    peerDependencies: {
      hono: "^4.13.27 || ^5.0.3",
      [guardisConfig.name]: `^${guardisConfig.version}`,
    },
    keywords: [
      "guardis",
      "hono",
      "validation",
      "middleware",
      "type-guard",
      "typeguard",
      "hono-middleware",
      "runtime-validation",
      "typescript",
    ],
    repository: {
      type: "git",
      url: "git+https://github.com/bsickler/guardis.git",
    },
  },
  postBuild() {
    Deno.copyFileSync("README.md", "npm/README.md");
    // dnt duplicates peerDependencies into dependencies so its ESM/CJS output
    // can resolve them at build time. Strip the duplicates back out so hono
    // and @spudlabs/guardis are peers only.
    const pkg = JSON.parse(Deno.readTextFileSync("npm/package.json"));
    if (pkg.dependencies) {
      delete pkg.dependencies.hono;
      delete pkg.dependencies[guardisConfig.name];
      if (Object.keys(pkg.dependencies).length === 0) delete pkg.dependencies;
    }
    Deno.writeTextFileSync("npm/package.json", JSON.stringify(pkg, null, 2) + "\n");
  },
});
