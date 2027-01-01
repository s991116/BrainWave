import { targetBands, targetFrameSegments } from "../../game/engine/scoring";
import { SPECTRUM_TICK_COUNT } from "../../game/models/GameState";

interface SpectrumBarProps {
  leftLabel: string;
  rightLabel: string;
  position: number | null;
  interactive?: boolean;
  targetCenter?: number;
  targetWidth?: number;
  showLabels?: boolean;
  tall?: boolean;
  onChange?: (position: number) => void;
}

const TICK_COUNT = SPECTRUM_TICK_COUNT;

function toPercent(value: number) {
  return `${Math.min(100, Math.max(0, value))}%`;
}

export function SpectrumBar({
  leftLabel,
  rightLabel,
  position,
  interactive = false,
  targetCenter,
  targetWidth,
  showLabels = true,
  tall = false,
  onChange,
}: SpectrumBarProps) {
  const frameSegments =
    targetCenter !== undefined && targetWidth !== undefined
      ? targetFrameSegments(targetCenter, targetWidth)
      : [];
  const updateFromPointer = (clientX: number, element: HTMLDivElement) => {
    const rect = element.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    onChange?.(Math.min(100, Math.max(0, ratio * 100)));
  };

  return (
    <div className="stack">
      {showLabels && (
        <div className="spectrum-labels">
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      )}
      <div
        className={`spectrum${tall ? " spectrum-tall" : ""}`}
        onPointerDown={(event) => {
          if (!interactive) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          updateFromPointer(event.clientX, event.currentTarget);
        }}
        onPointerMove={(event) => {
          if (!interactive || !event.currentTarget.hasPointerCapture(event.pointerId)) {
            return;
          }
          updateFromPointer(event.clientX, event.currentTarget);
        }}
      >
        {Array.from({ length: TICK_COUNT }, (_, index) => (
          <div
            key={`tick-${index}`}
            className="spectrum-tick"
            style={{
              left: `calc(${index} * (100% - var(--spectrum-border)) / ${TICK_COUNT - 1})`,
            }}
          />
        ))}
        {targetCenter !== undefined &&
          targetWidth !== undefined &&
          targetBands(targetCenter, targetWidth).map((band) => (
            <div
              key={`${band.points}-${band.start}-${band.end}`}
              className="band"
              style={{
                left: toPercent(band.start),
                width: `${band.end - band.start}%`,
                background:
                  band.points === 4
                    ? "var(--band-4)"
                    : band.points === 3
                      ? "var(--band-3)"
                      : "var(--band-2)",
              }}
            />
          ))}
        {frameSegments.map((segment) => (
          <div
            key={`frame-${segment.start}-${segment.end}`}
            className="target-frame"
            style={{
              left: toPercent(segment.start),
              width: `${segment.end - segment.start}%`,
            }}
          />
        ))}
        {position !== null && (
          <div className="marker" style={{ left: toPercent(position) }} />
        )}
      </div>
    </div>
  );
}
