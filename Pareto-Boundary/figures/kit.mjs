// Finds the installed anatomy skill (https://github.com/wheresryan22/anatomy) and loads its kit.
// Order: $ANATOMY_HOME, ~/.agents/skills/anatomy, ~/.claude/skills/anatomy, <repo>/.claude/skills/anatomy.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const places = [
  process.env.ANATOMY_HOME,
  join(homedir(), ".agents", "skills", "anatomy"),
  join(homedir(), ".claude", "skills", "anatomy"),
  join(REPO, ".claude", "skills", "anatomy"),
];
const HOME = places.find((dir) => dir && existsSync(join(dir, "kit", "iso-kit.mjs")));
if (!HOME) {
  throw new Error(
    "The anatomy skill is not installed. Install it with `npx skills add wheresryan22/anatomy`, " +
      "or point ANATOMY_HOME at a checkout of https://github.com/wheresryan22/anatomy.",
  );
}

export const anatomyHome = HOME;
export const k = await import(pathToFileURL(join(HOME, "kit", "iso-kit.mjs")).href);
export const { kitScript } = await import(pathToFileURL(join(HOME, "scripts", "inline-kit.mjs")).href);
export const scripts = {
  capture: join(HOME, "scripts", "capture.mjs"),
  drive: join(HOME, "scripts", "drive.mjs"),
  lines: join(HOME, "scripts", "lines.mjs"),
};
