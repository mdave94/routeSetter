import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import { useAuth } from '@/store/auth';
import type { Hold, Route, User, Wall } from '@/types';

export function useLogin() {
  return useMutation({
    mutationFn: (vars: { email: string; password: string }) =>
      api.post<{ token: string; user: User }>('/auth/login', vars),
    onSuccess: (data) => useAuth.getState().setAuth(data.token, data.user),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (vars: { email: string; name: string; password: string }) =>
      api.post<{ token: string; user: User }>('/auth/register', vars),
    onSuccess: (data) => useAuth.getState().setAuth(data.token, data.user),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: () => api.delete<void>('/auth/me'),
    onSuccess: () => useAuth.getState().clear(),
  });
}

export function useWalls(scope: 'mine' | 'public' | 'all' = 'mine') {
  return useQuery({
    queryKey: ['walls', scope],
    queryFn: () => api.get<{ walls: Wall[] }>(`/walls?scope=${scope}`).then((r) => r.walls),
  });
}

export function useWall(id: number | undefined) {
  return useQuery({
    queryKey: ['wall', id],
    enabled: id !== undefined,
    queryFn: () =>
      api.get<{ wall: Wall; can_edit: boolean }>(`/walls/${id}`).then((r) => r),
  });
}

export function useCreateWall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { name: string; image: File; is_public: boolean }) => {
      const fd = new FormData();
      fd.append('name', vars.name);
      fd.append('is_public', String(vars.is_public));
      fd.append('image', vars.image);
      return api.upload<{ wall: Wall }>('/walls', fd);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['walls'] }),
  });
}

export function useDeleteWall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/walls/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['walls'] }),
  });
}

export function useRotateWall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: number; direction: 'cw' | 'ccw' }) =>
      api.post<{ wall: Wall }>(`/walls/${vars.id}/rotate`, { direction: vars.direction }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['wall', vars.id] });
      qc.invalidateQueries({ queryKey: ['routes', vars.id] });
    },
  });
}

export function useRoutes(wallId: number | undefined) {
  return useQuery({
    queryKey: ['routes', wallId],
    enabled: wallId !== undefined,
    queryFn: () =>
      api.get<{ routes: Route[] }>(`/walls/${wallId}/routes`).then((r) => r.routes),
  });
}

export function useRoute(id: number | undefined) {
  return useQuery({
    queryKey: ['route', id],
    enabled: id !== undefined,
    queryFn: () => api.get<{ route: Route }>(`/routes/${id}`).then((r) => r.route),
  });
}

export interface RouteCreateBody {
  name: string;
  grade?: string | null;
  color?: string | null;
  notes?: string | null;
  is_public?: boolean;
  holds: Hold[];
}

export function useCreateRoute(wallId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RouteCreateBody) =>
      api.post<{ route: Route }>(`/walls/${wallId}/routes`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routes', wallId] }),
  });
}

export function useUpdateRoute(routeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<RouteCreateBody>) =>
      api.patch<{ route: Route }>(`/routes/${routeId}`, body),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['route', routeId] });
      qc.invalidateQueries({ queryKey: ['routes', data.route.wall_id] });
    },
  });
}

export function useDeleteRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/routes/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routes'] }),
  });
}

export function useCopyRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<{ route: Route }>(`/routes/${id}/copy`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routes'] }),
  });
}
