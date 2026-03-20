import type { ImportedHarDocument, RestoredWorkspace } from "../types";
import { parseHarText } from "./har";
import { deleteHarTab, persistImportedHar, restoreWorkspace } from "./storage";

const readFileText = async (file: File): Promise<string> => {
  if (typeof file.text === "function") {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error(`Unable to read "${file.name}".`));
    reader.readAsText(file);
  });
};

export const parseHarFile = async (file: File): Promise<ImportedHarDocument> => {
  const text = await readFileText(file);
  return parseHarText(text, file.name);
};

export { persistImportedHar, restoreWorkspace, deleteHarTab };
export type { ImportedHarDocument, RestoredWorkspace };
