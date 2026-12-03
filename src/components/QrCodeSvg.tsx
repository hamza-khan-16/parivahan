import React from "react";

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 104 }) => {
  const gridSize = 15;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 5 && c < 5;
    const inTopRight = r < 5 && c >= gridSize - 5;
    const inBottomLeft = r >= gridSize - 5 && c < 5;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= gridSize - 5 ? r - (gridSize - 5) : r;
    const lc = c >= gridSize - 5 ? c - (gridSize - 5) : c;
    if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
    if (lr === 2 && lc === 2) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number; filled: boolean }> = [];
  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const finder = isFinderCell(r, c);
      if (finder !== null) {
        cells.push({ r, c, filled: finder });
      } else {
        const bit = ((hash >>> ((r * gridSize + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        cells.push({ r, c, filled: bit === 1 });
      }
    }
  }

  const cellSize = 100 / gridSize;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Verification QR code for ${value}`}
      className="bg-white p-1.5 border border-slate-200 rounded-md shrink-0"
    >
      <rect x="0" y="0" width="100" height="100" fill="#FFFFFF" />
      {cells
        .filter((cell) => cell.filled)
        .map((cell) => (
          <rect
            key={`${cell.r}-${cell.c}`}
            x={cell.c * cellSize}
            y={cell.r * cellSize}
            width={cellSize + 0.15}
            height={cellSize + 0.15}
            fill="#0F172A"
          />
        ))}
    </svg>
  );
};
