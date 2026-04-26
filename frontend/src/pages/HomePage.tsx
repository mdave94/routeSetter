import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  EmptyState,
  IconButton,
  Icon,
  Screen,
  Segmented,
  Spinner,
  Stack,
  TopBar,
} from '@/components/ui';
import { useWalls } from '@/api/hooks';
import { useAuth } from '@/store/auth';
import { WallCard } from '@/components/WallCard';

type Scope = 'mine' | 'public';

export function HomePage() {
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const [scope, setScope] = useState<Scope>('mine');
  const wallsQuery = useWalls(scope);

  return (
    <Screen
      topBar={
        <TopBar
          title="Routesetter"
          subtitle={user ? `Hi, ${user.name}` : undefined}
          trailing={
            <>
              <IconButton
                label="Profile"
                variant="ghost"
                onClick={() => navigate('/profile')}
              >
                <Icon name="user" />
              </IconButton>
            </>
          }
        />
      }
    >
      <Stack gap="lg">
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: 'mine', label: 'My walls' },
            { value: 'public', label: 'Browse' },
          ]}
        />

        {wallsQuery.isLoading && (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )}

        {wallsQuery.data && wallsQuery.data.length === 0 && (
          <EmptyState
            icon={<Icon name="map" size={40} />}
            title={scope === 'mine' ? 'No walls yet' : 'Nothing public to browse'}
            description={
              scope === 'mine'
                ? 'Take a photo of your first wall to start placing routes.'
                : 'When others share walls publicly, they will appear here.'
            }
            action={
              scope === 'mine' && (
                <Link to="/walls/new">
                  <Button leadingIcon={<Icon name="camera" />} size="lg">
                    Add a wall
                  </Button>
                </Link>
              )
            }
          />
        )}

        {wallsQuery.data && wallsQuery.data.length > 0 && (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {wallsQuery.data.map((w) => (
              <WallCard key={w.id} wall={w} />
            ))}
          </div>
        )}
      </Stack>

      {scope === 'mine' && (
        <div
          className="fixed right-4 z-30"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
        >
          <Link to="/walls/new" aria-label="Add wall">
            <IconButton
              label="Add wall"
              variant="accent"
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg"
            >
              <Icon name="plus" size={26} />
            </IconButton>
          </Link>
        </div>
      )}
    </Screen>
  );
}
