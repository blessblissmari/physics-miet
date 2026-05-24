import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

const SIMS = [
  { path: "/projectile", title: "Баллистика", cat: "Механика" },
  { path: "/pendulum", title: "Простой маятник", cat: "Колебания" },
  { path: "/spring-pendulum", title: "Пружинный маятник", cat: "Колебания" },
  { path: "/coupled-pendula", title: "Связанные маятники", cat: "Колебания" },
  { path: "/inclined-plane", title: "Наклонная плоскость", cat: "Механика" },
  { path: "/collision", title: "Столкновения", cat: "Механика" },
  { path: "/newton-cradle", title: "Маятник Ньютона", cat: "Механика" },
  { path: "/circular-motion", title: "Движение по окружности", cat: "Механика" },
  { path: "/lever", title: "Рычаг", cat: "Механика" },
  { path: "/buoyancy", title: "Выталкивающая сила", cat: "Механика" },
  { path: "/interference", title: "Интерференция волн", cat: "Волны" },
  { path: "/doppler", title: "Эффект Доплера", cat: "Волны" },
  { path: "/lorentz-force", title: "Сила Лоренца", cat: "Электродинамика" },
  { path: "/refraction", title: "Преломление света", cat: "Оптика" },
  { path: "/ohms-law", title: "Закон Ома", cat: "Электродинамика" },
];

export default function Layout() {
  const loc = useLocation();
  const onHome = loc.pathname === "/";
  return (
    <div className="min-h-screen flex">
      {!onHome && (
        <aside className="w-64 shrink-0 border-r border-[var(--color-line)] bg-[var(--color-panel)] p-4 overflow-y-auto">
          <Link to="/" className="flex items-center gap-2 mb-6 group">
            <div className="w-8 h-8 rounded-md bg-[var(--color-accent)] grid place-items-center font-bold text-white">φ</div>
            <div>
              <div className="font-semibold text-sm">physics-miet</div>
              <div className="text-[10px] text-[var(--color-muted)]">живая физика</div>
            </div>
          </Link>
          <div className="space-y-1">
            {SIMS.map(s => (
              <NavLink key={s.path} to={s.path}
                className={({isActive}) =>
                  "block px-3 py-2 rounded-md text-sm transition " +
                  (isActive
                    ? "bg-[var(--color-panel-2)] text-[var(--color-accent)] border border-[var(--color-line)] font-medium"
                    : "text-[var(--color-text)] hover:bg-[var(--color-panel-2)]")
                }>
                {s.title}
              </NavLink>
            ))}
          </div>
        </aside>
      )}
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}

export { SIMS };
