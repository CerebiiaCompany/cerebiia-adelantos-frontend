import { cn } from "@/lib/utils";

interface WaveLayerProps {
  className?: string;
  animationClass?: string;
}

function WaveLayer({
  className,
  animationClass = "animate-app-wave-drift",
}: WaveLayerProps) {
  return (
    <svg
      className={cn(
        "absolute bottom-0 left-0 block h-full w-[200%]",
        animationClass,
        className,
      )}
      viewBox="0 0 2880 280"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0,128 C360,48 720,208 1080,128 C1440,48 1800,208 2160,128 C2520,48 2880,208 2880,128 L2880,280 L0,280 Z"
      />
    </svg>
  );
}

export function AppAnimatedBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[hsl(240_25%_97%)]" />

      <div className="absolute inset-x-0 bottom-0 h-[40vh] min-h-[210px]">
        <WaveLayer
          className="text-primary/[0.035]"
          animationClass="animate-app-wave-drift-slow"
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[32vh] min-h-[170px]">
        <WaveLayer
          className="text-primary/[0.03]"
          animationClass="animate-app-wave-drift-medium"
        />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[24vh] min-h-[130px]">
        <WaveLayer
          className="text-primary/[0.03]"
          animationClass="animate-app-wave-drift-fast"
        />
      </div>

    </div>
  );
}
