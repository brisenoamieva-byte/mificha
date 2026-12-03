import { GPH_DIAGNOSIS_MEDAL_SRC } from "@/lib/gph-diagnosis-insignia";
import { cn } from "@/lib/utils";

export function GphDiagnosisMedal({
  size = 72,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={GPH_DIAGNOSIS_MEDAL_SRC}
      alt="Insignia Diagnóstico GPH"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
