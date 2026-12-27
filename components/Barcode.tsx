import { encodeEan } from "@/lib/barcode/encode";

/** The real bar pattern of the number, on a white label. With `scanning` a red beam moves over it. */
export function Barcode({
  ean,
  scanning = false,
  className = "",
}: {
  ean: string;
  scanning?: boolean;
  className?: string;
}) {
  const bits = encodeEan(ean);
  if (!bits) return null;
  const bars = [...bits.matchAll(/1+/g)]
    .map(({ index, 0: run }) => `M${index} 0h${run.length}v40h-${run.length}z`)
    .join("");
  return (
    <div
      className={`relative overflow-hidden rounded-[20px] bg-white px-[18px] py-3.5 text-[#111] ring-[5px] ring-deep ${className}`}
    >
      <svg
        viewBox={`0 0 ${bits.length} 40`}
        preserveAspectRatio="none"
        className="size-full"
        aria-hidden="true"
      >
        <path d={bars} fill="currentColor" />
      </svg>
      {scanning && <i className="absolute inset-y-0 w-1 animate-beam bg-[#f0142a]" />}
    </div>
  );
}
