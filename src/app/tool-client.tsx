'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ToolShell, ImportExport, useTool, useTheme, useUrlState } from '@itsjust/core';
import {
  toolConfig,
  templateBaseVersion,
  animationTool,
  ToolCanvas,
  ToolToolbar,
  ToolSidebar,
  generateFullCss,
  addKeyframe,
  type AnimationState,
} from '@/tool';
import '@/tool/animation.css';

/**
 * Real keyboard shortcuts for the CSS Animation Generator.
 * (Ctrl+Z/Ctrl+Y/Ctrl+B/Ctrl+S/Ctrl+? are handled by the ToolShell core.)
 *  - Ctrl+Shift+C  copy generated CSS to the clipboard
 *  - Ctrl+E        export the current state as JSON
 *  - Ctrl+D        toggle dark mode
 */
function useAnimationShortcuts(options: {
  onCopyCss: () => void;
  onExportJson: () => void;
  onToggleTheme: () => void;
}) {
  const { onCopyCss, onExportJson, onToggleTheme } = options;
  const copyRef = useRef(onCopyCss);
  const exportRef = useRef(onExportJson);
  const themeRef = useRef(onToggleTheme);
  useEffect(() => {
    copyRef.current = onCopyCss;
  }, [onCopyCss]);
  useEffect(() => {
    exportRef.current = onExportJson;
  }, [onExportJson]);
  useEffect(() => {
    themeRef.current = onToggleTheme;
  }, [onToggleTheme]);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'c' && e.shiftKey) {
        e.preventDefault();
        copyRef.current();
      } else if (key === 'e') {
        e.preventDefault();
        exportRef.current();
      } else if (key === 'd') {
        e.preventDefault();
        themeRef.current();
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}

export default function ToolClient() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const tool = useTool<AnimationState>(animationTool, canvasRef);
  const setToolData = tool.state.setData;
  const showToast = tool.toast;
  const { resolvedTheme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth > 768 && toolConfig.features.sidebar
  );
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.title = toolConfig.name;
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const state = tool.state.data;

  const urlState = useUrlState({
    toolId: toolConfig.id,
    serialize: () => animationTool.serialize(tool.state.data),
    deserialize: animationTool.deserialize,
    onStateLoaded: (data) => setToolData(data as AnimationState),
    showToast,
  });

  const handleCopyCss = useCallback(async () => {
    try {
      const css = generateFullCss(tool.state.data);
      await navigator.clipboard.writeText(css);
      setCopied(true);
      showToast('CSS copied to clipboard', 'success');
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Copy failed';
      showToast(message, 'error');
    }
  }, [showToast, tool.state.data]);

  const handleExportJson = useCallback(() => {
    void tool.handleExport('json');
  }, [tool]);

  const handleToggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [setTheme, resolvedTheme]);

  useAnimationShortcuts({
    onCopyCss: handleCopyCss,
    onExportJson: handleExportJson,
    onToggleTheme: handleToggleTheme,
  });

  const handleReset = useCallback(() => {
    void tool.toolbarActions.onReset?.();
  }, [tool]);

  const handleAddKeyframe = useCallback(() => {
    setToolData((prev) => {
      const last = prev.keyframes[prev.keyframes.length - 1];
      const percent = last ? Math.max(1, Math.min(99, Math.round((last.percent * 5) / 10))) : 50;
      return addKeyframe(prev, percent);
    });
  }, [setToolData]);

  const toolbarContent = (
    <>
      <ToolToolbar
        state={state}
        onStateChange={(next) => setToolData(next)}
        onCopyCss={() => void handleCopyCss()}
        onReset={handleReset}
        copied={copied}
        onAddKeyframe={handleAddKeyframe}
      />
      <ImportExport
        formats={tool.supportedFormats}
        onExport={tool.handleExport}
        onImport={tool.importFromFile}
        isImporting={tool.isImporting}
        isExporting={tool.isExporting}
        onShare={() => urlState.createShareUrl(toolConfig.name)}
        isSharing={urlState.isSharing}
      />
    </>
  );

  const sidebarContent = (
    <ToolSidebar
      state={state}
      onStateChange={(next) => setToolData(next)}
      onUndo={() => tool.toolbarActions.onUndo?.()}
      onRedo={() => tool.toolbarActions.onRedo?.()}
      canUndo={tool.toolbarActions.canUndo ?? false}
      canRedo={tool.toolbarActions.canRedo ?? false}
    />
  );

  const canvasContent = <ToolCanvas state={state} canvasRef={canvasRef} />;

  const statusBarContent = (
    <>
      <span
        className={`status-slot status-slot-state ${tool.state.isDirty ? 'status-unsaved' : 'status-saved'}`}
      >
        {tool.state.isDirty ? (
          <>
            <span className="status-saving-dot" />
            Unsaved
          </>
        ) : tool.state.lastSaved ? (
          <>Saved {tool.state.lastSaved}</>
        ) : (
          'Ready'
        )}
      </span>
      <span className="status-slot status-slot-summary">{state.keyframes.length} keyframes</span>
      <span className="status-slot status-slot-tool-version">Tool v{toolConfig.version}</span>
      <span className="status-slot status-slot-template-version">
        Template v{templateBaseVersion}
      </span>
    </>
  );

  return (
    <ToolShell
      config={toolConfig}
      actions={tool.toolbarActions}
      sidebarOpen={sidebarOpen}
      onSidebarChange={setSidebarOpen}
      toolbar={toolbarContent}
      sidebar={sidebarContent}
      canvas={canvasContent}
      statusBar={statusBarContent}
    />
  );
}
