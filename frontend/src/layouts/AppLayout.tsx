import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-private text-ink">
      <div className="pointer-events-none fixed inset-0 surface-grid opacity-80" />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-[linear-gradient(180deg,rgba(255,255,255,.62),transparent)]" />
      <Navbar />
      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
