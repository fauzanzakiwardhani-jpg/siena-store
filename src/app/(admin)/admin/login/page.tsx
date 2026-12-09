import type { Metadata } from 'next';
import LoginForm from '@/components/LoginForm';

export const metadata: Metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <i className="logo-mask mx-auto mb-4 h-14 w-[31px]" aria-hidden />
          <h1 className="text-2xl font-semibold tracking-tight">Admin SÍENA</h1>
          <p className="mt-1 text-sm text-mute">Masuk untuk mengelola transaksi.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
