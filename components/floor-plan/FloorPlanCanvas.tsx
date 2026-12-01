"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Room } from "@/types";
import { ROOM_TYPE_COLORS } from "@/lib/utils";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FloorPlanCanvasProps {
  rooms: Room[];
  rects: Record<string, Rect>;
  editable: boolean;
  onRectChange: (id: string, rect: Rect) => void;
}

const MIN_W = 1; // metres
const MIN_H = 1;
const GAP = 0.2; // metres between auto-placed rooms

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const snap = (value: number) => Math.round(value * 10) / 10;

/**
 * Renders the rooms of a floor as coloured blocks on a metric grid and
 * (in edit mode) lets the user drag them around and resize them with the
 * bottom-right handle. Coordinates are metres, origin = top-left.
 */
export function FloorPlanCanvas({
  rooms,
  rects,
  editable,
  onRectChange,
}: FloorPlanCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ppm, setPpm] = useState(48); // pixels per metre

  const interaction = useRef<{
    id: string;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    orig: Rect;
  } | null>(null);

  // Fit the plan horizontally: px/m = container width / plan width.
  const bounds = rooms.reduce(
    (acc, room) => {
      const rect = rects[room.id];
      if (!rect) return acc;
      return {
        maxX: Math.max(acc.maxX, rect.x + rect.w),
        maxY: Math.max(acc.maxY, rect.y + rect.h),
      };
    },
    { maxX: 10, maxY: 8 },
  );

  useLayoutEffect(() => {
    const measure = () => {
      const el = containerRef.current;
      if (!el) return;
      const available = el.clientWidth - 48; // padding
      const next = clamp(available / (bounds.maxX + 0.5), 26, 72);
      setPpm(next);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [bounds.maxX]);

  const applyDelta = useCallback(
    (clientX: number, clientY: number) => {
      const current = interaction.current;
      if (!current) return;
      const dx = snap((clientX - current.startX) / ppm);
      const dy = snap((clientY - current.startY) / ppm);

      if (current.mode === "move") {
        onRectChange(current.id, {
          ...current.orig,
          x: Math.max(0, current.orig.x + dx),
          y: Math.max(0, current.orig.y + dy),
        });
      } else {
        onRectChange(current.id, {
          ...current.orig,
          w: Math.max(MIN_W, snap(current.orig.w + dx)),
          h: Math.max(MIN_H, snap(current.orig.h + dy)),
        });
      }
    },
    [onRectChange, ppm],
  );

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      if (interaction.current) {
        event.preventDefault();
        applyDelta(event.clientX, event.clientY);
      }
    };
    const onUp = () => {
      interaction.current = null;
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [applyDelta]);

  const startInteraction = (
    event: React.MouseEvent,
    room: Room,
    mode: "move" | "resize",
  ) => {
    if (!editable) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = rects[room.id];
    if (!rect) return;
    interaction.current = {
      id: room.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      orig: { ...rect },
    };
    document.body.style.userSelect = "none";
  };

  const canvasWidth = Math.max((bounds.maxX + 1) * ppm, 320);
  const canvasHeight = Math.max((bounds.maxY + 1) * ppm, 280);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-auto rounded-xl bg-slate-50 p-6 ring-1 ring-gray-200 ${
        editable ? "cursor-default" : ""
      }`}
    >
      <div
        className="relative"
        style={{
          width: canvasWidth,
          height: canvasHeight,
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)",
          backgroundSize: `${ppm}px ${ppm}px`,
          backgroundColor: "#f8fafc",
          border: "2px solid #334155",
          borderRadius: 4,
        }}
      >
        {rooms.map((room) => {
          const rect = rects[room.id];
          if (!rect) return null;
          const color = ROOM_TYPE_COLORS[room.room_type] ?? "#94a3b8";
          const widthPx = rect.w * ppm;
          const heightPx = rect.h * ppm;
          const showMeta = widthPx > 96 && heightPx > 54;
          const showDims = widthPx > 130 && heightPx > 76;

          return (
            <div
              key={room.id}
              onMouseDown={(event) => startInteraction(event, room, "move")}
              title={
                editable
                  ? `${room.room_name} — drag to move`
                  : room.room_name
              }
              className={`absolute overflow-hidden rounded-md border-2 border-white/80 shadow-md transition-shadow ${
                editable ? "cursor-move hover:shadow-lg" : ""
              }`}
              style={{
                left: rect.x * ppm,
                top: rect.y * ppm,
                width: widthPx,
                height: heightPx,
                backgroundColor: color,
                opacity: 0.92,
              }}
            >
              <div className="flex h-full flex-col justify-center gap-0.5 px-2.5 py-1.5 text-white drop-shadow-sm">
                <p className="truncate text-[13px] font-semibold leading-tight">
                  {room.room_name}
                </p>
                {showMeta ? (
                  <p className="truncate text-[11px] leading-tight opacity-90">
                    {room.room_type}
                  </p>
                ) : null}
                {showDims ? (
                  <p className="truncate text-[11px] leading-tight opacity-80">
                    {rect.w} × {rect.h} m · {room.room_area} m²
                  </p>
                ) : null}
              </div>

              {editable ? (
                <span
                  onMouseDown={(event) =>
                    startInteraction(event, room, "resize")
                  }
                  title="Drag to resize"
                  className="absolute bottom-0 right-0 h-3.5 w-3.5 cursor-nwse-resize rounded-tl-md bg-white/85 shadow-inner"
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Resolves display rectangles: stored layout when present, otherwise a
 * horizontal strip placed to the right of the existing plan.
 */
export function resolveRects(rooms: Room[]): Record<string, Rect> {
  const rects: Record<string, Rect> = {};
  let cursorX = 0;

  const withLayout = rooms.filter(
    (room) => Number(room.layout_width) > 0 && Number(room.layout_height) > 0,
  );
  const withoutLayout = rooms.filter(
    (room) => !(Number(room.layout_width) > 0 && Number(room.layout_height) > 0),
  );

  for (const room of withLayout) {
    rects[room.id] = {
      x: Number(room.layout_x),
      y: Number(room.layout_y),
      w: Number(room.layout_width),
      h: Number(room.layout_height),
    };
    cursorX = Math.max(cursorX, Number(room.layout_x) + Number(room.layout_width));
  }

  cursorX += GAP;
  for (const room of withoutLayout) {
    const w = Math.max(MIN_W, Number(room.length) || 3);
    const h = Math.max(MIN_H, Number(room.width) || 3);
    rects[room.id] = { x: snap(cursorX), y: 0, w: snap(w), h: snap(h) };
    cursorX += w + GAP;
  }

  return rects;
}

/** Simple shelf layout used by the "Auto-arrange" action. */
export function autoArrange(rooms: Room[]): Record<string, Rect> {
  const rects: Record<string, Rect> = {};
  const rowWidth = 12; // metres per shelf
  let x = GAP;
  let y = GAP;
  let rowHeight = 0;

  for (const room of rooms) {
    const w = Math.max(MIN_W, Number(room.length) || 3);
    const h = Math.max(MIN_H, Number(room.width) || 3);
    if (x + w > rowWidth + GAP) {
      x = GAP;
      y += rowHeight + GAP;
      rowHeight = 0;
    }
    rects[room.id] = { x: snap(x), y: snap(y), w: snap(w), h: snap(h) };
    x += w + GAP;
    rowHeight = Math.max(rowHeight, h);
  }
  return rects;
}
