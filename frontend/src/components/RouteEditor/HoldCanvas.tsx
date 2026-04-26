import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import type { HoldType } from '@/types';
import { HOLD_TYPE_COLORS } from '@/types';
import type { EditableHoldT } from './useEditorState';

const TAP_THRESHOLD_PX = 6;
const LONG_PRESS_MS = 500;

export interface HoldCanvasProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  holds: EditableHoldT[];
  selectedUid: string | null;
  activeType: HoldType;
  readOnly?: boolean;
  onAdd: (hold: { type: HoldType; x_norm: number; y_norm: number; radius_norm: number }) => void;
  onMove: (uid: string, x: number, y: number) => void;
  onResize: (uid: string, r: number) => void;
  onSelect: (uid: string | null) => void;
  onLongPress?: (uid: string) => void;
}

export function HoldCanvas(props: HoldCanvasProps) {
  const {
    imageUrl,
    imageWidth,
    imageHeight,
    holds,
    selectedUid,
    activeType,
    readOnly,
    onAdd,
    onMove,
    onResize,
    onSelect,
    onLongPress,
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      setBoxSize({ w: rect.width, h: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useMemo(() => {
    if (!boxSize.w || !boxSize.h || !imageWidth || !imageHeight) {
      return { w: 0, h: 0, x: 0, y: 0, scale: 1 };
    }
    const scale = Math.min(boxSize.w / imageWidth, boxSize.h / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    const x = (boxSize.w - w) / 2;
    const y = (boxSize.h - h) / 2;
    return { w, h, x, y, scale };
  }, [boxSize, imageWidth, imageHeight]);

  const minDim = Math.min(imageWidth, imageHeight);
  const minRadiusPx = 16;
  const defaultRadiusNorm = Math.max(0.04, minRadiusPx / fit.scale / minDim || 0.04);

  // Pointer state
  const dragRef = useRef<{
    pointerId: number;
    mode: 'pan' | 'add' | 'move' | 'resize';
    uid?: string;
    startX: number;
    startY: number;
    moved: boolean;
    longPressTimer?: number;
    initial?: { x: number; y: number; r: number };
  } | null>(null);

  function clientToImage(clientX: number, clientY: number) {
    const rect = containerRef.current!.getBoundingClientRect();
    const localX = clientX - rect.left - fit.x;
    const localY = clientY - rect.top - fit.y;
    return {
      x: Math.min(Math.max(localX / fit.w, 0), 1),
      y: Math.min(Math.max(localY / fit.h, 0), 1),
    };
  }

  function findHoldAt(x: number, y: number): EditableHoldT | null {
    // last drawn first
    for (let i = holds.length - 1; i >= 0; i--) {
      const h = holds[i];
      const dx = (h.x_norm - x) * imageWidth;
      const dy = (h.y_norm - y) * imageHeight;
      const radPx = h.radius_norm * minDim;
      const hitPx = Math.max(radPx, 18); // forgiving touch
      if (dx * dx + dy * dy <= hitPx * hitPx) return h;
    }
    return null;
  }

  function handlePointerDown(e: RPointerEvent<HTMLDivElement>) {
    if (readOnly) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    (e.target as Element).setPointerCapture(e.pointerId);

    const { x, y } = clientToImage(e.clientX, e.clientY);
    const hit = findHoldAt(x, y);

    // Resize handle? Check if pointer is on the right edge of selected hold
    if (selectedUid) {
      const sel = holds.find((h) => h.uid === selectedUid);
      if (sel) {
        const cx = sel.x_norm * imageWidth;
        const cy = sel.y_norm * imageHeight;
        const radPx = sel.radius_norm * minDim;
        const handleX = cx + radPx;
        const px = x * imageWidth;
        const py = y * imageHeight;
        const dist = Math.hypot(px - handleX, py - cy);
        if (dist < 18) {
          dragRef.current = {
            pointerId: e.pointerId,
            mode: 'resize',
            uid: sel.uid,
            startX: x,
            startY: y,
            moved: false,
            initial: { x: sel.x_norm, y: sel.y_norm, r: sel.radius_norm },
          };
          return;
        }
      }
    }

    if (hit) {
      onSelect(hit.uid);
      dragRef.current = {
        pointerId: e.pointerId,
        mode: 'move',
        uid: hit.uid,
        startX: x,
        startY: y,
        moved: false,
        initial: { x: hit.x_norm, y: hit.y_norm, r: hit.radius_norm },
        longPressTimer: window.setTimeout(() => {
          if (dragRef.current && !dragRef.current.moved) {
            onLongPress?.(hit.uid);
          }
        }, LONG_PRESS_MS),
      };
    } else {
      dragRef.current = {
        pointerId: e.pointerId,
        mode: 'add',
        startX: x,
        startY: y,
        moved: false,
      };
      onSelect(null);
    }
  }

  function handlePointerMove(e: RPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const { x, y } = clientToImage(e.clientX, e.clientY);
    const dxPx = (x - drag.startX) * fit.w;
    const dyPx = (y - drag.startY) * fit.h;
    const dist = Math.hypot(dxPx, dyPx);
    if (dist > TAP_THRESHOLD_PX) {
      drag.moved = true;
      if (drag.longPressTimer) {
        clearTimeout(drag.longPressTimer);
        drag.longPressTimer = undefined;
      }
    }
    if (!drag.moved) return;

    if (drag.mode === 'move' && drag.uid && drag.initial) {
      const nx = Math.min(Math.max(drag.initial.x + (x - drag.startX), 0), 1);
      const ny = Math.min(Math.max(drag.initial.y + (y - drag.startY), 0), 1);
      onMove(drag.uid, nx, ny);
    } else if (drag.mode === 'resize' && drag.uid && drag.initial) {
      const cxPx = drag.initial.x * imageWidth;
      const cyPx = drag.initial.y * imageHeight;
      const px = x * imageWidth;
      const py = y * imageHeight;
      const dxR = px - cxPx;
      const dyR = py - cyPx;
      const newRadiusPx = Math.max(Math.hypot(dxR, dyR), 6);
      const newRNorm = Math.min(Math.max(newRadiusPx / minDim, 0.005), 0.3);
      onResize(drag.uid, newRNorm);
    }
  }

  function handlePointerUp(e: RPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.longPressTimer) clearTimeout(drag.longPressTimer);

    if (!drag.moved && drag.mode === 'add') {
      onAdd({
        type: activeType,
        x_norm: drag.startX,
        y_norm: drag.startY,
        radius_norm: defaultRadiusNorm,
      });
    }
    dragRef.current = null;
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black overflow-hidden select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {fit.w > 0 && (
        <>
          <img
            src={imageUrl}
            alt=""
            draggable={false}
            className="absolute pointer-events-none"
            style={{
              left: fit.x,
              top: fit.y,
              width: fit.w,
              height: fit.h,
            }}
          />
          <svg
            className="absolute pointer-events-none"
            style={{ left: fit.x, top: fit.y, width: fit.w, height: fit.h }}
            viewBox={`0 0 ${imageWidth} ${imageHeight}`}
            preserveAspectRatio="xMidYMid meet"
          >
            {holds.map((h) => {
              const cx = h.x_norm * imageWidth;
              const cy = h.y_norm * imageHeight;
              const r = h.radius_norm * minDim;
              const color = HOLD_TYPE_COLORS[h.type];
              const isSelected = selectedUid === h.uid;
              const stroke = Math.max(r * 0.18, 4);
              return (
                <g key={h.uid}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    opacity={0.95}
                  />
                  {isSelected && (
                    <>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r + stroke}
                        fill="none"
                        stroke="#7C5CFF"
                        strokeWidth={stroke * 0.6}
                        strokeDasharray={`${stroke * 1.5} ${stroke}`}
                        opacity={0.9}
                      />
                      <circle cx={cx + r} cy={cy} r={stroke * 1.6} fill="#7C5CFF" />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </>
      )}
    </div>
  );
}
