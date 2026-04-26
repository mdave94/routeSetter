import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Banner,
  Button,
  ColorSwatch,
  GradePicker,
  Icon,
  IconButton,
  Spinner,
  Switch,
  TextField,
  TextArea,
  Stack,
  toast,
} from '@/components/ui';
import {
  useCreateRoute,
  useRoute,
  useUpdateRoute,
  useWall,
} from '@/api/hooks';
import type { HoldType } from '@/types';
import { HoldCanvas } from './HoldCanvas';
import { HoldTypeToolbar } from './HoldTypeToolbar';
import { useEditorState } from './useEditorState';

export function RouteEditorPage() {
  const params = useParams<{ id: string; routeId?: string }>();
  const wallId = Number(params.id);
  const routeId = params.routeId ? Number(params.routeId) : undefined;
  const isEdit = routeId !== undefined;
  const navigate = useNavigate();

  const wallQuery = useWall(wallId);
  const routeQuery = useRoute(routeId);
  const createRoute = useCreateRoute(wallId);
  const updateRoute = useUpdateRoute(routeId ?? 0);

  const [activeType, setActiveType] = useState<HoldType>('start');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const editor = useEditorState([]);

  // Initial population for edit mode
  const [populated, setPopulated] = useState(false);
  if (isEdit && routeQuery.data && !populated) {
    setPopulated(true);
    editor.reset(routeQuery.data.holds);
    setName(routeQuery.data.name);
    setGrade(routeQuery.data.grade);
    setColor(routeQuery.data.color);
    setNotes(routeQuery.data.notes ?? '');
    setIsPublic(routeQuery.data.is_public);
  }

  if (wallQuery.isLoading || (isEdit && routeQuery.isLoading)) {
    return (
      <div className="h-full flex items-center justify-center bg-bg">
        <Spinner />
      </div>
    );
  }
  if (!wallQuery.data) {
    return (
      <div className="p-4">
        <Banner tone="danger">Could not load wall.</Banner>
      </div>
    );
  }
  const wall = wallQuery.data.wall;

  const startCount = editor.holds.filter((h) => h.type === 'start').length;
  const topCount = editor.holds.filter((h) => h.type === 'top').length;

  function validate(): string | null {
    if (!name.trim()) return 'Add a route name';
    if (startCount < 1) return 'Add at least one start hold';
    if (topCount !== 1) return 'Add exactly one top hold';
    return null;
  }

  async function handleSave() {
    const v = validate();
    if (v) {
      setHint(v);
      return;
    }
    const body = {
      name: name.trim(),
      grade,
      color,
      notes: notes.trim() || null,
      is_public: isPublic,
      holds: editor.holds.map((h, i) => ({
        type: h.type,
        x_norm: h.x_norm,
        y_norm: h.y_norm,
        radius_norm: h.radius_norm,
        order_index: i,
      })),
    };
    try {
      if (isEdit && routeId) {
        const res = await updateRoute.mutateAsync(body);
        toast('Route saved', { tone: 'success' });
        navigate(`/walls/${wallId}/routes/${res.route.id}`, { replace: true });
      } else {
        const res = await createRoute.mutateAsync(body);
        toast('Route created', { tone: 'success' });
        navigate(`/walls/${wallId}/routes/${res.route.id}`, { replace: true });
      }
    } catch (e) {
      toast((e as Error).message, { tone: 'danger' });
    }
  }

  const isSaving = createRoute.isPending || updateRoute.isPending;

  return (
    <div className="h-full flex flex-col bg-black">
      <div className="flex items-center gap-1 px-2 h-14 bg-surface border-b border-border">
        <IconButton label="Back" variant="ghost" onClick={() => navigate(-1)}>
          <Icon name="arrowLeft" />
        </IconButton>
        <div className="flex-1 px-2">
          <h1 className="font-semibold truncate">
            {isEdit ? 'Edit route' : 'New route'}
          </h1>
          <p className="text-xs text-text-muted truncate">{wall.name}</p>
        </div>
        <IconButton
          label="Details"
          variant="ghost"
          onClick={() => setMetaOpen((v) => !v)}
        >
          <Icon name={metaOpen ? 'x' : 'edit'} />
        </IconButton>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
        </Button>
      </div>

      {hint && (
        <div className="px-3 py-2 bg-warning/15 text-warning text-sm">{hint}</div>
      )}

      <div className="flex-1 min-h-0 relative">
        <HoldCanvas
          imageUrl={wall.image_url}
          imageWidth={wall.image_width}
          imageHeight={wall.image_height}
          holds={editor.holds}
          selectedUid={editor.selectedUid}
          activeType={activeType}
          onAdd={editor.addHold}
          onMove={editor.moveHold}
          onResize={editor.resizeHold}
          onSelect={editor.select}
          onLongPress={(uid) => {
            editor.removeHold(uid);
            toast('Hold deleted', {
              action: { label: 'Undo', onClick: editor.undo },
              tone: 'info',
            });
          }}
        />

        {editor.selectedUid && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-surface/90 backdrop-blur border border-border rounded-full px-1 py-1">
            {(['start', 'middle', 'top', 'foot'] as HoldType[]).map((t) => {
              const sel = editor.holds.find((h) => h.uid === editor.selectedUid);
              const active = sel?.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => editor.changeType(editor.selectedUid!, t)}
                  className={`h-9 px-3 rounded-full text-xs font-medium ${active ? 'bg-accent text-accent-fg' : 'text-text-muted'}`}
                >
                  {t}
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Delete hold"
              onClick={() => {
                const id = editor.selectedUid!;
                editor.removeHold(id);
                toast('Hold deleted', {
                  action: { label: 'Undo', onClick: editor.undo },
                });
              }}
              className="h-9 w-9 rounded-full text-danger flex items-center justify-center"
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        )}

        {metaOpen && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="absolute inset-x-0 bottom-0 bg-surface border-t border-border rounded-t-[var(--radius-sheet)] max-h-[70vh] overflow-y-auto"
          >
            <div className="p-4">
              <Stack gap="lg">
                <TextField
                  label="Route name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Yellow V3"
                />
                <GradePicker label="Grade" value={grade} onChange={setGrade} />
                <ColorSwatch label="Color tag" value={color} onChange={setColor} />
                <TextArea
                  label="Notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Beta, sequence, etc."
                />
                <Switch
                  checked={isPublic}
                  onChange={setIsPublic}
                  label="Make public so others can see"
                />
              </Stack>
            </div>
          </motion.div>
        )}
      </div>

      <HoldTypeToolbar
        active={activeType}
        onChange={setActiveType}
        onUndo={editor.undo}
        onRedo={editor.redo}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
      />
    </div>
  );
}
