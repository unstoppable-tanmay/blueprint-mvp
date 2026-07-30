import { create } from "zustand";
import { Viewport as PixiViewport } from "pixi-viewport";

interface ViewportState {
  viewport: PixiViewport | null;
  setViewport: (viewport: PixiViewport | null) => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  viewport: null,
  setViewport: (viewport) => set({ viewport }),
}));
