// Bundles the installable plugin folder into release/os-hotkeys-<version>.zip
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";

const { id, version } = JSON.parse(readFileSync("manifest.json", "utf8"));
const stage = `release/${id}`;
rmSync("release", { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
for (const file of ["main.js", "manifest.json", "styles.css"]) cpSync(file, `${stage}/${file}`);
execFileSync("zip", ["-r", `${id}-${version}.zip`, id], { cwd: "release", stdio: "inherit" });
