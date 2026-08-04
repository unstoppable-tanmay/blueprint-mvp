"use client";

import { Dock } from "@/components/dock/dock";
import { ZoomControls } from "@/components/dock/zoom-controls";
import { Viewport } from "@/components/viewport/viewport";
import { Grid } from "@/components/viewport/grid";
import { Application, extend } from "@pixi/react";
import * as PIXI from "pixi.js";
import { useRef } from "react";
import { useDockStore } from "@/store/use-dock-store";
import { useCanvasStore } from "@/store/use-canvas-store";
import { SceneRenderer } from "@/components/canvas/scene-renderer";

extend({ Graphics: PIXI.Graphics, Container: PIXI.Container, Text: PIXI.Text });

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useDockStore((state) => state.dragging);
  const clearSelection = useCanvasStore((state) => state.clearSelection);

  return (
    <div
      ref={containerRef}
      style={{ width: "100vw", height: "100vh", overflow: "hidden" }}
      className={dragging ? "cursor-grab active:cursor-grabbing" : "cursor-default"}
    >
      <Application 
        resizeTo={containerRef} 
        backgroundAlpha={0}
        antialias={true}
        resolution={typeof window !== 'undefined' ? window.devicePixelRatio : 1}
        autoDensity={true}
      >
        <Viewport>
          {/* Background listener for deselection */}
          <pixiGraphics
            eventMode="static"
            onPointerDown={() => clearSelection()}
            draw={(g) => {
              if (!g || g.destroyed) return;
              g.clear();
              g.beginFill(0x000000, 0.001); // Almost transparent to catch events
              g.drawRect(-10000, -10000, 20000, 20000); // Massive background
              g.endFill();
            }}
          />
          <Grid />
          <SceneRenderer />
        </Viewport>
      </Application>

      <Dock />
      <ZoomControls />
    </div>
  );
}
