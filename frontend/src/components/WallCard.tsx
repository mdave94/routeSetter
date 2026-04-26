import { Link } from 'react-router-dom';
import type { Wall } from '@/types';
import { Card, Icon, Image } from '@/components/ui';

export function WallCard({ wall }: { wall: Wall }) {
  return (
    <Link to={`/walls/${wall.id}`}>
      <Card interactive>
        <div className="relative aspect-[4/3] bg-surface-2">
          <Image
            src={wall.image_url}
            alt={wall.name}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
          {wall.is_public && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-black/60 backdrop-blur text-xs px-2 py-1 rounded-full text-white">
              <Icon name="globe" size={12} />
              Public
            </span>
          )}
        </div>
        <div className="p-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold truncate">{wall.name}</h3>
          <Icon name="chevronRight" className="text-text-muted" size={18} />
        </div>
      </Card>
    </Link>
  );
}
