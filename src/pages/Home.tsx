import { Link } from "react-router-dom";
import { SIMS } from "../components/Layout";

const CATS = ["Механика", "Колебания", "Волны", "Электродинамика", "Оптика"];

export default function Home() {
  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-400 to-sky-500 grid place-items-center font-bold text-zinc-900 text-xl">φ</div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">physics-miet</h1>
            <div className="text-sm text-[var(--color-muted)]">живые стенды по физике · современная графика · честные модели</div>
          </div>
        </div>
        <p className="text-[var(--color-muted)] max-w-2xl leading-relaxed">
          Интерактивные симуляции, переосмысленные с акцентом на честную физику и живую визуализацию.
          Векторы сил, фазовые портреты, частицы, поля — то, чего не хватает классическим школьным апплетам.
        </p>
      </header>

      {CATS.map(cat => {
        const items = SIMS.filter(s => s.cat === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">{cat}</h2>
              <div className="flex-1 h-px bg-[var(--color-line)]" />
              <span className="text-xs text-[var(--color-muted)]">{items.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {items.map(s => (
                <Link key={s.path} to={s.path}
                  className="panel card-hover p-4 block group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="tag">{s.cat}</span>
                    <span className="text-[var(--color-muted)] group-hover:text-[var(--color-accent)] transition">→</span>
                  </div>
                  <div className="font-medium">{s.title}</div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <footer className="mt-12 pt-6 border-t border-[var(--color-line)] text-xs text-[var(--color-muted)]">
        вдохновлено walter-fendt.de · physics-miet · MIT
      </footer>
    </div>
  );
}
