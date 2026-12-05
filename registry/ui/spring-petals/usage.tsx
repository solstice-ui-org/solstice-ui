import { SpringPetals } from '@solstice-ui/react/spring-petals';

export function App() {
  return (
    <main>
      <SpringPetals
        preset="balanced"
        activeWindow={{ from: '03-15', to: '04-20' }}
        storageKey="solstice-spring-petals"
      />
      <div data-petal-rest className="rounded-2xl border p-4">
        <div data-petal-glow="light" className="relative overflow-hidden rounded-xl p-4">
          花瓣会沿圆角顶边短暂栖落并随微风起飞，不拦截任何点击交互。
        </div>
      </div>
    </main>
  );
}
