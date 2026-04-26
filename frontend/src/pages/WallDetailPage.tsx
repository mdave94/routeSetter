import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Banner,
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  IconButton,
  Image,
  Screen,
  Spinner,
  Stack,
  TopBar,
  toast,
} from '@/components/ui';
import { useDeleteWall, useRotateWall, useRoutes, useWall } from '@/api/hooks';
import { RouteCard } from '@/components/RouteCard';

export function WallDetailPage() {
  const { id } = useParams<{ id: string }>();
  const wallId = id ? Number(id) : undefined;
  const navigate = useNavigate();
  const wall = useWall(wallId);
  const routes = useRoutes(wallId);
  const rotate = useRotateWall();
  const remove = useDeleteWall();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (wall.isLoading) {
    return (
      <Screen topBar={<TopBar title="Wall" />}>
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      </Screen>
    );
  }
  if (wall.error || !wall.data) {
    return (
      <Screen topBar={<TopBar title="Wall" />}>
        <Banner tone="danger">Could not load wall.</Banner>
      </Screen>
    );
  }

  const w = wall.data.wall;
  const canEdit = wall.data.can_edit;

  return (
    <Screen
      padded={false}
      topBar={
        <TopBar
          title={w.name}
          leading={
            <IconButton label="Back" variant="ghost" onClick={() => navigate('/')}>
              <Icon name="arrowLeft" />
            </IconButton>
          }
          trailing={
            canEdit && (
              <>
                <IconButton
                  label="Rotate left"
                  variant="ghost"
                  onClick={() => rotate.mutate({ id: w.id, direction: 'ccw' })}
                  disabled={rotate.isPending}
                >
                  <Icon name="rotateLeft" />
                </IconButton>
                <IconButton
                  label="Rotate right"
                  variant="ghost"
                  onClick={() => rotate.mutate({ id: w.id, direction: 'cw' })}
                  disabled={rotate.isPending}
                >
                  <Icon name="rotateRight" />
                </IconButton>
                <IconButton
                  label="Delete wall"
                  variant="ghost"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Icon name="trash" />
                </IconButton>
              </>
            )
          }
        />
      }
    >
      <div className="bg-black aspect-[4/3] flex items-center justify-center">
        <Image
          src={w.image_url}
          alt={w.name}
          className="max-w-full max-h-full object-contain"
        />
      </div>

      <div className="px-4 py-4">
        <Stack gap="lg">
          {canEdit && (
            <Link to={`/walls/${w.id}/routes/new`}>
              <Button fullWidth size="lg" leadingIcon={<Icon name="plus" />}>
                New route
              </Button>
            </Link>
          )}

          {routes.isLoading && (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          )}

          {routes.data && routes.data.length === 0 ? (
            <EmptyState
              icon={<Icon name="circle" size={32} />}
              title="No routes yet"
              description={
                canEdit
                  ? 'Create your first route by tapping holds on the photo.'
                  : 'No public routes on this wall yet.'
              }
            />
          ) : (
            <Stack gap="sm">
              {routes.data?.map((r) => <RouteCard key={r.id} route={r} />)}
            </Stack>
          )}
        </Stack>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete wall?"
        description="This will delete the wall photo and all routes on it. This cannot be undone."
        destructive
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          await remove.mutateAsync(w.id);
          toast('Wall deleted', { tone: 'success' });
          navigate('/', { replace: true });
        }}
      />
    </Screen>
  );
}
