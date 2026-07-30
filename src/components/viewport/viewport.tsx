import { extend } from "@pixi/react";
import { Viewport as PixiViewport } from "pixi-viewport";
import React, { forwardRef } from "react";
import { useViewport } from "./use-viewport";

extend({ Viewport: PixiViewport });

interface ViewportProps {
  children?: React.ReactNode;
}

export const Viewport = forwardRef<PixiViewport, ViewportProps>(
  ({ children }, ref) => {
    const {
      app,

      viewportRef,
      setViewportRef,
    } = useViewport(ref);

    return (
      <pixiViewport
        ref={setViewportRef}
        events={app?.renderer?.events}
        ticker={app?.ticker}
        disableOnContextMenu={true}
        screenWidth={app?.screen.width}
        screenHeight={app?.screen.height}
      >
        {children}
      </pixiViewport>
    );
  },
);

Viewport.displayName = "Viewport";
