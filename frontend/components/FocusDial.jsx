"use client";
// Lab 7: useRef to read the dial's DOM element; Lab 5: mouse/keyboard event handling.
import { useRef } from "react";
export default function FocusDial({ value, onChange }) {
  const origin = useRef({ y: 0, value: 0 });
  const adjust = (v) => onChange(Math.round(Math.max(0, Math.min(100, v))));
  return (
    <div className="focus-unit">
      <div
        className="dial"
        role="slider"
        tabIndex={0}
        aria-label="Display focus"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = { y: e.clientY, value };
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            adjust(origin.current.value + (origin.current.y - e.clientY) * 1.25);
        }}
        onKeyDown={(e) => {
          const changes = {
            ArrowUp: value + 1,
            ArrowRight: value + 1,
            ArrowDown: value - 1,
            ArrowLeft: value - 1,
            Home: 0,
            End: 100,
          };
          if (e.key in changes) {
            e.preventDefault();
            adjust(changes[e.key]);
          }
        }}
      >
        <i style={{ transform: "rotate(" + (-135 + value * 2.7) + "deg)" }} />
      </div>
      <span>
        Display focus
        <br />
        <small>{value}% · drag vertically</small>
      </span>
    </div>
  );
}
