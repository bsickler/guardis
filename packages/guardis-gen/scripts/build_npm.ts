import { build, emptyDir } from "@deno/dnt";

const denoConfig = JSON.parse(await Deno.readTextFile("./deno.json"));
const guardisConfig = JSON.parse(await Deno.readTextFile("../guardis/deno.json"));
const { name, version, description, license, exports } = denoConfig;

// Derive dnt entryPoints from deno.json exports (mirrors packages/guardis/scripts/build_npm.ts)
const entryPoints = Object.entries(exports).map(([key, path]) =>
  key === "." ? (path as string) : { name: key, path: path as string }
);

await emptyDir("./npm");

// Without these, dnt resolves "@spudlabs/guardis" (and its subpaths) through
// the workspace import map straight to the local package's own source and
// vendors it into guardis-gen's npm output as a private copy. That copy is a
// SEPARATE module instance from whatever "@spudlabs/guardis" a consumer
// installs from npm -- guardis-gen's whole mechanism is monkey-patching the
// guard singletons in place (attachToVariants, registerGen, etc.), so
// patching a vendored copy's singletons never reaches the consumer's own
// import. Mapping each specifier to the real npm peer package keeps them the
// same module at runtime.
const guardisMapping = {
  name: guardisConfig.name,
  version: `^${guardisConfig.version}`,
  peerDependency: true,
};

await build({
  entryPoints,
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
    "@spudlabs/guardis": guardisMapping,
    "@spudlabs/guardis/http": { ...guardisMapping, subPath: "http" },
    "@spudlabs/guardis/strings": { ...guardisMapping, subPath: "strings" },
  },
  package: {
    name,
    version: Deno.args[0] || version,
    description,
    license,
    peerDependencies: {
      [guardisConfig.name]: `^${guardisConfig.version}`,
    },
    keywords: [
      "guardis",
      "data-generation",
      "fixtures",
      "mock-data",
      "type-guard",
      "typeguard",
      "typescript",
    ],
    repository: {
      type: "git",
      url: "git+https://github.com/bsickler/guardis.git",
    },
    // Scoped packages (@spudlabs/...) publish private by default, which
    // requires a paid npm plan -- this makes `npm publish` public without
    // needing `--access public` passed by hand each time.
    publishConfig: {
      access: "public",
    },
  },
  postBuild() {
    Deno.copyFileSync("README.md", "npm/README.md");
    // dnt duplicates peerDependencies into dependencies so its ESM/CJS output
    // can resolve them at build time. Strip the duplicate back out so
    // @spudlabs/guardis remains a peer only.
    const pkg = JSON.parse(Deno.readTextFileSync("npm/package.json"));
    if (pkg.dependencies) {
      delete pkg.dependencies[guardisConfig.name];
      if (Object.keys(pkg.dependencies).length === 0) delete pkg.dependencies;
    }
    Deno.writeTextFileSync("npm/package.json", JSON.stringify(pkg, null, 2) + "\n");
  },
});
