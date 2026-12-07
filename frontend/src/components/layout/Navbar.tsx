import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Shield } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { api } from '../../services/api';
import { useAuthUser } from '../../hooks/useAuthUser';

const nav = [
  { to: '/search', label: 'Giảng Viên' },
  { to: '/compare', label: 'So Sánh' },
  { to: '/universities', label: 'Đại Học' },
  { to: '/review', label: 'Đánh Giá' },
  { to: '/request', label: 'Thêm Mới' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const user = useAuthUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    api.logout();
    queryClient.clear();
    setOpen(false);
    navigate('/auth', { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-private/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 font-black tracking-tight text-ink">
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-ink bg-ink text-white">
            <Shield size={19} />
          </span>
          <span>HEHE</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive
                  ? 'text-sm font-bold text-ink'
                  : 'text-sm font-semibold text-muted transition hover:text-ink'
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive
                  ? 'text-sm font-bold text-ink'
                  : 'text-sm font-semibold text-muted transition hover:text-ink'
              }
            >
              Bảng cá nhân
            </NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                isActive
                  ? 'text-sm font-bold text-ink'
                  : 'text-sm font-semibold text-muted transition hover:text-ink'
              }
            >
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="max-w-40 truncate text-sm font-bold text-charcoal">
                {user.nickname ?? user.email}
              </span>
              <Button variant="ghost" className="h-10 px-4 py-0" onClick={handleLogout} aria-label="Đăng xuất">
                <LogOut size={16} />
                Đăng xuất
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button className="py-2.5">Đăng nhập</Button>
            </Link>
          )}
        </div>

        <button
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Mở menu điều hướng"
        >
          <Menu size={18} />
        </button>
      </div>

      {open && (
        <div className="space-y-2 border-t border-line bg-private px-4 pb-4 md:hidden">
          {nav.map((item) => (
            <Link
              className="block rounded-2xl px-3 py-3 text-sm font-semibold text-muted hover:bg-white hover:text-ink"
              to={item.to}
              key={item.to}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {user && (
            <Link
              className="block rounded-2xl px-3 py-3 text-sm font-semibold text-muted hover:bg-white hover:text-ink"
              to="/dashboard"
              onClick={() => setOpen(false)}
            >
              Bảng cá nhân
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              className="block rounded-2xl px-3 py-3 text-sm font-semibold text-muted hover:bg-white hover:text-ink"
              to="/admin"
              onClick={() => setOpen(false)}
            >
              Quản trị
            </Link>
          )}
          {user ? (
            <button
              className="block w-full rounded-2xl bg-[#ededeb] px-3 py-3 text-left text-sm font-bold text-ink"
              onClick={handleLogout}
              type="button"
            >
              Đăng xuất {user.nickname ?? user.email}
            </button>
          ) : (
            <Link
              className="block rounded-2xl bg-ink px-3 py-3 text-sm font-bold text-white"
              to="/auth"
              onClick={() => setOpen(false)}
            >
              Đăng nhập
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
