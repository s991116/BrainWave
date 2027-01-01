import { t } from "../../content/translations";
import type { GameContext } from "../../game/models/GameState";

export function Scoreboard({ context }: { context: GameContext }) {
  return (
    <div className="stack">
      <div className="muted">
        {t("round")} {context.roundNumber}
        {context.gameMode === "SUDDEN_DEATH" ? " · Sudden death" : ""}
      </div>
      <div className="scoreboard">
        {context.teams.map((team) => (
          <div
            key={team.id}
            className={`score-card${team.id === context.activeTeamId ? " active" : ""}`}
          >
            <div className="muted">
              {team.id === context.activeTeamId ? t("activeTeam") : t("scores")}
            </div>
            <strong>{team.name}</strong>
            <div>{team.score}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
