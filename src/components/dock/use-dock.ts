import { useDockStore } from "@/store/use-dock-store";
import { useViewportStore } from "@/store/use-viewport-store";
import React from "react";

export const useDock = () => {
  const {
    dragging,
    activeDragging,
    selecting,
    activeSelecting,
  } = useDockStore();

  const { viewport } = useViewportStore();

  const onClickHandler = (e: React.MouseEvent<HTMLButtonElement>) => {
    const name = e.currentTarget.name;
    if (!viewport) return;

    switch (name) {
      case "dragging":
        activeDragging();
        viewport.plugins.resume("drag");
        break;
      case "selecting":
        activeSelecting();
        viewport.plugins.pause("drag");
        break;
    }
  };

  const previousTool = React.useRef<"selecting" | "dragging" | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Spacebar activates drag tool
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault(); // prevent page scroll

        // Save current tool state before switching to dragging
        const state = useDockStore.getState();
        if (state.selecting) previousTool.current = "selecting";
        else previousTool.current = "dragging";

        activeDragging();
        
        const currentViewport = useViewportStore.getState().viewport;
        currentViewport && currentViewport.plugins.resume("drag");
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      // Releasing spacebar returns to previous tool
      if (e.code === "Space") {
        e.preventDefault();

        const currentViewport = useViewportStore.getState().viewport;

        if (previousTool.current === "selecting") {
          activeSelecting();
          currentViewport && currentViewport.plugins.pause("drag");
        } else {
          activeDragging();
          currentViewport && currentViewport.plugins.resume("drag");
        }

        previousTool.current = null;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [activeDragging, activeSelecting]);

  return {
    dragging,
    selecting,

    onClickHandler,
  };
};
