import { useMemo, useState } from "react";
import { getSpectrumCard } from "../content/spectra/da";
import { t } from "../content/translations";
import { BrandHeader } from "../components/common/BrandHeader";
import { SpectrumBar } from "../components/common/SpectrumBar";
import { Scoreboard } from "../components/game/Scoreboard";
import { TeamScores } from "../components/game/TeamScores";
import { getPsychicRoundView, getTeamRoundView } from "../game/engine/viewModels";
import { otherTeamId, getTeam, shouldCatchUp } from "../game/engine/gameRules";
import { previewRoundScore } from "../game/machine/gameMachine";
import { useGame } from "../hooks/useGame";
import { useInstallPrompt } from "../hooks/useInstallPrompt";
import { usePortraitLock } from "../hooks/usePortraitLock";
import { useRegisterSW } from "virtual:pwa-register/react";

export function App() {
  const game = useGame();
  const install = useInstallPrompt();
  const landscapeBlocked = usePortraitLock();
  const [teamNames, setTeamNames] = useState<[string, string]>(["", ""]);
  const [setupError, setSetupError] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const snapshot = game.snapshot;
  const context = snapshot?.context;
  const card = context?.currentRound
    ? getSpectrumCard(context.currentRound.spectrumId)
    : undefined;

  const phase = useMemo(() => {
    if (!snapshot) {
      return "boot";
    }
    if (snapshot.matches("paused")) return "paused";
    if (snapshot.matches("setup")) return "setup";
    if (snapshot.matches("finished")) return "finished";
    if (snapshot.matches({ playing: "handoverPsychic" })) return "handoverPsychic";
    if (snapshot.matches({ playing: "chooseCardSide" })) return "chooseCardSide";
    if (snapshot.matches({ playing: "prepareClue" })) return "prepareClue";
    if (snapshot.matches({ playing: "handoverTeam" })) return "handoverTeam";
    if (snapshot.matches({ playing: "teamGuessing" })) return "teamGuessing";
    if (snapshot.matches({ playing: "handoverOpponent" })) return "handoverOpponent";
    if (snapshot.matches({ playing: "opponentGuessing" })) return "opponentGuessing";
    if (snapshot.matches({ playing: "reveal" })) return "reveal";
    if (snapshot.matches({ playing: "roundComplete" })) return "roundComplete";
    return "playing";
  }, [snapshot]);

  if (!game.ready || !snapshot || !context) {
    return (
      <main className="app-shell">
        <div className="portrait-lock" role="alert">
          <p>{t("rotateDevice")}</p>
        </div>
        <section className="panel">{t("appName")}</section>
      </main>
    );
  }

  const activeTeam = getTeam(context.teams, context.activeTeamId);
  const opposingTeam = getTeam(
    context.teams,
    otherTeamId(context.teams, context.activeTeamId),
  );
  const teamView = getTeamRoundView(context, card, phase);
  const psychicView =
    phase === "prepareClue" ? getPsychicRoundView(context, card, phase) : null;
  const preview = previewRoundScore(context.currentRound);
  const inGame = !["setup", "boot"].includes(phase);

  return (
    <main className="app-shell">
      <div className="portrait-lock" role="alert" hidden={!landscapeBlocked}>
        <p>{t("rotateDevice")}</p>
      </div>
      {(phase !== "setup" || game.savedAvailable) &&
        phase !== "handoverPsychic" &&
        phase !== "chooseCardSide" &&
        phase !== "prepareClue" &&
        phase !== "handoverTeam" &&
        phase !== "teamGuessing" &&
        phase !== "handoverOpponent" &&
        phase !== "opponentGuessing" &&
        phase !== "reveal" &&
        phase !== "roundComplete" && (
        <header className="stack">
          <strong>{t("appName")}</strong>
          {inGame && phase !== "paused" && <Scoreboard context={context} />}
        </header>
      )}

      {game.saveError && <div className="banner">{t("saveFailed")}</div>}
      {needRefresh && phase !== "prepareClue" && (
        <div className="panel stack">
          <p>{t("updateReady")}</p>
          <button onClick={() => void updateServiceWorker(true)}>{t("updateNow")}</button>
          <button className="secondary" onClick={() => setNeedRefresh(false)}>
            {t("cancel")}
          </button>
        </div>
      )}

      {game.savedAvailable && phase === "setup" && (
        <section className="panel stack">
          <p>{t("savedGameFound")}</p>
          <button onClick={() => void game.resumeSaved()}>{t("resumeGame")}</button>
          <button className="secondary" onClick={() => void game.discardSaved()}>
            {t("discardGame")}
          </button>
        </section>
      )}

      {phase === "setup" && !game.savedAvailable && (
        <div className="start-screen stack">
          <BrandHeader />
          <section className="panel stack">
            <h2>{t("setupTitle")}</h2>
            <label className="stack">
              <strong>{t("teamOne")}</strong>
              <input
                value={teamNames[0]}
                placeholder={t("teamOnePlaceholder")}
                onChange={(event) =>
                  setTeamNames([event.target.value, teamNames[1]])
                }
              />
            </label>
            <label className="stack">
              <strong>{t("teamTwo")}</strong>
              <input
                value={teamNames[1]}
                placeholder={t("teamTwoPlaceholder")}
                onChange={(event) =>
                  setTeamNames([teamNames[0], event.target.value])
                }
              />
            </label>
            {setupError && (
              <div className="banner">{t("validationTeamNames")}</div>
            )}
          </section>
          <button
            className="start-button"
            onClick={() => {
              if (!teamNames[0].trim() || !teamNames[1].trim()) {
                setSetupError(true);
                return;
              }
              setSetupError(false);
              game.send({ type: "CONFIRM_SETUP", teamNames });
            }}
          >
            {t("startGame")}
          </button>
          {install.canInstall && (
            <button className="secondary" onClick={() => void install.install()}>
              {t("installAndroid")}
            </button>
          )}
        </div>
      )}

      {phase === "paused" && (
        <section className="panel stack">
          <h1>{t("pausedTitle")}</h1>
          <p className="muted">{t("pausedHelp")}</p>
          <button onClick={() => game.send({ type: "RESUME" })}>{t("resume")}</button>
        </section>
      )}

      {phase === "handoverPsychic" && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2 className="team-name" title={activeTeam.name}>
              {t("teamTitle", { team: activeTeam.name })}
            </h2>
            <h2>{t("handoverPsychicTitle")}</h2>
            <button onClick={() => game.send({ type: "CONFIRM_HANDOVER" })}>
              {t("continue")}
            </button>
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {phase === "chooseCardSide" && card && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2>{t("chooseCardTitle")}</h2>
            {(["A", "B"] as const).map((side) => (
              <button
                key={side}
                className="secondary card-choice"
                onClick={() => game.send({ type: "SELECT_CARD_SIDE", side })}
              >
                {card.sides[side].leftLabel} ↔ {card.sides[side].rightLabel}
              </button>
            ))}
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {phase === "prepareClue" && psychicView && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2>{t("psychicTitle")}</h2>
            <div className="card-ends">
              <span>{psychicView.spectrum.leftLabel}</span>
              <span>{psychicView.spectrum.rightLabel}</span>
            </div>
            <SpectrumBar
              leftLabel={psychicView.spectrum.leftLabel}
              rightLabel={psychicView.spectrum.rightLabel}
              position={null}
              targetCenter={psychicView.targetCenter}
              targetWidth={psychicView.targetWidth}
              showLabels={false}
              tall
            />
            <p>{t("psychicHelp")}</p>
            <p>{t("confirmClueFinal")}</p>
            <button onClick={() => game.send({ type: "CONFIRM_CLUE" })}>
              {t("confirmClue")}
            </button>
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {(phase === "handoverTeam" || phase === "teamGuessing") && teamView && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2>{t("guessingTitle")}</h2>
            <div className="card-ends">
              <span>{teamView.spectrum.leftLabel}</span>
              <span>{teamView.spectrum.rightLabel}</span>
            </div>
            <SpectrumBar
              leftLabel={teamView.spectrum.leftLabel}
              rightLabel={teamView.spectrum.rightLabel}
              position={teamView.guessingPosition}
              interactive={phase === "teamGuessing"}
              showLabels={false}
              tall
              onChange={(position) =>
                game.send({ type: "UPDATE_TEAM_GUESS", position })
              }
            />
            <p>{t("guessingHelp")}</p>
            <p>{t("confirmGuessFinal")}</p>
            <button
              disabled={
                phase !== "teamGuessing" || teamView.guessingPosition === null
              }
              onClick={() => game.send({ type: "CONFIRM_TEAM_GUESS" })}
            >
              {t("confirmGuess")}
            </button>
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {phase === "handoverTeam" && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <section className="panel stack modal-dialog">
            <h1>{t("handoverTeamTitle")}</h1>
            <button onClick={() => game.send({ type: "CONFIRM_HANDOVER" })}>
              {t("continue")}
            </button>
          </section>
        </div>
      )}

      {(phase === "handoverOpponent" ||
        phase === "opponentGuessing" ||
        phase === "reveal") &&
        teamView && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2>{t("opponentTitle")}</h2>
            <div className="card-ends">
              <span>{teamView.spectrum.leftLabel}</span>
              <span>{teamView.spectrum.rightLabel}</span>
            </div>
            <SpectrumBar
              leftLabel={teamView.spectrum.leftLabel}
              rightLabel={teamView.spectrum.rightLabel}
              position={teamView.guessingPosition}
              showLabels={false}
              tall
            />
            <div className="row">
              <button
                className={`secondary choice direction-choice${context.currentRound?.opponentDirection === "LEFT" ? " selected" : ""}`}
                disabled={phase !== "opponentGuessing"}
                onClick={() =>
                  game.send({ type: "SELECT_DIRECTION", direction: "LEFT" })
                }
              >
                {t("left")}
              </button>
              <button
                className={`secondary choice direction-choice${context.currentRound?.opponentDirection === "RIGHT" ? " selected" : ""}`}
                disabled={phase !== "opponentGuessing"}
                onClick={() =>
                  game.send({ type: "SELECT_DIRECTION", direction: "RIGHT" })
                }
              >
                {t("right")}
              </button>
            </div>
            <button
              disabled={
                phase !== "opponentGuessing" ||
                !context.currentRound?.opponentDirection
              }
              onClick={() => game.send({ type: "CONFIRM_DIRECTION" })}
            >
              {t("confirmDirection")}
            </button>
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {phase === "handoverOpponent" && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <section className="panel stack modal-dialog">
            <h1>{t("handoverOpponentTitle")}</h1>
            <button onClick={() => game.send({ type: "CONFIRM_HANDOVER" })}>
              {t("continue")}
            </button>
          </section>
        </div>
      )}

      {phase === "reveal" && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <section className="panel stack modal-dialog">
            <h1>{t("revealTitle")}</h1>
            <button onClick={() => game.send({ type: "REVEAL_TARGET" })}>
              {t("revealAction")}
            </button>
          </section>
        </div>
      )}

      {phase === "roundComplete" && teamView && context.currentRound && (
        <div className="start-screen stack">
          <BrandHeader />
          <TeamScores teams={context.teams} activeTeamId={context.activeTeamId} />
          <section className="panel stack">
            <h2>{t("scoringTitle")}</h2>
            <div className="card-ends">
              <span>{teamView.spectrum.leftLabel}</span>
              <span>{teamView.spectrum.rightLabel}</span>
            </div>
            <SpectrumBar
              leftLabel={teamView.spectrum.leftLabel}
              rightLabel={teamView.spectrum.rightLabel}
              position={teamView.guessingPosition}
              targetCenter={context.currentRound.targetCenter ?? undefined}
              targetWidth={context.currentRound.targetWidth}
              showLabels={false}
              tall
            />
            <p className="round-score">
              {t("activeScored", {
                team: activeTeam.name,
                points:
                  context.currentRound.activeTeamPoints ??
                  preview?.activeTeamPoints ??
                  0,
              })}
            </p>
            <p className="round-score">
              {t("opponentScored", {
                team: opposingTeam.name,
                points:
                  context.currentRound.opposingTeamPoints ??
                  preview?.opposingTeamPoints ??
                  0,
              })}
            </p>
            {shouldCatchUp(
              context.currentRound.activeTeamPoints ?? 0,
              activeTeam.score,
              opposingTeam.score,
              context.gameMode,
            ) && <p>{t("catchUp", { team: activeTeam.name })}</p>}
            {context.gameMode === "SUDDEN_DEATH" && !context.winnerTeamId && (
              <p className="muted">{t("suddenDeathStart")}</p>
            )}
            <button
              className="round-action"
              onClick={() => game.send({ type: "NEXT_ROUND" })}
            >
              {t("nextRound")}
            </button>
          </section>
          <GameMenuButtons
            onPause={() => game.send({ type: "PAUSE" })}
            onQuit={() => setQuitOpen(true)}
          />
        </div>
      )}

      {phase === "finished" && (
        <section className="panel stack">
          <h1>{t("finishedTitle")}</h1>
          <p>
            {t("winner", {
              team: getTeam(context.teams, context.winnerTeamId ?? context.teams[0].id)
                .name,
            })}
          </p>
          <Scoreboard context={context} />
          <button
            onClick={() => {
              setTeamNames(["", ""]);
              void game.startFresh();
            }}
          >
            {t("playAgain")}
          </button>
        </section>
      )}

      {inGame &&
        phase !== "finished" &&
        phase !== "handoverPsychic" &&
        phase !== "chooseCardSide" &&
        phase !== "prepareClue" &&
        phase !== "handoverTeam" &&
        phase !== "teamGuessing" &&
        phase !== "handoverOpponent" &&
        phase !== "opponentGuessing" &&
        phase !== "reveal" &&
        phase !== "roundComplete" && (
        <footer className="row">
          {phase !== "paused" && (
            <button className="secondary" onClick={() => game.send({ type: "PAUSE" })}>
              {t("pause")}
            </button>
          )}
          <button className="danger" onClick={() => setQuitOpen(true)}>
            {t("quit")}
          </button>
        </footer>
      )}

      {quitOpen && (
        <section className="panel stack">
          <p>{t("quitConfirm")}</p>
          <button
            className="danger"
            onClick={() => {
              setQuitOpen(false);
              setTeamNames(["", ""]);
              void game.startFresh();
            }}
          >
            {t("confirmQuit")}
          </button>
          <button className="secondary" onClick={() => setQuitOpen(false)}>
            {t("cancel")}
          </button>
        </section>
      )}
    </main>
  );
}

function GameMenuButtons({
  onPause,
  onQuit,
}: {
  onPause: () => void;
  onQuit: () => void;
}) {
  return (
    <div className="row">
      <button className="secondary" onClick={onPause}>
        {t("pause")}
      </button>
      <button className="secondary" onClick={onQuit}>
        {t("quitGame")}
      </button>
    </div>
  );
}
