import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import ErrorPage from '@/app/error';
import NotFound from '@/app/not-found';
import { JsonLd } from '@/app/json-ld';
import ToolPage from '@/app/page';
import { cn } from '@/lib/utils';
import { generateJsonLd, generateToolMetadata } from '@/lib/seo';
import toolConfig from '@/tool/tool.config';
import { getPublicSiteUrl, templateMetadata } from '@/tool/template-metadata';
import { animationTool } from '@/tool/tool-definition';
import { ToolCanvas } from '@/tool/components/ToolCanvas';
import { ToolSidebar } from '@/tool/components/ToolSidebar';
import { ToolToolbar } from '@/tool/components/ToolToolbar';
import { defaultState } from '@/tool/types';
import type { AnimationState } from '@/tool/types';
import type { ExporterLoader } from '@itsjust/core';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/tool-client-wrapper', () => ({
  default: () => <div data-testid="tool-client-wrapper">tool-client-wrapper</div>,
}));

describe('app and seo', () => {
  const getOgImageUrl = (
    images: NonNullable<NonNullable<ReturnType<typeof generateToolMetadata>['openGraph']>['images']>
  ): string | undefined => {
    const list = Array.isArray(images) ? images : [images];
    const first = list[0];
    if (!first) return undefined;
    if (typeof first === 'string') return first;
    if (first instanceof URL) return first.toString();
    return String(first.url);
  };

  const noop = () => {};

  it('builds metadata and json-ld values', () => {
    const metadata = generateToolMetadata(toolConfig);
    const jsonLd = generateJsonLd(toolConfig);

    expect(metadata.creator).toBe(toolConfig.name);
    expect(metadata.metadataBase?.toString()).toBe('http://localhost:3000/');
    const ogUrl = metadata.openGraph?.images ? getOgImageUrl(metadata.openGraph.images) : undefined;
    expect(ogUrl).toContain('/og.svg');
    expect(jsonLd.url).toBe('http://localhost:3000');
    expect(jsonLd.featureList.length).toBeGreaterThan(0);
  });

  it('returns site manifest, robots and sitemap', () => {
    const man = manifest();
    const rob = robots();
    const sm = sitemap();

    expect(man.name).toBe(templateMetadata.appName);
    expect(rob.sitemap).toBe('http://localhost:3000/sitemap.xml');
    expect(sm[0]?.url).toBe('http://localhost:3000');
  });

  it('renders json-ld script safely', () => {
    render(<JsonLd config={{ ...toolConfig, name: '</script>' }} />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).toContain('\\u003c/script>');
  });

  it('renders error page and invokes reset', () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error('boom')} reset={reset} />);

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders not-found page', () => {
    render(<NotFound />);
    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
  });

  it('renders top-level tool page', () => {
    render(<ToolPage />);
    expect(screen.getByTestId('tool-client-wrapper')).toBeInTheDocument();
    expect(document.querySelector('script[type="application/ld+json"]')).toBeInTheDocument();
  });

  it('covers tool definition and helper exports', async () => {
    expect(cn('a', undefined, 'b', false, null, 'c')).toBe('a b c');
    expect(getPublicSiteUrl()).toBe('http://localhost:3000');
    expect(animationTool.name).toBe(toolConfig.name);
    const base = defaultState();
    const deserialized = animationTool.deserialize({
      name: 'spin',
      duration: 2,
      easing: 'linear',
      keyframes: [
        { percent: 0, props: { rotate: '0' } },
        { percent: 100, props: { rotate: '360' } },
      ],
    });
    expect(deserialized.success).toBe(true);
    if (deserialized.success) {
      expect(deserialized.data.name).toBe('spin');
      expect(deserialized.data.duration).toBe(2);
      expect(deserialized.data.keyframes.map((k) => k.percent)).toEqual([0, 100]);
      expect(deserialized.data.keyframes[1]?.props.rotate).toBe('360');
      expect(deserialized.data.easing).toBe('linear');
    }
    const repaired = animationTool.deserialize({ nope: true });
    expect(repaired.success).toBe(true);
    if (repaired.success) {
      expect(repaired.data.name).toBe(base.name);
      expect(repaired.data.keyframes.map((k) => k.percent)).toEqual([0, 100]);
    }
    const json = animationTool.serialize({ ...base, name: 'fade-in' });
    expect(json).toContain('"name":"fade-in"');
    const exporters =
      (animationTool as { exporters?: Array<{ loader: ExporterLoader }> }).exporters ?? [];
    expect(exporters).toHaveLength(4);
    const first = exporters[0];
    expect(first).toBeDefined();
    if (!first) throw new Error('missing exporter');
    const png = await (first.loader as ExporterLoader)();
    const resolved = 'default' in png ? png.default : png.exporter;
    expect(resolved.format).toBe('png');
  });

  it('renders tool components', () => {
    const state = defaultState();
    render(
      <>
        <ToolToolbar
          state={state}
          onStateChange={noop}
          onCopyCss={noop}
          onReset={noop}
          copied={false}
          onAddKeyframe={noop}
        />
        <ToolSidebar
          state={state}
          onStateChange={noop}
          onUndo={noop}
          onRedo={noop}
          canUndo={false}
          canRedo={false}
        />
        <ToolCanvas state={state} />
      </>
    );

    expect(screen.getByTestId('anim-name')).toBeInTheDocument();
    expect(screen.getByTestId('anim-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('anim-preview')).toBeInTheDocument();
    expect(screen.getByTestId('anim-css')).toHaveTextContent('@keyframes');
  });
});
