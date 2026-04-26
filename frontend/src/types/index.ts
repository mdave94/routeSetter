export type HoldType = 'start' | 'middle' | 'top' | 'foot';

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Wall {
  id: number;
  owner_id: number;
  name: string;
  image_url: string;
  image_width: number;
  image_height: number;
  is_public: boolean;
  created_at: string;
}

export interface Hold {
  id?: number;
  type: HoldType;
  x_norm: number;
  y_norm: number;
  radius_norm: number;
  order_index?: number;
}

export interface Route {
  id: number;
  wall_id: number;
  created_by: number;
  name: string;
  grade: string | null;
  color: string | null;
  notes: string | null;
  is_public: boolean;
  copied_from: number | null;
  copied_from_author: { id: number; name: string } | null;
  created_at: string;
  can_edit: boolean;
  holds: Hold[];
}

export const HOLD_TYPE_LABELS: Record<HoldType, string> = {
  start: 'Start',
  middle: 'Hold',
  top: 'Top',
  foot: 'Foot',
};

export const HOLD_TYPE_COLORS: Record<HoldType, string> = {
  start: '#3DDC97',
  middle: '#FFFFFF',
  top: '#FF5C7A',
  foot: '#F5C451',
};

export interface ColorTag {
  label: string;
  hex: string;
  meaning: string;
}

export const COLOR_TAGS: ColorTag[] = [
  { label: 'Yellow', hex: '#FFD23F', meaning: 'Beginner' },
  { label: 'Green', hex: '#3DDC97', meaning: 'Easy' },
  { label: 'Blue', hex: '#3FA9FF', meaning: 'Intermediate' },
  { label: 'Red', hex: '#FF5C5C', meaning: 'Hard' },
  { label: 'Black', hex: '#1A1A1A', meaning: 'Project' },
  { label: 'White', hex: '#F2F2F2', meaning: 'Warm-up' },
  { label: 'Orange', hex: '#FF9747', meaning: 'Mixed' },
  { label: 'Purple', hex: '#A975FF', meaning: 'Mixed' },
];

export const GRADES_V = ['VB', 'V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10'];
