"use client";
import { useCanvasStore } from "@/store/use-canvas-store";
import { useViewportStore } from "@/store/use-viewport-store";
import { checkIsOffScreen } from "@/utils/viewport-bounds";
import { useApplication } from "@pixi/react";
import { Viewport as PixiViewport, Viewport } from "pixi-viewport";
import { useEffect, useRef } from "react";

export const useViewport = (ref: React.ForwardedRef<PixiViewport>) => {
  const { app } = useApplication();
  const setViewportStore = useViewportStore((state) => state.setViewport);
  const setIsFar = useViewportStore((state) => state.setIsFar);

  const viewportRef = useRef<Viewport | null>(null);
  const setViewportRef = (node: Viewport | null) => {
    viewportRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) {
      // eslint-disable-next-line
      ref.current = node;
    }
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !app?.renderer?.events) return;

    viewport
      .drag()
      .pinch()
      .wheel({ smooth: 6, percent: 0.2 })
      .clampZoom({ minScale: 0.01, maxScale: 5 }); // 0.001 lets you zoom out 1000x to see massive architectures

    viewport.plugins.pause("drag");
    viewport.plugins.pause("pinch");

    let hasCentered = false;

    const handleResize = () => {
      if (app?.screen && app.screen.width > 0) {
        viewport.resize(app.screen.width, app.screen.height);
        
        // Center the coordinate system (0,0) exactly in the middle of the screen
        // only on the first valid resize, ensuring app.screen has true dimensions.
        if (!hasCentered) {
          viewport.moveCenter(0, 0);
          hasCentered = true;
        }
      }
    };

    app?.renderer?.on("resize", handleResize);
    handleResize();

    let lastRun = 0;

    const handleMoved = () => {
      // Throttle to run at most once every 100ms to save CPU
      const now = performance.now();
      if (now - lastRun < 100) return;
      lastRun = now;

      const sceneContainer = useCanvasStore.getState().sceneContainer;
      setIsFar(checkIsOffScreen(viewport, sceneContainer));
    };

    viewport.on("moved", handleMoved);

    // Register viewport into our Zustand store so the Dock can access it
    setViewportStore(viewport);

    return () => {
      app?.renderer?.off("resize", handleResize);
      viewport.off("moved", handleMoved);
      setViewportStore(null);
    };
  }, [app, setViewportStore, setIsFar]);

  return {
    app,

    viewportRef,
    setViewportRef,
  };
};
