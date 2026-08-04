import { NodeType } from "@/store/use-canvas-store";

export interface ComponentTheme {
  backgroundColor: number;
  textColor: number;
  descriptionColor: number;
  badgeColor: number;
  borderColor: number;
}

export const defaultTheme: ComponentTheme = {
  backgroundColor: 0x1f2937,
  textColor: 0xffffff,
  descriptionColor: 0x9ca3af,
  badgeColor: 0x6b7280,
  borderColor: 0x374151,
};

export const componentThemes: Record<NodeType, ComponentTheme> = {
  system: {
    ...defaultTheme,
    backgroundColor: 0x1e40af, // blue-800
  },
  container: {
    ...defaultTheme,
    backgroundColor: 0x166534, // green-800
  },
  component: {
    ...defaultTheme,
    backgroundColor: 0x86198f, // fuchsia-800
  },
  actor: {
    ...defaultTheme,
    backgroundColor: 0x991b1b, // red-800
  },
  custom: defaultTheme,
};

export function getThemeForNode(type: NodeType): ComponentTheme {
  return componentThemes[type] || defaultTheme;
}
