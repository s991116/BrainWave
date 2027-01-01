import Dexie, { type Table } from "dexie";

export interface SavedGameRow {
  id: string;
  schemaVersion: number;
  updatedAt: string;
  snapshot: unknown;
}

export interface SettingsRow {
  id: string;
  locale: "da" | "en";
}

class BrainWaveDatabase extends Dexie {
  games!: Table<SavedGameRow, string>;
  settings!: Table<SettingsRow, string>;

  constructor() {
    super("brainwave");
    this.version(1).stores({
      games: "id, updatedAt",
      settings: "id",
    });
  }
}

export const db = new BrainWaveDatabase();
