import QRCode from "qrcode";

const QUIET_ZONE = 4; // empty modules that scanners need around the code

/** A QR code drawn as SVG. Rendered on the server, so browsers do not load the library. */
export function QrCode({ code, className }: { code: string; className: string }) {
  const { modules } = QRCode.create(code, { errorCorrectionLevel: "M" });
  const size = modules.size + QUIET_ZONE * 2;
  let path = "";
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) {
        path += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={`Cod QR pentru ${code}`}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={`bg-white ${className}`}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
