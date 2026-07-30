"use client";
import { useViewportStore } from "@/store/use-viewport-store";
import { useApplication } from "@pixi/react";
import { Viewport } from "pixi-viewport";
import { useEffect, useRef } from "react";

export const useViewport = (ref: React.ForwardedRef<Viewport>) => {
  const { app } = useApplication();
  const setViewportStore = useViewportStore((state) => state.setViewport);

  const viewportRef = useRef<Viewport | null>(null);
  const setViewportRef = (node: Viewport | null) => {
    viewportRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !app?.renderer?.events) return;

    viewport.drag().pinch().wheel({ smooth: 6, percent: 0.2 });
    viewport.plugins.pause("drag");
    viewport.plugins.pause("pinch");

    const handleResize = () => {
      if (app?.screen) {
        viewport.resize(app.screen.width, app.screen.height);
      }
    };

    app?.renderer?.on("resize", handleResize);
    handleResize();

    // Register viewport into our Zustand store so the Dock can access it
    setViewportStore(viewport);

    return () => {
      app?.renderer?.off("resize", handleResize);
      setViewportStore(null);
    };
  }, [app, setViewportStore]);

  return {
    app,

    viewportRef,
    setViewportRef,
  };
};
