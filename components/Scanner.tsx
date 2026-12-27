"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DigitalLink } from "@/lib/gs1/digitalLink";
import { scanTarget } from "@/lib/scan/target";

type Problem = "denied" | "no-camera" | "failed";

const PROBLEMS: Record<Problem, string> = {
  denied:
    "Die Kamera ist nicht freigegeben. Erlaube sie in den Einstellungen des Browsers oder tippe die Nummer unter dem Strichcode ein.",
  "no-camera": "Es wurde keine Kamera gefunden. Tippe die Nummer unter dem Strichcode ein.",
  failed: "Der Scanner startet nicht. Tippe die Nummer unter dem Strichcode ein.",
};

const SCAN_INTERVAL_MS = 150;

/** Loaded on the first scan. The WASM file comes from public/, not from a CDN. */
async function createDetector() {
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) =>
        path.endsWith(".wasm") ? `/${path}` : prefix + path,
    },
  });
  return new BarcodeDetector({ formats: ["ean_13", "ean_8", "qr_code"] });
}

export function Scanner({ demo }: { demo: DigitalLink | null }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-[3.75rem] rounded-full bg-deep px-8 text-xl font-semibold text-white transition-transform duration-200 hover:scale-105 active:scale-[0.97]"
      >
        Produkt scannen
      </button>
      {open && <ScannerDialog demo={demo} onClose={close} />}
    </>
  );
}

function ScannerDialog({ demo, onClose }: { demo: DigitalLink | null; onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<Problem>();
  const [unknownCode, setUnknownCode] = useState(false);

  useEffect(() => {
    const element = video.current;
    const modal = dialog.current;
    if (!element || !modal) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    modal.showModal();

    async function start(target: HTMLVideoElement) {
      if (!navigator.mediaDevices?.getUserMedia) return setProblem("no-camera");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (error) {
        const name = error instanceof DOMException ? error.name : "";
        if (!stopped) {
          setProblem(
            name === "NotAllowedError" ? "denied" : name === "NotFoundError" ? "no-camera" : "failed",
          );
        }
        return;
      }
      // The dialog may have been closed while the browser asked for permission.
      if (stopped) return stream.getTracks().forEach((track) => track.stop());
      target.srcObject = stream;
      try {
        const [detector] = await Promise.all([createDetector(), target.play()]);
        const scan = async () => {
          if (stopped) return;
          if (target.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const codes = await detector.detect(target);
            if (stopped) return;
            for (const { rawValue } of codes) {
              const path = scanTarget(rawValue, demo);
              if (path) {
                navigator.vibrate?.(60);
                onClose();
                router.push(path);
                return;
              }
            }
            if (codes.length > 0) setUnknownCode(true);
          }
          timer = setTimeout(() => void scan().catch(fail), SCAN_INTERVAL_MS);
        };
        await scan();
      } catch {
        fail();
      }
    }
    function fail() {
      if (!stopped) setProblem("failed");
    }

    void start(element);
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      modal.close();
    };
  }, [demo, onClose, router]);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-label="Produkt scannen"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink text-white"
    >
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      <div className="relative flex h-full flex-col items-center justify-between gap-6 px-5 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <p
          role="status"
          className="max-w-[24em] rounded-2xl bg-ink/85 px-5 py-3 text-center font-semibold"
        >
          {problem
            ? PROBLEMS[problem]
            : unknownCode
              ? "Dieser Code enthält keine Produktnummer. Versuche den Strichcode auf der Verpackung."
              : "Halte den Strichcode oder QR-Code in den Rahmen."}
        </p>
        {!problem && (
          <div className="relative aspect-[8/5] w-full max-w-md overflow-hidden rounded-[28px] border-[5px] border-white">
            <i className="absolute inset-y-0 w-1 animate-beam bg-[#f0142a]" />
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-h-[3.75rem] rounded-full bg-white px-8 text-xl font-semibold text-ink"
        >
          {problem ? "Nummer eintippen" : "Abbrechen"}
        </button>
      </div>
    </dialog>
  );
}
