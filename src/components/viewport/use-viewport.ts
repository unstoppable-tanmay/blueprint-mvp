"use client";
import { useViewportStore } from "@/store/use-viewport-store";
import { useApplication } from "@pixi/react";
import { Viewport } from "pixi-viewport";
import { useEffect, useRef } from "react";

export const useViewport = (ref: React.ForwardedRef<Viewport>) => {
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
      .clampZoom({ minScale: 0.001, maxScale: 5 }); // 0.001 lets you zoom out 1000x to see massive architectures

    viewport.plugins.pause("drag");
    viewport.plugins.pause("pinch");

    const handleResize = () => {
      if (app?.screen) {
        viewport.resize(app.screen.width, app.screen.height);
      }
    };

    app?.renderer?.on("resize", handleResize);
    handleResize();

    const handleMoved = () => {
      // Check if the area around (0,0) is completely off-screen
      // We assume the "content" is roughly between -1000 and +1000.
      const isOffScreen =
        viewport.left > 1000 ||
        viewport.right < -1000 ||
        viewport.top > 1000 ||
        viewport.bottom < -1000;

      setIsFar(isOffScreen);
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
