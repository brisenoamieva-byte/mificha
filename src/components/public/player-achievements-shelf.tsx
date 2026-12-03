import Link from "next/link";
import { Share2, Trophy } from "lucide-react";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import {
  clubCallDetailForPlayer,
  isClubCallAchievementKey,
} from "@/lib/club-call-insignia";
import { CRACKS_ACHIEVEMENT_KEY, CRACKS_FACT } from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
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

function shelfDescription(
  key: string,
  playerId: string | undefined,
  gph: PublicGphSummary | null,
) {
  if (key === CRACKS_ACHIEVEMENT_KEY) return CRACKS_FACT;
  if (key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    return gphDiagnosisDetail(gph) ?? "Completado";
  }
  if (isClubCallAchievementKey(key)) {
    return clubCallDetailForPlayer(playerId, key) ?? "Convocatoria";
  }
  return undefined;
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
        Toca una para compartirla.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {achievements.map((achievement) => (
          <Link
            key={`${achievement.achievement_key}-${achievement.unlocked_at}`}
            href={buildAchievementShareUrl(slug, achievement.achievement_key)}
            className="group block rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <AchievementBadge
              achievementKey={achievement.achievement_key}
              description={shelfDescription(
                achievement.achievement_key,
                playerId,
                gph,
              )}
              compact
              className="group-hover:ring-2 group-hover:ring-amber-200"
            />
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 opacity-0 transition group-hover:opacity-100">
              <Share2 className="h-3 w-3" />
              Compartir
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
