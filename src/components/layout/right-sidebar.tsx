"use client";

import { useCanvasStore } from "@/store/use-canvas-store";
import { ChevronRight, Settings } from "lucide-react";

export function RightSidebar() {
  const updateNodeData = useCanvasStore((state) => state.updateNodeData);
  const selectedNodeIds = useCanvasStore((state) => state.selectedNodeIds);
  const nodes = useCanvasStore((state) => state.nodes);
  
  const selectedNode = selectedNodeIds.length === 1 
    ? nodes.find(n => n.id === selectedNodeIds[0]) 
    : null;

  if (!selectedNode) {
    return (
      <aside className="w-72 border-l border-gray-200 bg-gray-50 flex flex-col h-full z-10 shadow-sm">
        <div className="p-4 flex items-center justify-center h-full text-sm text-gray-400">
          Select a node to view its properties
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 border-l border-gray-200 bg-white flex flex-col h-full z-10 shadow-sm overflow-y-auto">
      <div className="p-4 border-b border-gray-100 flex items-center gap-2">
        <div className="p-1.5 bg-green-100 text-green-700 rounded">
          <Settings size={16} />
        </div>
        <h2 className="font-semibold text-gray-800 flex-1 truncate">{selectedNode.name}</h2>
      </div>

      <div className="p-4 space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Title</label>
          <input 
            type="text" 
            className="w-full border border-gray-200 rounded-md px-3 py-1.5 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
            value={selectedNode.name}
            onChange={(e) => updateNodeData(selectedNode.id, { name: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
          <textarea 
            className="w-full border border-gray-200 rounded-md px-3 py-1.5 text-sm outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 min-h-[80px]"
            value={selectedNode.description || ""}
            onChange={(e) => updateNodeData(selectedNode.id, { description: e.target.value })}
          />
        </div>

        <div className="border border-gray-200 rounded-md overflow-hidden">
          <div className="bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600 border-b border-gray-200">
            Result
          </div>
          <div className="p-3 text-sm text-gray-400 italic text-center">
            Run the flow to see the output...
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <button className="flex items-center justify-between w-full text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors">
            <span>Appearance</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
