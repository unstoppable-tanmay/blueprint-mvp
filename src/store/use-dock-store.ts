import { create } from "zustand";

interface DockState {
  dragging: boolean;
  activeDragging: () => void;

  selecting: boolean;
  activeSelecting: () => void;
}

export const useDockStore = create<DockState>((set) => ({
  dragging: false,
  activeDragging: () =>
    set({ dragging: true, selecting: false }),

  selecting: true,
  activeSelecting: () =>
    set({ selecting: true, dragging: false }),
}));
