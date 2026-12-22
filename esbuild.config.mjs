import esbuild from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readFileSync, watch, writeFileSync } from "node:fs";
import { join } from "node:path";

const production = process.argv[2] === "production";

// Optional local test vault. Put the path of a vault's plugin folder, for example
// C:\Vault\.obsidian\plugins\os-hotkeys, in a file named .dev-target (not committed) or in the
// OS_HOTKEYS_DEV_TARGET environment variable, and every build is copied there as well.
const STATIC_FILES = ["manifest.json", "styles.css"];
const devTarget = (
  process.env.OS_HOTKEYS_DEV_TARGET ?? (existsSync(".dev-target") ? readFileSync(".dev-target", "utf8") : "")
).trim();

function copyToTarget(files) {
  if (!devTarget) return;
  mkdirSync(devTarget, { recursive: true });
  for (const file of files) copyFileSync(file, join(devTarget, file));
  // Lets the Hot-Reload plugin reload this plugin whenever its files change.
  const marker = join(devTarget, ".hotreload");
  if (!existsSync(marker)) writeFileSync(marker, "");
  console.log(`[dev] copied ${files.join(", ")} to ${devTarget}`);
}

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*"],
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: production ? false : "inline",
  treeShaking: true,
  minify: production,
  outfile: "main.js",
  plugins: [
    {
      name: "copy-to-dev-target",
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length === 0) copyToTarget(["main.js", ...STATIC_FILES]);
        });
      },
    },
  ],
});

if (production) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
  // esbuild only watches the code; pick up edits to the stylesheet and manifest too.
  if (devTarget) {
    for (const file of STATIC_FILES) {
      let timer;
      watch(file, () => {
        clearTimeout(timer);
        timer = setTimeout(() => copyToTarget([file]), 100);
      });
    }
  }
}
