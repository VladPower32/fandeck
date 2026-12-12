"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

let scannerCount = 0;

/** Shows the rear camera and calls onScan once, with the first QR code it reads. */
export function QrScanner({ onScan }: { onScan: (code: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const reportScan = useEffectEvent(onScan);

  useEffect(() => {
    // html5-qrcode fills this element by id, so React must not own it.
    const target = document.createElement("div");
    target.id = `qr-scanner-${++scannerCount}`;
    containerRef.current?.append(target);

    let isFinished = false;
    let stopCamera = async () => {};

    async function start() {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } =
        await import("html5-qrcode");
      if (isFinished) return;

      const scanner = new Html5Qrcode(target.id, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      const started = scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.floor(Math.min(width, height) * 0.75);
            return { width: size, height: size };
          },
        },
        (code) => {
          if (isFinished) return;
          isFinished = true;
          reportScan(code);
        },
        undefined, // called for every frame without a code
      );
      // The camera can only be stopped after it has finished starting.
      stopCamera = async () => {
        await started;
        await scanner.stop();
      };
      await started;
    }

    start().catch(() => {
      if (!isFinished) setHasError(true);
    });

    return () => {
      isFinished = true;
      stopCamera()
        .catch(() => {}) // it never started
        .finally(() => target.remove());
    };
  }, []);

  if (hasError) {
    return (
      <p role="alert" className="text-sm text-danger">
        Camera nu a putut fi pornită. Permite accesul la cameră în browser sau
        scrie codul mai jos.
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      className="min-h-64 w-full glow-soft overflow-hidden rounded-inner bg-black"
    />
  );
}
