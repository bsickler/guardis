import { build, emptyDir } from "jsr:@deno/dnt";

const denoConfig = JSON.parse(await Deno.readTextFile("./deno.json"));
const guardisConfig = JSON.parse(await Deno.readTextFile("../guardis/deno.json"));
const { name, version, description, license } = denoConfig;

await emptyDir("./npm");

// Without this, dnt resolves "@spudlabs/guardis" through the workspace
// import map straight to the local package's own source and vendors a
// private copy into this package's npm output, separate from whatever
// "@spudlabs/guardis" a consumer installs. Mapping it to the real npm peer
// package keeps them the same module at runtime (see guardis-gen's
// build_npm.ts, where a vendored copy actually breaks behavior).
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
  mappings: {
    "@spudlabs/guardis": {
      name: guardisConfig.name,
      version: `^${guardisConfig.version}`,
      peerDependency: true,
    },
  },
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
