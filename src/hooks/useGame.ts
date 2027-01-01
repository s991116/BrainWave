import { useEffect, useMemo, useRef, useState } from "react";
import { createActor, type SnapshotFrom } from "xstate";
import { createGameMachine, type GameEvent } from "../game/machine/gameMachine";
import {
  clearActiveGame,
  loadActiveGame,
  saveActiveGame,
} from "../persistence/gameRepository";

type GameMachine = ReturnType<typeof createGameMachine>;
type GameActor = ReturnType<typeof createActor<GameMachine>>;
type GameSnapshot = SnapshotFrom<GameMachine>;

export function useGame() {
  const machine = useMemo(() => createGameMachine(), []);
  const actorRef = useRef<GameActor | null>(null);
  const persistEnabled = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const saveEpoch = useRef(0);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [savedAvailable, setSavedAvailable] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const attach = (actor: GameActor) => {
    actorRef.current = actor;
    actor.subscribe((next) => {
      setSnapshot(next);
      if (!persistEnabled.current) {
        return;
      }
      if (saveTimer.current) {
        window.clearTimeout(saveTimer.current);
      }
      const epoch = saveEpoch.current;
      saveTimer.current = window.setTimeout(() => {
        if (epoch !== saveEpoch.current) {
          return;
        }
        void saveActiveGame(actor.getPersistedSnapshot())
          .then(() => {
            if (epoch === saveEpoch.current) {
              setSaveError(false);
            }
          })
          .catch(() => {
            if (epoch === saveEpoch.current) {
              setSaveError(true);
            }
          });
      }, 120);
    });
    actor.start();
    setSnapshot(actor.getSnapshot());
  };

  useEffect(() => {
    const actor = createActor(machine);
    attach(actor);

    void loadActiveGame()
      .then((saved) => {
        setSavedAvailable(Boolean(saved));
        persistEnabled.current = !saved;
      })
      .finally(() => setReady(true));

    return () => {
      actorRef.current?.stop();
    };
    // The actor is created once for this hook lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machine]);

  const send = (event: GameEvent) => {
    persistEnabled.current = true;
    actorRef.current?.send(event);
  };

  const resumeSaved = async () => {
    const saved = await loadActiveGame();
    if (!saved || !actorRef.current) {
      setSavedAvailable(false);
      persistEnabled.current = true;
      return;
    }
    actorRef.current.stop();
    persistEnabled.current = true;
    attach(createActor(machine, { snapshot: saved as GameSnapshot }));
    setSavedAvailable(false);
  };

  const discardSaved = async () => {
    await clearActiveGame();
    persistEnabled.current = true;
    setSavedAvailable(false);
  };

  const startFresh = async () => {
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    persistEnabled.current = false;
    saveEpoch.current += 1;
    await clearActiveGame();
    actorRef.current?.stop();
    attach(createActor(machine));
    persistEnabled.current = true;
    setSavedAvailable(false);
  };

  return {
    ready,
    snapshot,
    send,
    savedAvailable,
    resumeSaved,
    discardSaved,
    startFresh,
    saveError,
  };
}
