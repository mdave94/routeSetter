import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner, Button, Screen, Stack, TextField, TopBar } from '@/components/ui';
import { useLogin } from '@/api/hooks';

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await login.mutateAsync({ email, password });
      navigate('/', { replace: true });
    } catch {
      // mutation error surfaces below
    }
  }

  return (
    <Screen topBar={<TopBar title="Sign in" subtitle="Welcome back" />}>
      <form onSubmit={onSubmit}>
        <Stack gap="lg" className="max-w-md mx-auto">
          {login.error && <Banner tone="danger">{(login.error as Error).message}</Banner>}
          <TextField
            type="email"
            label="Email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <TextField
            type="password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" size="lg" fullWidth disabled={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
          <p className="text-center text-sm text-text-muted">
            New here?{' '}
            <Link to="/register" className="text-accent font-medium">
              Create an account
            </Link>
          </p>
        </Stack>
      </form>
    </Screen>
  );
}
