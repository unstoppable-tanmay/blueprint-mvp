import { Edge, Node, useCanvasStore } from "@/store/use-canvas-store";
import { getThemeForNode } from "@/theme/components";
import { getBoxToBoxArrow } from "curved-arrows";
import { getArrowPath } from "@/utils/arrow";
import { Graphics, TextStyle } from "pixi.js";
import { useCallback, useEffect, useRef } from "react";

export function SceneRenderer() {
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);
  const selectedNodeIds = useCanvasStore((state) => state.selectedNodeIds);
  const selectNode = useCanvasStore((state) => state.selectNode);

  // Reusable node background
  const drawNodeBackground = useCallback(
    (g: Graphics, node: Node, isSelected: boolean) => {
      g.clear();
      const theme = getThemeForNode(node.type);

      const strokeColor = isSelected ? 0x3b82f6 : theme.borderColor;
      const strokeWidth = isSelected ? 3 : 2;

      g.roundRect(0, 0, node.dimensions.width, node.dimensions.height, 8);
      g.fill({ color: theme.backgroundColor });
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

        anchors.forEach(({ ax, ay }) => {
          g.circle(ax, ay, 5);
        });
        g.fill({ color: 0xffffff });
        g.stroke({ width: 2, color: 0x3b82f6 });
      }
    },
    [],
  );

  const drawEdges = useCallback((g: Graphics, edges: Edge[], nodes: Node[]) => {
    g.clear();

    edges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.sourceId);
      const targetNode = nodes.find((n) => n.id === edge.targetId);

      if (!sourceNode || !targetNode) return;

      const arrowHeadSize = 10;

      if (edge.type === "step") {
        const svgPath = getArrowPath({
          source: { ...sourceNode.position, ...sourceNode.dimensions },
          target: { ...targetNode.position, ...targetNode.dimensions },
          type: "step",
          obstacles: nodes.map(n => ({
            x: n.position.x,
            y: n.position.y,
            width: n.dimensions.width,
            height: n.dimensions.height
          }))
        });

        let lastX = 0, lastY = 0;
        let finalAngle = 0;

        const commands = svgPath.trim().split(/(?=[MLQ])/);
        commands.forEach(cmd => {
          if (!cmd.trim()) return;
          const type = cmd[0];
          const args = cmd.slice(1).trim().split(/[, ]+/).map(Number);
          
          if (type === 'M') {
            g.moveTo(args[0], args[1]);
            lastX = args[0]; lastY = args[1];
          } else if (type === 'L') {
            if (args[0] !== lastX || args[1] !== lastY) {
              finalAngle = Math.atan2(args[1] - lastY, args[0] - lastX);
            }
            g.lineTo(args[0], args[1]);
            lastX = args[0]; lastY = args[1];
          } else if (type === 'Q') {
            if (args[2] !== args[0] || args[3] !== args[1]) {
              finalAngle = Math.atan2(args[3] - args[1], args[2] - args[0]);
            }
            g.quadraticCurveTo(args[0], args[1], args[2], args[3]);
            lastX = args[2]; lastY = args[3];
          }
        });

        g.stroke({ width: 2, color: 0x9ca3af });

        // Draw arrow head
        const rotatePoint = (x: number, y: number) => ({
          x: x * Math.cos(finalAngle) - y * Math.sin(finalAngle),
          y: x * Math.sin(finalAngle) + y * Math.cos(finalAngle),
        });

        // Tip is at (0,0), wings go backwards along the path
        const p1 = rotatePoint(-arrowHeadSize * 2, -arrowHeadSize);
        const p2 = rotatePoint(0, 0); // Tip
        const p3 = rotatePoint(-arrowHeadSize * 2, arrowHeadSize);

        g.moveTo(lastX + p1.x, lastY + p1.y);
        g.lineTo(lastX + p2.x, lastY + p2.y);
        g.lineTo(lastX + p3.x, lastY + p3.y);
        g.fill({ color: 0x9ca3af });
        return;
      }

      const arrow = getBoxToBoxArrow(
        sourceNode.position.x,
        sourceNode.position.y,
        sourceNode.dimensions.width,
        sourceNode.dimensions.height,
        targetNode.position.x,
        targetNode.position.y,
        targetNode.dimensions.width,
        targetNode.dimensions.height,
        { padEnd: arrowHeadSize },
      );

      const [sx, sy, c1x, c1y, c2x, c2y, ex, ey, ae] = arrow;
      let angleInRads = (ae * Math.PI) / 180;

      g.moveTo(sx, sy);

      if (edge.type === "straight") {
        // Draw straight line between the optimal anchors
        g.lineTo(ex, ey);
        // For a straight line, override the angle to directly point from start to end
        angleInRads = Math.atan2(ey - sy, ex - sx);
      } else {
        // Draw bezier curve
        g.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      }

      g.stroke({ width: 2, color: 0x9ca3af }); // Tailwind gray-400

      // Draw arrow head
      const rotatePoint = (x: number, y: number) => ({
        x: x * Math.cos(angleInRads) - y * Math.sin(angleInRads),
        y: x * Math.sin(angleInRads) + y * Math.cos(angleInRads),
      });

      const p1 = rotatePoint(0, -arrowHeadSize);
      const p2 = rotatePoint(arrowHeadSize * 2, 0);
      const p3 = rotatePoint(0, arrowHeadSize);

      g.moveTo(ex + p1.x, ey + p1.y);
      g.lineTo(ex + p2.x, ey + p2.y);
      g.lineTo(ex + p3.x, ey + p3.y);
      g.fill({ color: 0x9ca3af });
    });
  }, []);

  return (
    <pixiContainer sortableChildren={true}>
      {/* 
        EDGES LAYER
        Rendered with zIndex=0, so it naturally sits behind the nodes.
        Because they are in the same sortableContainer as nodes, we can assign 
        specific edges a higher zIndex if we ever need them to float over a node.
      */}
      <pixiGraphics zIndex={0} draw={(g) => drawEdges(g, edges, nodes)} />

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
      const parentScale = containerRef.current?.parent?.scale?.x || 1;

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
  }, [node.id, updateNodePosition]);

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
