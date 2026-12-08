// node-io.mjs: file helpers for the Node scripts in this folder (tests, calibration).
// Not used by the browser. Paths are relative to the repository root, like DATA_PATHS.
import fs from "node:fs";
import { REPO_ROOT } from "./model.js";

export const repoUrl = (path) => new URL(path, REPO_ROOT);
export const readRepoText = (path) => fs.readFileSync(repoUrl(path), "utf8");
export const readRepoJson = (path) => JSON.parse(readRepoText(path));
export const repoFileExists = (path) => fs.existsSync(repoUrl(path));

/** Use as loadInputs({ fetchJson: readRepoJsonAsync, fetchText: readRepoTextAsync }) in Node. */
export const readRepoJsonAsync = async (path) => readRepoJson(path);
export const readRepoTextAsync = async (path) => readRepoText(path);
