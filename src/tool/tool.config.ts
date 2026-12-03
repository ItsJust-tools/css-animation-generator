import type { ToolConfig } from '@itsjust/core';
import packageJson from '../../package.json';

export const templateBaseVersion = packageJson.version;

const toolConfig = {
  id: 'css-animation-generator',
  name: 'CSS Animation Generator',
  description:
    '100% client-side CSS animation generator: build @keyframes with a live preview, easing presets, and ready-to-paste CSS output.',
  version: '1.0.0',
  exportFormats: ['json', 'png', 'jpeg', 'webp', 'pdf'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    sidebar: true,
    statusBar: true,
    darkMode: true,
  },
  theme: {
    accent: '#8b5cf6',
    accentHover: '#7c3aed',
    accentSubtle: 'rgba(139, 92, 246, 0.1)',
    brand: 'CSS Animation Generator',
    icon: '\u{1F3AC}',
  },
  shortcuts: [
    {
      title: 'CSS Animation Generator',
      shortcuts: [
        {
          keys: 'Ctrl+Shift+C',
          label: 'Copy CSS',
          description: 'Copy the generated @keyframes CSS to the clipboard',
        },
      ],
    },
  ],
} satisfies ToolConfig;

export default toolConfig;
