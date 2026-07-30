import { type PixiReactElementProps } from "@pixi/react";
import { type Viewport } from "pixi-viewport";

import * as PIXI from "pixi.js";

declare module "@pixi/react" {
  interface PixiElements {
    pixiViewport: PixiReactElementProps<typeof Viewport>;
    pixiGraphics: PixiReactElementProps<typeof PIXI.Graphics>;
  }
}
