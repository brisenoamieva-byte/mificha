import Link from "next/link";
import { Share2, Trophy } from "lucide-react";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import {
  clubCallDetailForPlayer,
  clubCallFromAchievementKey,
  isClubCallAchievementKey,
} from "@/lib/club-call-insignia";
import { cracksCallout, CRACKS_ACHIEVEMENT_KEY } from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_FACT,
  gphDiagnosisDetail,
} from "@/lib/gph-diagnosis-insignia";
import type { PublicGphSummary } from "@/lib/gph-player-link";
import { buildAchievementShareUrl } from "@/lib/share-ficha";

import type { PublicPlayerAchievement } from "@/lib/public-player";

interface PlayerAchievementsShelfProps {
  slug: string;
  playerId?: string;
  achievements: PublicPlayerAchievement[];
  gph?: PublicGphSummary | null;
}

export function PlayerAchievementsShelf({
  slug,
  playerId,
  achievements,
  gph = null,
}: PlayerAchievementsShelfProps) {
  if (achievements.length === 0) {
    return null;
  }

  return (
    <section className="mt-6 rounded-xl border border-mf-border bg-white px-5 py-6 sm:px-6">
      <div className="flex items-center gap-2">
        <Trophy className="h-5 w-5 text-amber-500" />
        <h2 className="text-lg font-semibold text-mf-text">Insignias verificadas</h2>
      </div>
      <p className="mt-2 text-sm text-mf-text-secondary">
        Toca una insignia para compartir su tarjeta.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {achievements.map((achievement) => (
          <Link
            key={`${achievement.achievement_key}-${achievement.unlocked_at}`}
            href={buildAchievementShareUrl(slug, achievement.achievement_key)}
            className="group block rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <AchievementBadge
              achievementKey={achievement.achievement_key}
              description={
                achievement.achievement_key === CRACKS_ACHIEVEMENT_KEY
                  ? [
                      "Elegido por los visores para una etapa siguiente.",
                      cracksCallout(playerId),
                    ]
                      .filter(Boolean)
                      .join(" ")
                  : achievement.achievement_key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY
                    ? [GPH_DIAGNOSIS_FACT, gphDiagnosisDetail(gph)]
                        .filter(Boolean)
                        .join(" · ")
                    : isClubCallAchievementKey(achievement.achievement_key)
                      ? [
                          clubCallFromAchievementKey(achievement.achievement_key)
                            ?.fact,
                          clubCallDetailForPlayer(
                            playerId,
                            achievement.achievement_key,
                          ),
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : undefined
              }
              compact
              className="group-hover:ring-2 group-hover:ring-amber-200"
            />
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 opacity-0 transition group-hover:opacity-100">
              <Share2 className="h-3 w-3" />
              Compartir tarjeta
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
