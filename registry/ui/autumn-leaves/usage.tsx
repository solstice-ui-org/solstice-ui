import { AutumnLeaves } from '@solstice-ui/react/autumn-leaves';

export function App() {
  return (
    <main>
      <AutumnLeaves
        preset="balanced"
        activeWindow={{ from: '09-22', to: '11-25' }}
        storageKey="solstice-autumn-leaves"
      />
      <div data-leaf-pile className="rounded-2xl border p-5">
        银杏与秋叶会沿圆角肩部切线方向自然贴合停驻，不遮挡内部内容。
      </div>
    </main>
  );
}
