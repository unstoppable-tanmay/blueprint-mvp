import { create } from "zustand";

interface DockState {
  dragging: boolean;
  activeDragging: () => void;

  selecting: boolean;
  activeSelecting: () => void;

  commenting: boolean;
  activeCommenting: () => void;

  locked: boolean;
  setLocked: (locked: boolean) => void;

  grid: boolean;
  toggleGrid: () => void;
}

export const useDockStore = create<DockState>((set) => ({
  dragging: false,
  activeDragging: () =>
    set({ dragging: true, selecting: false, commenting: false }),

  selecting: true,
  activeSelecting: () =>
    set({ selecting: true, dragging: false, commenting: false }),

  commenting: false,
  activeCommenting: () =>
    set({ commenting: true, dragging: false, selecting: false }),

  locked: false,
  setLocked: (locked) => set({ locked }),

  grid: false,
  toggleGrid: () => set((state) => ({ grid: !state.grid })),
}));
