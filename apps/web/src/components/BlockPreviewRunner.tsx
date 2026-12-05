import { type ComponentType, useEffect, useState } from 'react';

type BlockPreviewModule = { default: ComponentType };

const blockPreviewLoaders = import.meta.glob<BlockPreviewModule>(
  '../../../../registry/blocks/*/preview.react.tsx',
);

function findBlockLoader(slug: string): (() => Promise<BlockPreviewModule>) | null {
  const suffix = `/registry/blocks/${slug}/preview.react.tsx`;
  for (const [path, load] of Object.entries(blockPreviewLoaders)) {
    if (path.endsWith(suffix)) {
      return load;
    }
  }
  return null;
}

export interface BlockPreviewRunnerProps {
  slug: string;
}

export default function BlockPreviewRunner({ slug }: BlockPreviewRunnerProps) {
  const [Component, setComponent] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const loader = findBlockLoader(slug);
    if (!loader) {
      setFailed(true);
      return;
    }

    let cancelled = false;
    loader()
      .then((mod) => {
        if (!cancelled) {
          if (mod?.default) {
            setComponent(() => mod.default);
          } else {
            setFailed(true);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (failed) {
    return (
      <div className="flex min-h-[320px] items-center justify-center p-8 text-sm text-muted-foreground">
        未能加载区块预览：{slug}
      </div>
    );
  }

  if (!Component) {
    return (
      <div className="flex min-h-[420px] items-center justify-center p-8 text-xs text-muted-foreground">
        正在加载响应式预览视口...
      </div>
    );
  }

  return <Component />;
}
