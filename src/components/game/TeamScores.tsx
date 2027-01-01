import { t } from "../../content/translations";
import type { Team, TeamId } from "../../game/models/GameState";

export function TeamScores({
  teams,
  activeTeamId,
}: {
  teams: [Team, Team];
  activeTeamId: TeamId;
}) {
  return (
    <section className="panel">
      <div className="team-scores">
        <div className="team-score">
          <strong
            className={`team-score-name${
              teams[0].id === activeTeamId ? " active" : ""
            }`}
            title={teams[0].name}
          >
            {teams[0].name}
          </strong>
          <span className="team-score-points">{teams[0].score}</span>
        </div>
        <div className="team-score-center">
          <span>{t("teamLabel")}</span>
          <span>{t("pointLabel")}</span>
        </div>
        <div className="team-score right">
          <strong
            className={`team-score-name${
              teams[1].id === activeTeamId ? " active" : ""
            }`}
            title={teams[1].name}
          >
            {teams[1].name}
          </strong>
          <span className="team-score-points">{teams[1].score}</span>
        </div>
      </div>
    </section>
  );
}
