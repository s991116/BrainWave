import { db } from "./database";
import { migrateSnapshot } from "./migrations";

const ACTIVE_GAME_ID = "active-game";

export async function saveActiveGame(snapshot: unknown): Promise<void> {
  await db.games.put({
    id: ACTIVE_GAME_ID,
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    snapshot,
  });
}

export async function loadActiveGame(): Promise<unknown | null> {
  const row = await db.games.get(ACTIVE_GAME_ID);
  if (!row) {
    return null;
  }
  return migrateSnapshot(row.snapshot);
}

export async function clearActiveGame(): Promise<void> {
  await db.games.delete(ACTIVE_GAME_ID);
}
