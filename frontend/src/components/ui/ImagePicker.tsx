import { useRef, useState } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';
import { Row, Stack } from './Stack';

interface Props {
  value: File | null;
  onChange: (file: File | null) => void;
}

export function ImagePicker({ value, onChange }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleFile(f: File | null) {
    onChange(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  return (
    <Stack gap="md">
      {value && preview ? (
        <div className="relative rounded-[var(--radius-card)] overflow-hidden border border-border bg-surface-2">
          <img src={preview} alt="" className="block w-full h-auto max-h-80 object-contain" />
          <button
            type="button"
            aria-label="Remove image"
            onClick={() => handleFile(null)}
            className="absolute top-2 right-2 h-9 w-9 rounded-full bg-black/60 text-white flex items-center justify-center"
          >
            <Icon name="x" />
          </button>
        </div>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-border bg-surface-2 p-8 flex flex-col items-center gap-2 text-text-muted">
          <Icon name="imagePlus" size={32} />
          <span className="text-sm">No photo selected</span>
        </div>
      )}

      <Row gap="sm">
        <Button
          variant="secondary"
          fullWidth
          leadingIcon={<Icon name="camera" />}
          onClick={() => cameraRef.current?.click()}
          type="button"
        >
          Take photo
        </Button>
        <Button
          variant="secondary"
          fullWidth
          leadingIcon={<Icon name="imagePlus" />}
          onClick={() => galleryRef.current?.click()}
          type="button"
        >
          Choose
        </Button>
      </Row>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />
    </Stack>
  );
}
