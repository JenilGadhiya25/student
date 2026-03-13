import { useMemo } from 'react';
import { createQrCode } from '../utils/qrcode';

export default function QrCode({ value, size = 120, ecc = 'M', fg = '#111827', bg = '#ffffff' }) {
  const qr = useMemo(() => createQrCode(value, { ecc }), [value, ecc]);
  const cells = qr.size;
  const quiet = 4;
  const view = cells + quiet * 2;
  const scale = size / view;

  const rects = [];
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      if (!qr.isDark(r, c)) continue;
      rects.push(
        <rect
          key={`${r}-${c}`}
          x={(c + quiet) * scale}
          y={(r + quiet) * scale}
          width={scale}
          height={scale}
          fill={fg}
          shapeRendering="crispEdges"
        />
      );
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="QR code"
    >
      <rect x="0" y="0" width={size} height={size} fill={bg} />
      {rects}
    </svg>
  );
}

