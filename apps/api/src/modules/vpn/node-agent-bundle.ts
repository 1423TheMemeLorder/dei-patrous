import { readFile } from "node:fs/promises";

export async function readNodeAgentBundle() {
  const bundlePath = new URL("../../../../node-agent/dist/index.mjs", import.meta.url);

  return readFile(bundlePath, "utf8");
}
