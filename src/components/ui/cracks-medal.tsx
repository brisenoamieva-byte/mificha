import { CRACKS_MEDAL_SRC } from "@/lib/cracks-insignia";
import { cn } from "@/lib/utils";

export function CracksMedal({
  size = 72,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={CRACKS_MEDAL_SRC}
      alt="Insignia Cracks"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
