import { SummerFireflies } from '@solstice-ui/react/summer-fireflies';

export function App() {
  return (
    <main>
      <SummerFireflies
        preset="balanced"
        activeWindow={{ from: '06-15', to: '08-31' }}
        storageKey="solstice-summer-fireflies"
      />
      <div data-firefly-attract className="rounded-2xl border p-5">
        萤火会轻柔环绕标记容器的边角，并在指针靠近时自然避让。
      </div>
    </main>
  );
}
