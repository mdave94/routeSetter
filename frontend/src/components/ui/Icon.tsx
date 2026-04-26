import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Circle,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Lock,
  LogOut,
  Map,
  MoreVertical,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  Undo2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';

const ICONS = {
  arrowLeft: ArrowLeft,
  camera: Camera,
  check: Check,
  chevronRight: ChevronRight,
  circle: Circle,
  copy: Copy,
  edit: Edit3,
  eye: Eye,
  eyeOff: EyeOff,
  globe: Globe,
  imagePlus: ImagePlus,
  lock: Lock,
  logOut: LogOut,
  map: Map,
  more: MoreVertical,
  plus: Plus,
  redo: Redo2,
  rotateLeft: RotateCcw,
  rotateRight: RotateCw,
  search: Search,
  trash: Trash2,
  undo: Undo2,
  user: UserIcon,
  x: X,
} as const;

export type IconName = keyof typeof ICONS;

interface Props extends LucideProps {
  name: IconName;
}

export function Icon({ name, size = 20, ...rest }: Props) {
  const Cmp = ICONS[name];
  return <Cmp size={size} {...rest} />;
}
