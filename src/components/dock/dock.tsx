import { useViewportStore } from "@/store/use-viewport-store";
import {
  Group,
  Hand,
  Lock,
  LockOpen,
  MessageCircleMore,
  MousePointer2,
  MoveRight,
} from "lucide-react";
import { Divider } from "../common/divider";
import { useDock } from "./use-dock";

export function Dock() {
  const {
    dragging,
    selecting,
    commenting,
    locked,

    onClickHandler,
  } = useDock();

  const viewport = useViewportStore((state) => state.viewport);

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-opacity duration-500 ${
        viewport ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex flex-row items-center justify-center bg-white/90 backdrop-blur-md p-2 px-3 gap-2 rounded-2xl shadow-xl shadow-black/10 border border-gray-200 [&>button]:cursor-pointer">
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
      </div>
    </div>
  );
}
