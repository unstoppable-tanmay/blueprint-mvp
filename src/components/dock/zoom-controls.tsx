import { useViewportStore } from "@/store/use-viewport-store";
import { Minus, Plus, RefreshCcw } from "lucide-react";
import { useEffect, useState } from "react";
import * as PIXI from "pixi.js";

export function ZoomControls() {
  const viewport = useViewportStore((state) => state.viewport);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    if (!viewport) return;

    const handleZoom = () => {
      setZoom(Math.round(viewport.scale.x * 100));
    };

    // Initialize
    handleZoom();

    // Listen to zoom changes
    viewport.on("zoomed", handleZoom);

    return () => {
      viewport.off("zoomed", handleZoom);
    };
  }, [viewport]);

  if (!viewport) return null;

  const zoomIn = () => {
    const targetScale = viewport.scale.x + 0.25;
    viewport.animate({
      time: 200,
      scale: targetScale,
      position: viewport.center,
      ease: "easeInOutSine",
    });
  };

  const zoomOut = () => {
    // 0.001 = 0.1%, which allows massive zooming out for large architectures
    const targetScale = Math.max(0.001, viewport.scale.x - 0.25);
    
    viewport.animate({
      time: 200,
      scale: targetScale,
      position: viewport.center,
      ease: "easeInOutSine",
    });
  };

  const resetZoom = () => {
    viewport.animate({
      time: 200,
      scale: 1,
      position: viewport.center,
      ease: "easeInOutSine",
    });
  };

  return (
    <div
      className={`fixed bottom-6 left-6 z-50 transition-opacity duration-500 ${
        viewport ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex flex-row items-center justify-center bg-white backdrop-blur-md p-1 px-2 gap-1 rounded-xl shadow-xl shadow-black/10 border border-gray-200">
        <button
          onClick={zoomOut}
          className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors"
        >
          <Minus size={14} strokeWidth={1.5} />
        </button>
        <span className="text-xs font-medium text-gray-600 w-10 text-center select-none">
          {zoom}%
        </span>
        <button
          onClick={zoomIn}
          className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors"
        >
          <Plus size={14} strokeWidth={1.5} />
        </button>
        <div className="w-[1px] h-4 bg-gray-200 mx-0.5"></div>
        <button
          onClick={resetZoom}
          title="Reset Zoom"
          className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors"
        >
          <RefreshCcw size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
