"use client";

import { Dock } from "@/components/dock/dock";
import { Viewport } from "@/components/viewport/viewport";
import { Application, extend } from "@pixi/react";
import * as PIXI from "pixi.js";
import { useRef } from "react";

extend({ Graphics: PIXI.Graphics });

import { useDockStore } from "@/store/use-dock-store";

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useDockStore((state) => state.dragging);

  return (
    <div
      ref={containerRef}
      style={{ width: "100vw", height: "100vh", overflow: "hidden" }}
      className={dragging ? "cursor-grab active:cursor-grabbing" : "cursor-default"}
    >
      <Application resizeTo={containerRef} backgroundAlpha={0}>
        <Viewport>
          <pixiGraphics
            draw={(g) => {
              if (!g || g.destroyed) return;
              g.clear();
              g.rect(100, 100, 200, 200);
              g.fill(0xff0000);
            }}
          />
        </Viewport>
      </Application>

      {/* Dock */}
      <Dock />
    </div>
  );
}
