import { WinterSnow } from '@solstice-ui/react/winter-snow';

export function App() {
  return (
    <main>
      <WinterSnow
        preset="balanced"
        activeWindow={{ from: '12-01', to: '01-01' }}
        storageKey="solstice-winter-snow"
      />
      <div data-snow-pile className="rounded-2xl border p-4">
        <div data-snow-frost="medium" className="relative overflow-hidden rounded-xl p-4">
          原有内容保持完全可交互，下雪与结霜层不拦截任何点击事件。
        </div>
      </div>
    </main>
  );
}
