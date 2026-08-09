import { create } from "zustand";
import mockScene from "../data/mock-scene.json";

export type NodeType = "input" | "markdown" | "agent" | "reddit" | "output" | "custom";

export interface Node {
  id: string;
  type: NodeType;
  templateId?: string;
  name: string;
  description?: string;
  technology?: string;
  parentId: string | null;
  position: { x: number; y: number };
  dimensions: { width: number; height: number };
  metadata?: Record<string, any>;
}

export interface Edge {
  id: string;
  sourceId: string;
  targetId: string;
  type?: "curved" | "straight" | "step";
  description: string;
  technology?: string;
  waypoints?: Array<{ x: number; y: number }>;
}

interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeIds: string[];
  
  // Actions
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  updateNodePosition: (id: string, x: number, y: number) => void;
  updateNodeData: (id: string, data: Partial<Node>) => void;
  selectNode: (id: string, multi?: boolean) => void;
  clearSelection: () => void;

  sceneContainer: any | null;
  setSceneContainer: (container: any | null) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  nodes: mockScene.nodes as Node[],
  edges: mockScene.edges as Edge[],
  selectedNodeIds: [],
  
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  
  updateNodePosition: (id, x, y) => set((state) => ({
    nodes: state.nodes.map(node => 
      node.id === id ? { ...node, position: { x, y } } : node
    )
  })),

  updateNodeData: (id, data) => set((state) => ({
    nodes: state.nodes.map(node => 
      node.id === id ? { ...node, ...data } : node
    )
  })),
  
  selectNode: (id, multi = false) => set((state) => {
    if (multi) {
      if (state.selectedNodeIds.includes(id)) {
        return { selectedNodeIds: state.selectedNodeIds.filter(nId => nId !== id) };
      }
      return { selectedNodeIds: [...state.selectedNodeIds, id] };
    }
    return { selectedNodeIds: [id] };
  }),
  
  clearSelection: () => set({ selectedNodeIds: [] }),

  sceneContainer: null,
  setSceneContainer: (container) => set({ sceneContainer: container }),
}));
