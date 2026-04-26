import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner, Button, Screen, Stack, TextField, TopBar } from '@/components/ui';
import { useRegister } from '@/api/hooks';

export function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await register.mutateAsync({ email, name, password });
      navigate('/', { replace: true });
    } catch {
      // shown below
    }
  }

  return (
    <Screen topBar={<TopBar title="Create account" subtitle="Start route-setting" />}>
      <form onSubmit={onSubmit}>
        <Stack gap="lg" className="max-w-md mx-auto">
          {register.error && (
            <Banner tone="danger">{(register.error as Error).message}</Banner>
          )}
          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
          />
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="At least 8 characters"
            minLength={8}
            required
          />
          <Button type="submit" size="lg" fullWidth disabled={register.isPending}>
            {register.isPending ? 'Creating account…' : 'Create account'}
          </Button>
          <p className="text-center text-sm text-text-muted">
            Already have an account?{' '}
            <Link to="/login" className="text-accent font-medium">
              Sign in
            </Link>
          </p>
        </Stack>
      </form>
    </Screen>
  );
}
