import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banner,
  BottomBar,
  Button,
  Icon,
  IconButton,
  ImagePicker,
  Screen,
  Stack,
  Switch,
  TextField,
  TopBar,
  toast,
} from '@/components/ui';
import { useCreateWall } from '@/api/hooks';

export function WallNewPage() {
  const navigate = useNavigate();
  const create = useCreateWall();
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    try {
      const res = await create.mutateAsync({ name: name.trim(), image: file, is_public: isPublic });
      toast('Wall added', { tone: 'success' });
      navigate(`/walls/${res.wall.id}`, { replace: true });
    } catch {
      // shown below
    }
  }

  return (
    <Screen
      topBar={
        <TopBar
          title="Add wall"
          leading={
            <IconButton label="Back" variant="ghost" onClick={() => navigate(-1)}>
              <Icon name="arrowLeft" />
            </IconButton>
          }
        />
      }
      bottomBar={
        <BottomBar>
          <Button
            fullWidth
            size="lg"
            onClick={onSubmit}
            disabled={create.isPending || !file || !name.trim()}
          >
            {create.isPending ? 'Uploading…' : 'Save wall'}
          </Button>
        </BottomBar>
      }
    >
      <form onSubmit={onSubmit}>
        <Stack gap="lg">
          {create.error && <Banner tone="danger">{(create.error as Error).message}</Banner>}
          <ImagePicker value={file} onChange={setFile} />
          <TextField
            label="Wall name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 45° board"
            required
          />
          <Switch
            checked={isPublic}
            onChange={setIsPublic}
            label="Make this wall public so others can see routes"
          />
        </Stack>
      </form>
    </Screen>
  );
}
