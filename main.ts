import { cp, mkdir, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const nodeMajor = Number(process.versions.node.split(".")[0]);

if (nodeMajor < 22) {
  throw new Error("SALTMARA requires Node.js 22.");
}

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.resolve(
  process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output",
);

const limits = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

await mkdir(outputDirectory, { recursive: true });

for (const directory of ["game", "screenshots"]) {
  const source = path.join(projectDirectory, directory);
  const destination = path.join(outputDirectory, directory);

  const sourcePath = await realpath(source);
  const outputPath = await realpath(outputDirectory);
  const destinationPath = path.join(outputPath, directory);
  const relativeDestination = path.relative(sourcePath, destinationPath);

  if (relativeDestination === "") {
    continue;
  }

  if (
    !path.isAbsolute(relativeDestination) &&
    relativeDestination !== ".." &&
    !relativeDestination.startsWith(`..${path.sep}`)
  ) {
    throw new Error(`Cannot copy ${directory} into its own subtree.`);
  }

  await cp(source, destination, {
    recursive: true,
    force: true,
    dereference: true,
  });
}

const dossier = await buildDossier(outputDirectory, limits);

await writeFile(
  path.join(outputDirectory, "dossier.json"),
  `${JSON.stringify(dossier, null, 2)}\n`,
  "utf8",
);
