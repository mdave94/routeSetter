import { Link } from 'react-router-dom';
import type { Route } from '@/types';
import { Card, Icon } from '@/components/ui';

export function RouteCard({ route }: { route: Route }) {
  return (
    <Link to={`/walls/${route.wall_id}/routes/${route.id}`}>
      <Card interactive>
        <div className="flex items-center gap-3 p-3">
          {route.color && (
            <span
              className="h-9 w-9 rounded-full border border-border shrink-0"
              style={{ background: route.color }}
              aria-hidden
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold truncate">{route.name}</h3>
              {route.grade && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-surface-2 text-text-muted">
                  {route.grade}
                </span>
              )}
              {route.is_public && <Icon name="globe" size={12} className="text-text-muted" />}
            </div>
            <p className="text-xs text-text-muted">
              {route.holds.length} hold{route.holds.length === 1 ? '' : 's'}
              {route.copied_from_author && ` · Copied from ${route.copied_from_author.name}`}
            </p>
          </div>
          <Icon name="chevronRight" className="text-text-muted" size={18} />
        </div>
      </Card>
    </Link>
  );
}
