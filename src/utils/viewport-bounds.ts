import { Viewport as PixiViewport } from "pixi-viewport";

/**
 * Calculates whether the current viewport is looking completely outside of the actual content boundaries.
 * Returns true if the viewport is completely off-screen, false otherwise.
 */
export function checkIsOffScreen(viewport: PixiViewport, sceneContainer: any): boolean {
  if (!sceneContainer) {
    return false;
  }

  // PixiJS natively calculates and caches the boundaries of all objects inside a container.
  // Calling getLocalBounds() is extremely fast (O(1) with caching) compared to manually looping over nodes.
  const bounds = sceneContainer.getLocalBounds();

  if (bounds.width === 0 && bounds.height === 0) {
    return false;
  }

  const minX = bounds.x;
  const minY = bounds.y;
  const maxX = bounds.x + bounds.width;
  const maxY = bounds.y + bounds.height;

  return (
    viewport.left > maxX ||
    viewport.right < minX ||
    viewport.top > maxY ||
    viewport.bottom < minY
  );
}
