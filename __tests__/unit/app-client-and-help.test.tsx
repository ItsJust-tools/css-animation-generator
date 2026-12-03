import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();
const mockCreateShareUrl = vi.fn();
const mockToolbarActions = {
  canUndo: true,
  canRedo: false,
  onUndo: vi.fn(),
  onRedo: vi.fn(),
  onReset: vi.fn(),
};

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: {
        name: 'fade-in',
        duration: 1,
        delay: 0,
        easing: 'ease-out',
        direction: 'normal',
        iterations: 1,
        fillMode: 'both',
        keyframes: [
          { percent: 0, props: { opacity: '0' } },
          { percent: 100, props: { opacity: '1' } },
        ],
      },
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
    },
    toast: mockToast,
    supportedFormats: ['json'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
    isExporting: false,
    toolbarActions: mockToolbarActions,
  }),
  useTheme: () => ({
    resolvedTheme: 'light',
    setTheme: vi.fn(),
  }),
  useUrlState: () => ({
    createShareUrl: mockCreateShareUrl,
    isSharing: false,
  }),
}));

vi.mock('@/tool', async () => {
  const { default: realToolConfig, templateBaseVersion } = await import('@/tool/tool.config');
  const { animationTool } = await import('@/tool/tool-definition');
  const { ToolCanvas } = await import('@/tool/components/ToolCanvas');
  const { ToolToolbar } = await import('@/tool/components/ToolToolbar');
  const { ToolSidebar } = await import('@/tool/components/ToolSidebar');
  const { addKeyframe } = await import('@/tool/animation-logic');
  return {
    toolConfig: realToolConfig,
    templateBaseVersion,
    animationTool,
    ToolCanvas,
    ToolToolbar,
    ToolSidebar,
    addKeyframe,
    generateFullCss: vi.fn(
      (state: { name?: string }) =>
        `.${state?.name ?? 'x'} { animation: ${state?.name ?? 'x'} 1s ease-out; }`
    ),
  };
});

describe('app client and help page', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    mockHandleExport.mockReset();
    mockCreateShareUrl.mockReset();
    mockCreateShareUrl.mockResolvedValue(
      'https://css-animation-generator.itsjust.tools/?state=abc'
    );
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    window.history.replaceState(null, '', 'http://localhost:3000/');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('renders the animation tool UI with toolbar, sidebar and canvas', () => {
    render(<ToolClient />);
    expect(screen.getByTestId('anim-name')).toBeInTheDocument();
    expect(screen.getByTestId('anim-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('anim-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('anim-css')).toHaveTextContent('@keyframes fade-in');
    expect(screen.getByText('Saved just now')).toHaveTextContent('Saved just now');
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);
    fireEvent.click(screen.getByText('trigger-share'));
    expect(mockCreateShareUrl).toHaveBeenCalledWith('CSS Animation Generator');
  });

  it('copies generated CSS to the clipboard via Copy CSS', async () => {
    render(<ToolClient />);
    fireEvent.click(screen.getByTestId('copy-css'));
    await act(async () => {});
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    const written = (navigator.clipboard.writeText as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0] as string;
    expect(written).toContain('.fade-in {');
    expect(mockToast).toHaveBeenCalledWith('CSS copied to clipboard', 'success');
  });

  it('runs the real Ctrl+Shift+C copy shortcut', async () => {
    render(<ToolClient />);
    fireEvent.keyDown(window, { key: 'c', ctrlKey: true, shiftKey: true });
    await act(async () => {});
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it('runs the real Ctrl+E export shortcut', () => {
    render(<ToolClient />);
    fireEvent.keyDown(window, { key: 'e', ctrlKey: true });
    expect(mockHandleExport).toHaveBeenCalledWith('json');
  });

  it('applies a preset from the toolbar', () => {
    render(<ToolClient />);
    fireEvent.click(screen.getByTestId('preset-spin'));
    expect(mockSetData).toHaveBeenCalled();
  });
});
