import { NodeType } from "@/store/use-canvas-store";

export interface ComponentTheme {
  backgroundColor: number;
  textColor: number;
  descriptionColor: number;
  badgeColor: number;
  borderColor: number;
}

export const defaultTheme: ComponentTheme = {
  backgroundColor: 0xffffff, // white
  textColor: 0x1f2937, // gray-800
  descriptionColor: 0x6b7280, // gray-500
  badgeColor: 0x9ca3af, // gray-400
  borderColor: 0xe5e7eb, // gray-200
};

export const componentThemes: Record<NodeType, ComponentTheme> = {
  input: {
    ...defaultTheme,
    borderColor: 0xf59e0b, // amber-500 (light orange border)
  },
  markdown: {
    ...defaultTheme,
    borderColor: 0xf59e0b,
  },
  agent: {
    ...defaultTheme,
    borderColor: 0x3b82f6, // blue-500
  },
  reddit: {
    ...defaultTheme,
    borderColor: 0xf43f5e, // rose-500
  },
  output: {
    ...defaultTheme,
    borderColor: 0x10b981, // emerald-500
  },
  custom: defaultTheme,
};

export function getThemeForNode(type: NodeType): ComponentTheme {
  return componentThemes[type] || defaultTheme;
}
