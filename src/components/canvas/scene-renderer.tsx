import { Edge, Node, useCanvasStore } from "@/store/use-canvas-store";
import { useViewportStore } from "@/store/use-viewport-store";
import { getThemeForNode } from "@/theme/components";
import { getArrowPath } from "@/utils/arrow";
import { getBoxToBoxArrow } from "curved-arrows";
import { Graphics, TextStyle } from "pixi.js";
import { useCallback, useEffect, useRef } from "react";

export function SceneRenderer() {
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);
  const selectedNodeIds = useCanvasStore((state) => state.selectedNodeIds);

  // ---------------------------------------------------------------------------
  // [NODE BACKGROUND RENDERING LOGIC]
  // This function draws the visual rectangle for each node.
  // It handles dynamic theming based on node type (system, actor, etc.)
  // and dynamically draws the blue selection box and anchor points if selected.
  // ---------------------------------------------------------------------------
  const drawNodeBackground = useCallback(
    (g: Graphics, node: Node, isSelected: boolean) => {
      g.clear();
      const theme = getThemeForNode(node.type);

      const strokeColor = isSelected ? 0x3b82f6 : theme.borderColor;
      const strokeWidth = isSelected ? 3 : 2;

      // Draw a rounded rectangle for the node body (8px corner radius)
      g.roundRect(0, 0, node.dimensions.width, node.dimensions.height, 8);
      // Fill the body with the background color defined by the theme
      g.fill({ color: theme.backgroundColor });
      // Apply the stroke (border). Blue and thicker if selected, otherwise standard theme border
      g.stroke({ width: strokeWidth, color: strokeColor });

      if (isSelected) {
        // Draw Anchors (dynamic dots on the bounding box for visual feedback)
        const { width, height } = node.dimensions;
        const anchors = [
          { ax: width / 2, ay: 0 }, // Top
          { ax: width, ay: height / 2 }, // Right
          { ax: width / 2, ay: height }, // Bottom
          { ax: 0, ay: height / 2 }, // Left
        ];

        // Draw a small 5px radius circle at each anchor point
        anchors.forEach(({ ax, ay }) => {
          g.circle(ax, ay, 5);
        });
        // Fill the anchor circles with white
        g.fill({ color: 0xffffff });
        // Give the anchor circles a blue border to match the selection stroke
        g.stroke({ width: 2, color: 0x3b82f6 });
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // [EDGE & ARROW RENDERING LOGIC]
  // This function redraws all edges every time a node moves (triggered by Zustand state change).
  // It loops through all edges, finds their source and target nodes, and calculates the path.
  // ---------------------------------------------------------------------------
  const calculateEdgePaths = useCallback((edges: Edge[], nodes: Node[]) => {
    // Helper to convert center-based node position to top-left bounding box
    const getTopLeftBounds = (n: Node) => ({
      x: n.position.x - n.dimensions.width / 2,
      y: n.position.y - n.dimensions.height / 2,
      width: n.dimensions.width,
      height: n.dimensions.height,
    });

    // -------------------------------------------------------------------------
    // 1. Calculate Base Curves
    // We use the `curved-arrows` library (`getBoxToBoxArrow`) as our baseline.
    // This library intelligently finds the shortest path between two bounding boxes,
    // automatically selecting the optimal sides (e.g. Right side to Left side).
    // It returns the start/end anchor points and bezier control points.
    // -------------------------------------------------------------------------
    const edgeData = edges.map((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.sourceId);
      const targetNode = nodes.find((n) => n.id === edge.targetId);
      if (!sourceNode || !targetNode) return null;

      const sourceBox = getTopLeftBounds(sourceNode);
      const targetBox = getTopLeftBounds(targetNode);

      const arrow = getBoxToBoxArrow(
        sourceBox.x, sourceBox.y, sourceBox.width, sourceBox.height,
        targetBox.x, targetBox.y, targetBox.width, targetBox.height,
        { padEnd: 0, padStart: 0 },
      );

      return { edge, sourceNode, targetNode, sourceBox, targetBox, arrow };
    }).filter(Boolean) as any[];

    // Helper to identify which side a point is on
    const getSide = (x: number, y: number, box: any) => {
      const tol = 1;
      if (Math.abs(x - box.x) < tol) return "left";
      if (Math.abs(x - (box.x + box.width)) < tol) return "right";
      if (Math.abs(y - box.y) < tol) return "top";
      if (Math.abs(y - (box.y + box.height)) < tol) return "bottom";
      return "unknown";
    };

    // -------------------------------------------------------------------------
    // 2. Group Endpoints by (NodeID + Side)
    // To prevent multiple arrows from snapping to the exact same center pixel 
    // on a node's edge, we first need to figure out which side they landed on.
    // We group all connection points (ports) by their Node ID and the specific 
    // physical side (left, right, top, bottom).
    // -------------------------------------------------------------------------
    const portGroups: Record<string, any[]> = {};
    
    edgeData.forEach((data, index) => {
      const [sx, sy, c1x, c1y, c2x, c2y, ex, ey] = data.arrow;
      const sSide = getSide(sx, sy, data.sourceBox);
      const eSide = getSide(ex, ey, data.targetBox);
      
      const sKey = `${data.sourceNode.id}-${sSide}`;
      const eKey = `${data.targetNode.id}-${eSide}`;
      
      if (!portGroups[sKey]) portGroups[sKey] = [];
      portGroups[sKey].push({ index, type: 'source', side: sSide, box: data.sourceBox });
      
      if (!portGroups[eKey]) portGroups[eKey] = [];
      portGroups[eKey].push({ index, type: 'target', side: eSide, box: data.targetBox });
    });

    // -------------------------------------------------------------------------
    // 3. Apply Distribution Offsets (Anti-entanglement & Spreading)
    // For every side of a node that has more than 1 connection, we spread 
    // the connection points evenly along that edge so they don't overlap.
    // -------------------------------------------------------------------------
    const offsets = edgeData.map(() => ({ sx: 0, sy: 0, ex: 0, ey: 0 }));

    Object.values(portGroups).forEach((group) => {
      if (group.length <= 1 || group[0].side === "unknown") return;
      
      const side = group[0].side;
      
      // ANTI-ENTANGLEMENT SORTING:
      // To keep lines from crossing each other unnecessarily, we sort the ports 
      // on this side based on the position of the *other* node they connect to.
      // E.g., if sorting vertical ports on the left side, we sort them by the 
      // Y-coordinate of the opposite node. This ensures parallel routing.
      group.sort((a, b) => {
        const aData = edgeData[a.index].arrow;
        const bData = edgeData[b.index].arrow;
        if (side === 'left' || side === 'right') {
          // Sort by Y of the OPPOSITE end
          const aOppY = a.type === 'source' ? aData[7] : aData[1];
          const bOppY = b.type === 'source' ? bData[7] : bData[1];
          return aOppY - bOppY;
        } else {
          // Sort by X of the OPPOSITE end
          const aOppX = a.type === 'source' ? aData[6] : aData[0];
          const bOppX = b.type === 'source' ? bData[6] : bData[0];
          return aOppX - bOppX;
        }
      });

      // SPREADING:
      // Now that they are sorted, we space them out evenly from the center.
      const spacing = 20; // Distance between ports in pixels
      const totalWidth = (group.length - 1) * spacing;
      const startOffset = -totalWidth / 2;

      group.forEach((item, i) => {
        const offset = startOffset + i * spacing;
        
        // If connecting to Left/Right side, spread them vertically (Shift Y)
        // If connecting to Top/Bottom side, spread them horizontally (Shift X)
        if (side === 'left' || side === 'right') {
          if (item.type === 'source') offsets[item.index].sy = offset;
          else offsets[item.index].ey = offset;
        } else {
          if (item.type === 'source') offsets[item.index].sx = offset;
          else offsets[item.index].ex = offset;
        }
      });
    });

    // 4. Return final coordinates
    return edgeData.map((data, i) => {
      const [sx, sy, c1x, c1y, c2x, c2y, ex, ey] = data.arrow;
      const off = offsets[i];
      
      return {
        ...data,
        sx: sx + off.sx, sy: sy + off.sy,
        c1x: c1x + off.sx, c1y: c1y + off.sy,
        ex: ex + off.ex, ey: ey + off.ey,
        c2x: c2x + off.ex, c2y: c2y + off.ey,
      };
    });
  }, []);

  const drawEdgeLines = useCallback((g: Graphics, edges: Edge[], nodes: Node[]) => {
    g.clear();
    const paths = calculateEdgePaths(edges, nodes);
    paths.forEach(p => {
      g.moveTo(p.sx, p.sy);
      if (p.edge.type === "straight") {
        g.lineTo(p.ex, p.ey);
      } else {
        g.bezierCurveTo(p.c1x, p.c1y, p.c2x, p.c2y, p.ex, p.ey);
      }
      g.stroke({ width: 2, color: 0x9ca3af });
    });
  }, [calculateEdgePaths]);

  const drawEdgePoints = useCallback((g: Graphics, edges: Edge[], nodes: Node[]) => {
    g.clear();
    const paths = calculateEdgePaths(edges, nodes);
    paths.forEach(p => {
      g.circle(p.sx, p.sy, 5);
      g.fill({ color: 0x9ca3af });
      
      g.circle(p.ex, p.ey, 5);
      g.fill({ color: 0x9ca3af });
    });
  }, [calculateEdgePaths]);

  const setSceneContainer = useCanvasStore((state) => state.setSceneContainer);
  const containerRef = useRef<any>(null);

  useEffect(() => {
    setSceneContainer(containerRef.current);
    return () => setSceneContainer(null);
  }, [setSceneContainer]);

  return (
    <pixiContainer ref={containerRef} sortableChildren={true}>
      {/* 
        EDGES LAYER
        Rendered with zIndex=0, so it naturally sits behind the nodes.
      */}
      <pixiGraphics zIndex={0} draw={(g) => drawEdgeLines(g, edges, nodes)} />

      {/* 
        NODES LAYER 
        Mapped with zIndex=1 so they render on top of default edges
      */}
      {nodes.map((node) => (
        <DraggableNode
          key={node.id}
          node={node}
          isSelected={selectedNodeIds.includes(node.id)}
          drawNodeBackground={drawNodeBackground}
        />
      ))}

      {/* 
        EDGE POINTS LAYER
        Mapped with zIndex=2 so connection ports render on top of nodes
      */}
      <pixiGraphics zIndex={2} draw={(g) => drawEdgePoints(g, edges, nodes)} />
    </pixiContainer>
  );
}

function DraggableNode({
  node,
  isSelected,
  drawNodeBackground,
}: {
  node: Node;
  isSelected: boolean;
  drawNodeBackground: any;
}) {
  const containerRef = useRef<any>(null);
  const selectNode = useCanvasStore((state) => state.selectNode);
  const updateNodePosition = useCanvasStore(
    (state) => state.updateNodePosition,
  );
  const { viewport } = useViewportStore();
  const theme = getThemeForNode(node.type);

  const state = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    nodeStartX: 0,
    nodeStartY: 0,
  });

  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      const parentScale = viewport?.scale.x || 1;

      if (state.current.isDragging && containerRef.current) {
        const dx = (e.clientX - state.current.startX) / parentScale;
        const dy = (e.clientY - state.current.startY) / parentScale;

        const newX = state.current.nodeStartX + dx;
        const newY = state.current.nodeStartY + dy;

        // Update local Pixi object for instant 60fps feedback
        containerRef.current.x = newX;
        containerRef.current.y = newY;

        // Update Zustand store so arrows and other components reactively reposition
        updateNodePosition(node.id, newX, newY);
      }
    };

    const onWindowPointerUp = () => {
      state.current.isDragging = false;
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);

    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
    };
  }, [node.id, updateNodePosition, viewport]);

  const onPointerDown = useCallback(
    (e: any) => {
      e.stopPropagation();
      selectNode(node.id, e.nativeEvent.shiftKey);

      state.current.isDragging = true;
      state.current.startX = e.nativeEvent.clientX;
      state.current.startY = e.nativeEvent.clientY;
      state.current.nodeStartX = node.position.x;
      state.current.nodeStartY = node.position.y;
    },
    [node.id, node.position.x, node.position.y, selectNode],
  );

  return (
    <pixiContainer
      ref={containerRef}
      x={node.position.x}
      y={node.position.y}
      pivot={{
        x: node.dimensions.width / 2,
        y: node.dimensions.height / 2,
      }}
      zIndex={1}
      eventMode="static"
      cursor="pointer"
      onPointerDown={onPointerDown}
    >
      {/* Background & Selection Box */}
      <pixiGraphics draw={(g) => drawNodeBackground(g, node, isSelected)} />

      {/* Title */}
      <pixiText
        text={node.name}
        x={16}
        y={16}
        resolution={4}
        style={
          new TextStyle({
            fontFamily: "Inter, sans-serif",
            fontSize: 18,
            fontWeight: "600",
            fill: theme.textColor,
          })
        }
      />

      {/* Description */}
      {node.description && (
        <pixiText
          text={node.description}
          x={16}
          y={40}
          resolution={4}
          style={
            new TextStyle({
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              fill: theme.descriptionColor,
              wordWrap: true,
              wordWrapWidth: node.dimensions.width - 32,
            })
          }
        />
      )}

      {/* Type Badge */}
      <pixiText
        text={`[${node.type.toUpperCase()}]`}
        x={16}
        y={node.dimensions.height - 24}
        resolution={4}
        style={
          new TextStyle({
            fontFamily: "monospace",
            fontSize: 12,
            fill: theme.badgeColor,
          })
        }
      />
    </pixiContainer>
  );
}
