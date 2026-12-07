import { LockKeyhole, UserRound } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { api, getApiErrorMessage } from '../services/api';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = typeof location.state === 'object' && location.state && 'from' in location.state
    ? String(location.state.from)
    : '';
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submittedUsername, setSubmittedUsername] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedUsername = username.trim();

    if (trimmedUsername.length < 3) {
      setError('Tên đăng nhập phải có ít nhất 3 ký tự.');
      return;
    }

    if (password.length < 3) {
      setError('Mật khẩu phải có ít nhất 3 ký tự.');
      return;
    }

    setError('');
    setSubmittedUsername('');
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const result = await api.login({ identifier: trimmedUsername, password });
        navigate(from || result.redirectTo);
        return;
      }

      await api.register({ nickname: trimmedUsername, password });
      setSubmittedUsername(trimmedUsername);
      setPassword('');
      setMode('login');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setSubmittedUsername('');
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-8 md:grid-cols-2">
      <div className="self-center">
        <p className="editorial-eyebrow">Tài khoản</p>
        <h1 className="page-title mt-3">Đăng nhập khi bạn cần</h1>
        <p className="mt-5 max-w-md leading-7 text-charcoal">
          Bạn vẫn có thể xem và gửi đánh giá ẩn danh mà không cần đăng nhập. Đăng nhập để lưu giảng viên,
          lưu đánh giá, chỉnh sửa đánh giá của mình và dùng các tính năng cá nhân.
        </p>
      </div>
      <Card>
        <div className="mb-6 flex gap-2 rounded-full border border-line bg-[#f2f2ef] p-1">
          <button
            className={`flex-1 rounded-full py-2 text-sm font-bold transition ${
              mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
            onClick={() => switchMode('login')}
            type="button"
          >
            Đăng nhập
          </button>
          <button
            className={`flex-1 rounded-full py-2 text-sm font-bold transition ${
              mode === 'register' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
            onClick={() => switchMode('register')}
            type="button"
          >
            Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'login' ? (
            <>
              <div>
                <h2 className="text-2xl font-black tracking-tight text-ink">Đăng nhập</h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Dùng biệt danh hoặc email quản trị viên.
                </p>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-charcoal">Tên đăng nhập hoặc email quản trị viên</span>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                    size={18}
                  />
                  <Input
                    autoComplete="username"
                    className="pl-11"
                    minLength={3}
                    onChange={event => setUsername(event.target.value)}
                    placeholder="sinhvien_01 hoặc quantri@example.com"
                    required
                    value={username}
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-charcoal">Mật khẩu</span>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                    size={18}
                  />
                  <Input
                    autoComplete="current-password"
                    className="pl-11"
                    minLength={3}
                    onChange={event => setPassword(event.target.value)}
                    placeholder="Mật khẩu"
                    required
                    type="password"
                    value={password}
                  />
                </div>
              </label>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-black tracking-tight text-ink">Đăng ký</h2>
                <p className="mt-2 text-sm leading-6 text-muted">Chỉ cần tên đăng nhập và mật khẩu.</p>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-charcoal">Tên đăng nhập</span>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                    size={18}
                  />
                  <Input
                    autoComplete="username"
                    className="pl-11"
                    minLength={3}
                    onChange={event => setUsername(event.target.value)}
                    placeholder="ten_cua_ban"
                    required
                    value={username}
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-charcoal">Mật khẩu</span>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                    size={18}
                  />
                  <Input
                    autoComplete="new-password"
                    className="pl-11"
                    minLength={3}
                    onChange={event => setPassword(event.target.value)}
                    placeholder="Tạo mật khẩu"
                    required
                    type="password"
                    value={password}
                  />
                </div>
              </label>
            </>
          )}

          {error && <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

          {submittedUsername && (
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
              Tài khoản {submittedUsername} đã sẵn sàng. Đăng nhập bằng biệt danh đó để tiếp tục.
            </p>
          )}

          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Vui lòng chờ...' : mode === 'login' ? 'Tiếp tục' : 'Đăng ký'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
