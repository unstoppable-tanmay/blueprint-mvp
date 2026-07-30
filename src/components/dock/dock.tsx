import { useViewportStore } from "@/store/use-viewport-store";
import {
  Group,
  Hand,
  Lock,
  LockOpen,
  MessageCircleMore,
  MousePointer2,
  MoveRight,
  Grid,
  LocateFixed,
} from "lucide-react";
import { Divider } from "../common/divider";
import { useDock } from "./use-dock";
import { useDockStore } from "@/store/use-dock-store";
import * as PIXI from "pixi.js";

export function Dock() {
  const {
    dragging,
    selecting,
    commenting,
    locked,

    onClickHandler,
  } = useDock();

  const grid = useDockStore((state) => state.grid);
  const toggleGrid = useDockStore((state) => state.toggleGrid);

  const { viewport, isFar, setIsFar } = useViewportStore();

  const handleReturn = () => {
    if (!viewport) return;
    viewport.animate({
      time: 500,
      position: new PIXI.Point(
        viewport.screenWidth / 2,
        viewport.screenHeight / 2
      ),
      scale: 1,
      ease: "easeInOutSine",
    });
    setIsFar(false);
  };

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-opacity duration-500 flex flex-col items-center ${
        viewport ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      {/* Return to content button (pops up when far) */}
      <div
        className={`absolute bottom-full mb-4 transition-all duration-300 ${
          isFar
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-2 pointer-events-none"
        }`}
      >
        <button
          onClick={handleReturn}
          className="flex items-center gap-2 hover:bg-gray-100 bg-white text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-xl transition-colors text-sm font-medium shadow-xl shadow-black/10 border border-gray-200"
        >
          <LocateFixed size={16} strokeWidth={1.5} />
          Return to content
        </button>
      </div>

      <div className="flex flex-row items-center justify-center bg-white backdrop-blur-md p-2 px-3 gap-2 rounded-2xl shadow-xl shadow-black/10 border border-gray-200 [&>button]:cursor-pointer relative">
        <button className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800">
          <MoveRight size={16} strokeWidth={1.5} />
        </button>
        <button className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800">
          <Group size={16} strokeWidth={1.5} />
        </button>
        <Divider />
        <button
          onClick={onClickHandler}
          name="selecting"
          className={`p-1.5 rounded-lg transition-colors ${
            selecting
              ? "bg-blue-100 text-blue-600"
              : "hover:bg-gray-100 text-gray-500 hover:text-gray-800"
          }`}
        >
          <MousePointer2 size={16} strokeWidth={1.5} />
        </button>
        <button
          onClick={onClickHandler}
          name="dragging"
          className={`p-1.5 rounded-lg transition-colors ${
            dragging
              ? "bg-blue-100 text-blue-600"
              : "hover:bg-gray-100 text-gray-500 hover:text-gray-800"
          }`}
        >
          <Hand size={16} strokeWidth={1.5} />
        </button>
        <button
          onClick={onClickHandler}
          name="commenting"
          className={`p-1.5 rounded-lg transition-colors ${
            commenting
              ? "bg-blue-100 text-blue-600"
              : "hover:bg-gray-100 text-gray-500 hover:text-gray-800"
          }`}
        >
          <MessageCircleMore size={16} strokeWidth={1.5} />
        </button>
        <Divider />
        <button
          onClick={onClickHandler}
          name="locked"
          className={`p-1.5 rounded-lg transition-colors ${
            locked
              ? "bg-blue-100 text-blue-600"
              : "hover:bg-gray-100 text-gray-500 hover:text-gray-800"
          }`}
        >
          {locked ? (
            <Lock size={16} strokeWidth={1.5} />
          ) : (
            <LockOpen size={16} strokeWidth={1.5} />
          )}
        </button>
        <button
          onClick={toggleGrid}
          className={`p-1.5 rounded-lg transition-colors ${
            grid
              ? "bg-blue-100 text-blue-600"
              : "hover:bg-gray-100 text-gray-500 hover:text-gray-800"
          }`}
        >
          <Grid size={16} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
