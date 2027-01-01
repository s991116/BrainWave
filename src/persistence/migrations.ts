import { SCHEMA_VERSION } from "../game/models/GameState";

export function migrateSnapshot(snapshot: unknown): unknown {
  if (!snapshot || typeof snapshot !== "object") {
    return snapshot;
  }

  const record = snapshot as { context?: { schemaVersion?: number } };
  if ((record.context?.schemaVersion ?? SCHEMA_VERSION) > SCHEMA_VERSION) {
    throw new Error("Saved game uses a newer schema than this app version.");
  }

  return snapshot;
}
