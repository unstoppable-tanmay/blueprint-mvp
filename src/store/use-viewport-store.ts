import { create } from "zustand";
import { Viewport as PixiViewport } from "pixi-viewport";

interface ViewportState {
  viewport: PixiViewport | null;
  setViewport: (viewport: PixiViewport | null) => void;
  isFar: boolean;
  setIsFar: (isFar: boolean) => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  viewport: null,
  setViewport: (viewport) => set({ viewport }),
  isFar: false,
  setIsFar: (isFar) => set({ isFar }),
}));
