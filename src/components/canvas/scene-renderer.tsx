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
  const drawEdges = useCallback((g: Graphics, edges: Edge[], nodes: Node[]) => {
    g.clear();

    edges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.sourceId);
      const targetNode = nodes.find((n) => n.id === edge.targetId);

      if (!sourceNode || !targetNode) return;

      const arrowHeadSize = 10;

      // Helper to convert center-based node position to top-left bounding box for pathfinding
      const getTopLeftBounds = (n: Node) => ({
        x: n.position.x - n.dimensions.width / 2,
        y: n.position.y - n.dimensions.height / 2,
        width: n.dimensions.width,
        height: n.dimensions.height,
      });

      const sourceBox = getTopLeftBounds(sourceNode);
      const targetBox = getTopLeftBounds(targetNode);

      if (edge.type === "step") {
        // Calculate the orthogonal SVG path string.
        // We pass the full source and target dimensions so the algorithm knows the size of the boxes to navigate around.
        // We also map all nodes as 'obstacles' so the path doesn't cut through them.
        const svgPath = getArrowPath({
          source: sourceBox,
          target: targetBox,
          type: "step",
          obstacles: nodes.map(getTopLeftBounds),
        });

        let lastX = 0,
          lastY = 0;
        let finalAngle = 0;

        // Parse the SVG path string into PixiJS Graphics commands
        const commands = svgPath.trim().split(/(?=[MLQ])/);
        commands.forEach((cmd) => {
          if (!cmd.trim()) return;
          const type = cmd[0];
          const args = cmd.slice(1).trim().split(/[, ]+/).map(Number);

          if (type === "M") {
            // MoveTo command
            g.moveTo(args[0], args[1]);
            lastX = args[0];
            lastY = args[1];
          } else if (type === "L") {
            // LineTo command
            // Calculate the angle of the line segment so the arrowhead knows which way to point
            if (args[0] !== lastX || args[1] !== lastY) {
              finalAngle = Math.atan2(args[1] - lastY, args[0] - lastX);
            }
            g.lineTo(args[0], args[1]);
            lastX = args[0];
            lastY = args[1];
          } else if (type === "Q") {
            // Quadratic Bezier Curve command (for rounded corners)
            // The angle at the end of the curve is the angle between the control point and the end point
            if (args[2] !== args[0] || args[3] !== args[1]) {
              finalAngle = Math.atan2(args[3] - args[1], args[2] - args[0]);
            }
            g.quadraticCurveTo(args[0], args[1], args[2], args[3]);
            lastX = args[2];
            lastY = args[3];
          }
        });

        // Apply a stroke to the entire generated path
        g.stroke({ width: 2, color: 0x9ca3af });

        // Draw arrow head
        // A helper function to rotate a 2D point around the origin (0,0) by `finalAngle`.
        // This ensures the arrowhead aligns with the final direction of the line.
        const rotatePoint = (x: number, y: number) => ({
          x: x * Math.cos(finalAngle) - y * Math.sin(finalAngle),
          y: x * Math.sin(finalAngle) + y * Math.cos(finalAngle),
        });

        // Tip is planted exactly at the target point (0,0), and the wings stretch backwards along the path.
        // Multiplying arrowHeadSize by 2 ensures the arrowhead is long enough to look proportional.
        const p1 = rotatePoint(-arrowHeadSize * 2, -arrowHeadSize); // Top wing
        const p2 = rotatePoint(0, 0); // Tip of the arrow
        const p3 = rotatePoint(-arrowHeadSize * 2, arrowHeadSize); // Bottom wing

        // Draw the filled triangle for the arrowhead at the final target coordinates (lastX, lastY)
        g.moveTo(lastX + p1.x, lastY + p1.y);
        g.lineTo(lastX + p2.x, lastY + p2.y);
        g.lineTo(lastX + p3.x, lastY + p3.y);
        // Fill the arrowhead with the same color as the stroke
        g.fill({ color: 0x9ca3af });
        return;
      }

      // ---------------------------------------------------------------------------
      // [STRAIGHT / CURVED ARROW LOGIC]
      // Uses `curved-arrows` library to calculate the mathematically optimal anchor points
      // on the perimeter of the bounding boxes, returning bezier curve coordinates.
      // ---------------------------------------------------------------------------
      // ---------------------------------------------------------------------------
      const arrow = getBoxToBoxArrow(
        sourceBox.x,
        sourceBox.y,
        sourceBox.width,
        sourceBox.height,
        targetBox.x,
        targetBox.y,
        targetBox.width,
        targetBox.height,
        { padEnd: arrowHeadSize },
      );

      const [sx, sy, c1x, c1y, c2x, c2y, ex, ey, ae] = arrow;
      // Calculate the tangent angle of the arrow as it enters the target box.
      // 'ae' is returned by curved-arrows as degrees, we convert it to radians.
      let angleInRads = (ae * Math.PI) / 180;

      // Start drawing at the calculated source anchor point
      g.moveTo(sx, sy);

      if (edge.type === "straight") {
        // For straight arrows, we ignore the bezier control points and draw a direct line to the end anchor
        g.lineTo(ex, ey);
        // We override the angle to perfectly match the straight line trajectory
        angleInRads = Math.atan2(ey - sy, ex - sx);
      } else {
        // Draw the bezier curve using the control points provided by the library
        g.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      }

      // Apply the stroke color to the edge path
      g.stroke({ width: 2, color: 0x9ca3af }); // Tailwind gray-400

      // Draw arrow head using the same rotation matrix math as above
      const rotatePoint = (x: number, y: number) => ({
        x: x * Math.cos(angleInRads) - y * Math.sin(angleInRads),
        y: x * Math.sin(angleInRads) + y * Math.cos(angleInRads),
      });

      // Here the arrowhead is pushed slightly off-center depending on the curve angle
      const p1 = rotatePoint(0, -arrowHeadSize);
      const p2 = rotatePoint(arrowHeadSize * 2, 0);
      const p3 = rotatePoint(0, arrowHeadSize);

      // Draw and fill the triangle
      g.moveTo(ex + p1.x, ey + p1.y);
      g.lineTo(ex + p2.x, ey + p2.y);
      g.lineTo(ex + p3.x, ey + p3.y);
      g.fill({ color: 0x9ca3af });
    });
  }, []);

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
