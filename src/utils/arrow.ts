export interface ObstacleRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ArrowType = 'straight' | 'curved' | 'step';

export interface GetArrowPathProps {
  source: HTMLElement | { x: number; y: number; width: number; height: number };
  target: HTMLElement | { x: number; y: number; width: number; height: number };
  type: ArrowType;
  obstacles?: ObstacleRect[];
}

// ---------------------------------------------------------------------------
// [COLLISION DETECTION]
// Checks if a straight line segment between p1 and p2 intersects with a given rectangular obstacle.
// This is used during the Breadth-First Search (BFS) to prevent the path from crossing through nodes.
// ---------------------------------------------------------------------------
function lineIntersectsRect(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  rect: ObstacleRect
): boolean {
  const pad = 4;
  const rx = rect.x - pad;
  const ry = rect.y - pad;
  const rw = rect.width + pad * 2;
  const rh = rect.height + pad * 2;

  if (
    p1.x > rx && p1.x < rx + rw && p1.y > ry && p1.y < ry + rh &&
    p2.x > rx && p2.x < rx + rw && p2.y > ry && p2.y < ry + rh
  ) {
    return true;
  }

  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);

  if (p1.x === p2.x) { // Vertical segment
    if (p1.x > rx && p1.x < rx + rw) {
      return minY < ry + rh && maxY > ry;
    }
    return false;
  }
  if (p1.y === p2.y) { // Horizontal segment
    if (p1.y > ry && p1.y < ry + rh) {
      return minX < rx + rw && maxX > rx;
    }
    return false;
  }

  return false;
}

// ---------------------------------------------------------------------------
// [PATH SIMPLIFICATION]
// After the BFS finds a grid path, it will contain many small, redundant collinear steps.
// This function removes points that lie on the same straight horizontal or vertical line,
// reducing the path to just its critical corner turning points.
// ---------------------------------------------------------------------------
function simplifyPoints(points: { x: number; y: number }[]): { x: number; y: number }[] {
  if (points.length <= 2) return points;

  // Remove consecutive duplicates
  const unique: { x: number; y: number }[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const last = unique[unique.length - 1];
    if (Math.abs(p.x - last.x) > 0.1 || Math.abs(p.y - last.y) > 0.1) {
      unique.push(p);
    }
  }

  if (unique.length <= 2) return unique;

  // Remove collinear points (horizontal/vertical)
  const simplified: { x: number; y: number }[] = [unique[0]];
  for (let i = 1; i < unique.length - 1; i++) {
    const prev = simplified[simplified.length - 1];
    const curr = unique[i];
    const next = unique[i + 1];

    const isCollinearX = Math.abs(prev.x - curr.x) < 0.1 && Math.abs(curr.x - next.x) < 0.1;
    const isCollinearY = Math.abs(prev.y - curr.y) < 0.1 && Math.abs(curr.y - next.y) < 0.1;

    if (!isCollinearX && !isCollinearY) {
      simplified.push(curr);
    }
  }
  simplified.push(unique[unique.length - 1]);
  return simplified;
}

// ---------------------------------------------------------------------------
// [CORNER ROUNDING]
// Takes a path of sharp 90-degree orthogonal corners and rounds them into smooth bezier curves.
// It converts `L` (LineTo) corners into `Q` (QuadraticCurveTo) SVG commands.
// ---------------------------------------------------------------------------
function pointsToSmoothPath(points: { x: number; y: number }[], r: number): string {
  const simplified = simplifyPoints(points);
  if (simplified.length === 0) return '';
  if (simplified.length === 1) return `M ${simplified[0].x} ${simplified[0].y}`;
  if (simplified.length === 2) return `M ${simplified[0].x} ${simplified[0].y} L ${simplified[1].x} ${simplified[1].y}`;

  let path = `M ${simplified[0].x} ${simplified[0].y}`;
  
  for (let i = 1; i < simplified.length - 1; i++) {
    const prev = simplified[i - 1];
    const curr = simplified[i];
    const next = simplified[i + 1];

    const d1 = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2);
    const d2 = Math.sqrt((next.x - curr.x) ** 2 + (next.y - curr.y) ** 2);

    const currentR = Math.min(r, d1 / 2, d2 / 2);

    if (currentR > 0) {
      const ax = curr.x - (curr.x - prev.x) * (currentR / d1);
      const ay = curr.y - (curr.y - prev.y) * (currentR / d1);
      
      const bx = curr.x + (next.x - curr.x) * (currentR / d2);
      const by = curr.y + (next.y - curr.y) * (currentR / d2);

      path += ` L ${ax} ${ay} Q ${curr.x} ${curr.y}, ${bx} ${by}`;
    } else {
      path += ` L ${curr.x} ${curr.y}`;
    }
  }

  const last = simplified[simplified.length - 1];
  path += ` L ${last.x} ${last.y}`;
  return path;
}

// ---------------------------------------------------------------------------
// [ORTHOGONAL PATH ROUTING ALGORITHM]
// This is the core engine for calculating orthogonal "step" arrows.
// It determines the best starting/ending faces on the bounding boxes, creates a navigation grid,
// and runs a BFS to find the shortest path that avoids obstacles.
// ---------------------------------------------------------------------------
export function getArrowPath({ source, target, type, obstacles = [] }: GetArrowPathProps): string {
  // Helper function to extract bounding box dimensions from either an HTML element or a raw data object.
  // We use this because `source` and `target` could be actual DOM nodes or just abstract state objects.
  const getBox = (val: any) => {
    if (val && typeof val.getBoundingClientRect === 'function') {
      const rect = val.getBoundingClientRect();
      return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
    }
    return {
      x: val?.x ?? 0,
      y: val?.y ?? 0,
      width: val?.width ?? 0,
      height: val?.height ?? 0,
    };
  };

  const sBox = getBox(source);
  const tBox = getBox(target);

  // Calculates the absolute center coordinates for all four faces (top, bottom, left, right) of a bounding box.
  // These act as the candidate anchor points for the arrow to connect to.
  const getFaceCenters = (box: any) => [
    { x: box.x + box.width / 2, y: box.y, dir: 'up' },
    { x: box.x + box.width / 2, y: box.y + box.height, dir: 'down' },
    { x: box.x, y: box.y + box.height / 2, dir: 'left' },
    { x: box.x + box.width, y: box.y + box.height / 2, dir: 'right' }
  ];

  const sPoints = getFaceCenters(sBox);
  const tPoints = getFaceCenters(tBox);

  let bestS = sPoints[0];
  let bestT = tPoints[0];
  let minDist = Infinity;

  // We calculate the Euclidean distance between every source face and every target face.
  // The pair with the absolute shortest straight-line distance wins and becomes our starting/ending anchors.
  for (const sp of sPoints) {
    for (const tp of tPoints) {
      const dx = tp.x - sp.x;
      const dy = tp.y - sp.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDist) {
        minDist = dist;
        bestS = sp;
        bestT = tp;
      }
    }
  }

  const start = { x: bestS.x, y: bestS.y };
  const end = { x: bestT.x, y: bestT.y };

  if (type === 'straight') {
    return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  }

  if (type === 'curved') {
    const offset = Math.min(100, minDist * 0.3);
    const cp1 = { x: start.x, y: start.y };
    const cp2 = { x: end.x, y: end.y };

    if (bestS.dir === 'up') cp1.y -= offset;
    else if (bestS.dir === 'down') cp1.y += offset;
    else if (bestS.dir === 'left') cp1.x -= offset;
    else if (bestS.dir === 'right') cp1.x += offset;

    if (bestT.dir === 'up') cp2.y -= offset;
    else if (bestT.dir === 'down') cp2.y += offset;
    else if (bestT.dir === 'left') cp2.x -= offset;
    else if (bestT.dir === 'right') cp2.x += offset;

    return `M ${start.x} ${start.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${end.x} ${end.y}`;
  }

  // Filter out source and target boxes from obstacle list to allow exit/entry
  const activeObstacles = obstacles.filter((obs) => {
    const isSource = Math.abs(obs.x - sBox.x) < 2 && Math.abs(obs.y - sBox.y) < 2;
    const isTarget = Math.abs(obs.x - tBox.x) < 2 && Math.abs(obs.y - tBox.y) < 2;
    return !isSource && !isTarget;
  });

  // `pad` defines how far the arrow must travel straight outwards from the box before it is allowed to turn.
  // This ensures the arrow doesn't immediately clip into the corner of the node it is connected to.
  const pad = 40; // clearance margin

  // Enforce perpendicular start/end steps
  // We offset the true start/end points by `pad` in the direction of their face's normal.
  const startPad = { ...start };
  if (bestS.dir === 'left') startPad.x -= pad;
  else if (bestS.dir === 'right') startPad.x += pad;
  else if (bestS.dir === 'up') startPad.y -= pad;
  else if (bestS.dir === 'down') startPad.y += pad;

  const endPad = { ...end };
  if (bestT.dir === 'left') endPad.x -= pad;
  else if (bestT.dir === 'right') endPad.x += pad;
  else if (bestT.dir === 'up') endPad.y -= pad;
  else if (bestT.dir === 'down') endPad.y += pad;

  // Construct grid coordinates
  // We collect all critical X and Y coordinates (start, end, obstacle corners) 
  // into Sets to form a non-uniform 2D grid for the BFS algorithm.
  const xs = new Set<number>([start.x, startPad.x, endPad.x, end.x]);
  const ys = new Set<number>([start.y, startPad.y, endPad.y, end.y]);

  for (const obs of activeObstacles) {
    xs.add(obs.x - pad);
    xs.add(obs.x + obs.width + pad);
    ys.add(obs.y - pad);
    ys.add(obs.y + obs.height + pad);
  }

  // Sort the grid coordinates so we can traverse them logically step by step
  const sortedXs = Array.from(xs).sort((a, b) => a - b);
  const sortedYs = Array.from(ys).sort((a, b) => a - b);

  // Find the grid indices of our start and end padding points
  const startIdxX = sortedXs.indexOf(startPad.x);
  const startIdxY = sortedYs.indexOf(startPad.y);
  const endIdxX = sortedXs.indexOf(endPad.x);
  const endIdxY = sortedYs.indexOf(endPad.y);

  // ---------------------------------------------------------------------------
  // [BREADTH-FIRST SEARCH (BFS)]
  // We explore the grid outward from the start point to find the shortest
  // unblocked path to the end point.
  // ---------------------------------------------------------------------------
  // BFS Queue: [xIdx, yIdx, pathPoints]
  const queue: [number, number, { x: number; y: number }[]][] = [];
  queue.push([startIdxX, startIdxY, [start, startPad]]);

  const visited = new Set<string>();
  visited.add(`${startIdxX},${startIdxY}`);

  let pathFound: { x: number; y: number }[] | null = null;

  while (queue.length > 0) {
    const [cx, cy, currentPath] = queue.shift()!;

    if (cx === endIdxX && cy === endIdxY) {
      pathFound = [...currentPath, end];
      break;
    }

    const currentCoord = { x: sortedXs[cx], y: sortedYs[cy] };

    // Move to adjacent grid points (up, down, left, right)
    const moves = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];

    for (const [nx, ny] of moves) {
      if (nx < 0 || nx >= sortedXs.length || ny < 0 || ny >= sortedYs.length) continue;

      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;

      const nextCoord = { x: sortedXs[nx], y: sortedYs[ny] };

      // Check if line segment intersects any obstacle
      // If it collides with a node, this path is immediately abandoned
      let intersects = false;
      for (const obs of activeObstacles) {
        if (lineIntersectsRect(currentCoord, nextCoord, obs)) {
          intersects = true;
          break;
        }
      }

      if (!intersects) {
        visited.add(key);
        // Push the new coordinate to the path and enqueue it for further exploration
        queue.push([nx, ny, [...currentPath, nextCoord]]);
      }
    }
  }

  const borderRadius = 10;

  if (pathFound && pathFound.length >= 2) {
    return pointsToSmoothPath(pathFound, borderRadius);
  }

  // Fallback to simple smooth step route if BFS path fails to find a route
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  let fallbackPoints: { x: number; y: number }[] = [];
  if (bestS.dir === 'left' || bestS.dir === 'right') {
    fallbackPoints = [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
  } else {
    fallbackPoints = [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
  }
  return pointsToSmoothPath(fallbackPoints, borderRadius);
}
