import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDirectory = path.join(process.cwd(), "data");

export async function ensureDataDirectory() {
  await mkdir(dataDirectory, { recursive: true });
  return dataDirectory;
}

export async function readJsonFile<T>(filename: string, fallback: T): Promise<T> {
  await ensureDataDirectory();
  try {
    return JSON.parse(await readFile(path.join(dataDirectory, filename), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export async function writeJsonFile<T>(filename: string, data: T) {
  await ensureDataDirectory();
  await writeFile(path.join(dataDirectory, filename), JSON.stringify(data, null, 2));
}

export async function getUploadsDirectory() {
  const uploadsDirectory = path.join(await ensureDataDirectory(), "uploads");
  await mkdir(uploadsDirectory, { recursive: true });
  return uploadsDirectory;
}
