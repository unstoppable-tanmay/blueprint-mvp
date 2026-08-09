"use client";

import { Dock } from "@/components/dock/dock";
import { ZoomControls } from "@/components/dock/zoom-controls";
import { Viewport } from "@/components/viewport/viewport";
import { Application, extend } from "@pixi/react";
import * as PIXI from "pixi.js";
import { useRef } from "react";
import { useDockStore } from "@/store/use-dock-store";
import { useCanvasStore } from "@/store/use-canvas-store";
import { SceneRenderer } from "@/components/canvas/scene-renderer";
import { TopHeader } from "@/components/layout/top-header";

extend({ Graphics: PIXI.Graphics, Container: PIXI.Container, Text: PIXI.Text });

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useDockStore((state) => state.dragging);
  const clearSelection = useCanvasStore((state) => state.clearSelection);

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50 overflow-hidden text-gray-900">
      <TopHeader />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Main Canvas Area */}
        <main 
          ref={containerRef}
          className={`flex-1 relative overflow-hidden bg-gray-50 ${dragging ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
        >
          {/* Dot Grid Background (CSS fallback) */}
          <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #cbd5e1 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
          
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
              <SceneRenderer />
            </Viewport>
          </Application>

          <Dock />
          <ZoomControls />
        </main>
      </div>
    </div>
  );
}
