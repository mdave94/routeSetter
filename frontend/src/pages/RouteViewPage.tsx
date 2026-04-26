import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Icon,
  IconButton,
  Spinner,
  Stack,
  TopBar,
  toast,
} from '@/components/ui';
import { useCopyRoute, useDeleteRoute, useRoute, useWall } from '@/api/hooks';
import { HoldCanvas } from '@/components/RouteEditor/HoldCanvas';
import { useEditorState } from '@/components/RouteEditor/useEditorState';
import type { HoldType } from '@/types';

export function RouteViewPage() {
  const params = useParams<{ id: string; routeId: string }>();
  const wallId = Number(params.id);
  const routeId = Number(params.routeId);
  const navigate = useNavigate();

  const wallQuery = useWall(wallId);
  const routeQuery = useRoute(routeId);
  const copy = useCopyRoute();
  const remove = useDeleteRoute();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const editor = useEditorState(routeQuery.data?.holds ?? []);
  const [populated, setPopulated] = useState(false);
  if (routeQuery.data && !populated) {
    setPopulated(true);
    editor.reset(routeQuery.data.holds);
  }

  if (wallQuery.isLoading || routeQuery.isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-bg">
        <Spinner />
      </div>
    );
  }

  if (!wallQuery.data || !routeQuery.data) {
    return (
      <div className="p-4">
        <Banner tone="danger">Could not load route.</Banner>
      </div>
    );
  }

  const wall = wallQuery.data.wall;
  const route = routeQuery.data;

  return (
    <div className="h-full flex flex-col bg-black">
      <TopBar
        title={route.name}
        subtitle={[route.grade, `${route.holds.length} holds`].filter(Boolean).join(' · ')}
        leading={
          <IconButton label="Back" variant="ghost" onClick={() => navigate(`/walls/${wallId}`)}>
            <Icon name="arrowLeft" />
          </IconButton>
        }
        trailing={
          route.can_edit ? (
            <>
              <Link to={`/walls/${wallId}/routes/${routeId}/edit`}>
                <IconButton label="Edit" variant="ghost">
                  <Icon name="edit" />
                </IconButton>
              </Link>
              <IconButton
                label="Delete route"
                variant="ghost"
                onClick={() => setConfirmDelete(true)}
              >
                <Icon name="trash" />
              </IconButton>
            </>
          ) : route.is_public ? (
            <IconButton
              label="Copy route"
              variant="ghost"
              onClick={async () => {
                const res = await copy.mutateAsync(route.id);
                toast('Copied to your routes', {
                  tone: 'success',
                  action: {
                    label: 'Open',
                    onClick: () =>
                      navigate(`/walls/${wallId}/routes/${res.route.id}/edit`),
                  },
                });
              }}
            >
              <Icon name="copy" />
            </IconButton>
          ) : null
        }
      />

      <div className="flex-1 min-h-0 relative">
        <HoldCanvas
          imageUrl={wall.image_url}
          imageWidth={wall.image_width}
          imageHeight={wall.image_height}
          holds={editor.holds}
          selectedUid={null}
          activeType={'middle' as HoldType}
          readOnly
          onAdd={() => undefined}
          onMove={() => undefined}
          onResize={() => undefined}
          onSelect={() => undefined}
        />
      </div>

      <div className="bg-surface border-t border-border p-4 max-h-[40vh] overflow-y-auto">
        <Stack gap="md">
          {route.copied_from_author && (
            <p className="text-xs text-text-muted">
              Copied from {route.copied_from_author.name}
            </p>
          )}
          {route.color && (
            <Card>
              <div className="flex items-center gap-3 p-3">
                <span
                  className="h-8 w-8 rounded-full border border-border"
                  style={{ background: route.color }}
                />
                <span className="text-sm text-text-muted">Color tag</span>
              </div>
            </Card>
          )}
          {route.notes && (
            <Card>
              <div className="p-3 text-sm whitespace-pre-wrap">{route.notes}</div>
            </Card>
          )}
          {route.can_edit && (
            <Link to={`/walls/${wallId}/routes/${routeId}/edit`}>
              <Button fullWidth size="lg" leadingIcon={<Icon name="edit" />}>
                Edit route
              </Button>
            </Link>
          )}
        </Stack>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete route?"
        description="This route and all its holds will be removed."
        destructive
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          await remove.mutateAsync(routeId);
          toast('Route deleted');
          navigate(`/walls/${wallId}`, { replace: true });
        }}
      />
    </div>
  );
}
