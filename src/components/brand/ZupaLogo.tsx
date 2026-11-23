import { cn } from "@/lib/utils";
import { APP_NAME } from "@/shared/config/brand";

type ZupaLogoSize = "xs" | "sm" | "md" | "lg";

const sizeClasses: Record<ZupaLogoSize, string> = {
  xs: "h-7 px-2 text-[11px] rounded-md",
  sm: "h-9 px-3 text-sm rounded-lg",
  md: "h-11 px-4 text-lg rounded-xl",
  lg: "h-14 px-5 text-2xl rounded-xl",
};

const markSizeClasses: Record<ZupaLogoSize, string> = {
  xs: "h-7 w-7 text-xs rounded-md",
  sm: "h-9 w-9 text-sm rounded-lg",
  md: "h-11 w-11 text-lg rounded-xl",
  lg: "h-14 w-14 text-2xl rounded-xl",
};

interface ZupaLogoProps {
  size?: ZupaLogoSize;
  /** `full` = wordmark completo; `mark` = isotipo cuadrado con la "Z". */
  variant?: "full" | "mark";
  className?: string;
}

/** Logotipo oficial ZÜPA: wordmark lima sobre azul noche. */
export function ZupaLogo({ size = "md", variant = "full", className }: ZupaLogoProps) {
  const isMark = variant === "mark";
  return (
    <span
      role="img"
      aria-label={APP_NAME}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center bg-brand-navy font-sans font-bold leading-none tracking-tight text-brand-lime shadow-md",
        isMark ? markSizeClasses[size] : sizeClasses[size],
        className,
      )}
    >
      <span aria-hidden="true">{isMark ? "Z" : APP_NAME}</span>
    </span>
  );
}
