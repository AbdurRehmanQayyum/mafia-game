/**
 * Works around a Next.js static export bug on Windows: a prefetch file that should be
 * named `__next.room.__PAGE__.txt` is written as `__next.room\__PAGE__.txt`, so the
 * deployed site answers the browser with a 404. Does nothing on other systems.
 */
import { readdir, rename, rm } from "node:fs/promises";
import { join, sep } from "node:path";

const OUTPUT = "out";
const emptied = new Set();

for (const path of await readdir(OUTPUT, { recursive: true })) {
  const parts = path.split(sep);
  const first = parts.findIndex((part) => part.startsWith("__next."));
  const isNested = first !== -1 && first < parts.length - 1;
  if (!isNested || !path.endsWith(".txt")) continue;

  const parent = parts.slice(0, first);
  await rename(join(OUTPUT, path), join(OUTPUT, ...parent, parts.slice(first).join(".")));
  emptied.add(join(OUTPUT, ...parent, parts[first]));
}

await Promise.all([...emptied].map((folder) => rm(folder, { recursive: true })));
