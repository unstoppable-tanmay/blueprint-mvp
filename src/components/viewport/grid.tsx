import { useViewportStore } from "@/store/use-viewport-store";
import { useDockStore } from "@/store/use-dock-store";
import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js";

export function Grid() {
  const { viewport } = useViewportStore();
  const showGrid = useDockStore((state) => state.grid);
  const graphicsRef = useRef<PIXI.Graphics>(null);

  useEffect(() => {
    if (!viewport || !graphicsRef.current) return;
    const g = graphicsRef.current;

    const drawGrid = () => {
      if (g.destroyed) return;
      g.clear();
      if (!showGrid) return;

      const gridSize = 50;

      const left = viewport.left;
      const right = viewport.right;
      const top = viewport.top;
      const bottom = viewport.bottom;

      const startX = Math.floor(left / gridSize) * gridSize;
      const startY = Math.floor(top / gridSize) * gridSize;

      for (let x = startX; x <= right; x += gridSize) {
        g.moveTo(x, top);
        g.lineTo(x, bottom);
      }

      for (let y = startY; y <= bottom; y += gridSize) {
        g.moveTo(left, y);
        g.lineTo(right, y);
      }

      // In Pixi v8, we apply the stroke after defining the paths
      const strokeWidth = 1 / viewport.scale.x;
      g.stroke({ width: strokeWidth, color: 0xe5e7eb, alpha: 1 });
    };

    drawGrid();
    viewport.on("moved", drawGrid);
    
    // Also trigger on resize
    viewport.on("zoomed", drawGrid);

    return () => {
      viewport.off("moved", drawGrid);
      viewport.off("zoomed", drawGrid);
    };
  }, [viewport, showGrid]);

  return <pixiGraphics ref={graphicsRef} draw={() => {}} />;
}
