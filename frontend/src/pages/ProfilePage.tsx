import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  ConfirmDialog,
  Icon,
  IconButton,
  Screen,
  Stack,
  TopBar,
  toast,
} from '@/components/ui';
import { useAuth } from '@/store/auth';
import { useDeleteAccount } from '@/api/hooks';

export function ProfilePage() {
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const clear = useAuth((s) => s.clear);
  const deleteAccount = useDeleteAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <Screen
      topBar={
        <TopBar
          title="Account"
          leading={
            <IconButton label="Back" variant="ghost" onClick={() => navigate(-1)}>
              <Icon name="arrowLeft" />
            </IconButton>
          }
        />
      }
    >
      <Stack gap="lg">
        <Card>
          <div className="p-4 flex items-center gap-3">
            <span className="h-12 w-12 rounded-full bg-accent/20 text-accent flex items-center justify-center">
              <Icon name="user" size={22} />
            </span>
            <div className="flex-1">
              <h2 className="font-semibold">{user?.name}</h2>
              <p className="text-sm text-text-muted">{user?.email}</p>
            </div>
          </div>
        </Card>

        <Button
          variant="secondary"
          leadingIcon={<Icon name="logOut" />}
          onClick={() => {
            clear();
            toast('Signed out');
            navigate('/login', { replace: true });
          }}
        >
          Sign out
        </Button>

        <div className="mt-6">
          <Card className="border-danger/40">
            <div className="p-4">
              <Stack gap="sm">
                <h3 className="font-semibold text-danger">Danger zone</h3>
                <p className="text-sm text-text-muted">
                  This permanently deletes your account, walls, routes, and uploaded images.
                  This cannot be undone.
                </p>
                <Button
                  variant="danger"
                  leadingIcon={<Icon name="trash" />}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete my account
                </Button>
              </Stack>
            </div>
          </Card>
        </div>
      </Stack>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your account?"
        description="All your walls, routes, and uploaded images will be permanently deleted."
        destructive
        confirmLabel="Delete account"
        requireText={user?.email}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteAccount.mutateAsync();
          setConfirmDelete(false);
          navigate('/login', { replace: true });
        }}
      />
    </Screen>
  );
}
