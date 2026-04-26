import { useCallback, useReducer } from 'react';
import type { Hold, HoldType } from '@/types';

interface EditableHold extends Hold {
  /** stable client-side id for tracking before save */
  uid: string;
}

interface State {
  holds: EditableHold[];
  selectedUid: string | null;
  history: EditableHold[][];
  future: EditableHold[][];
}

type Action =
  | { type: 'add'; hold: Omit<EditableHold, 'uid'> & { uid: string } }
  | { type: 'move'; uid: string; x: number; y: number }
  | { type: 'resize'; uid: string; r: number }
  | { type: 'changeType'; uid: string; t: HoldType }
  | { type: 'remove'; uid: string }
  | { type: 'select'; uid: string | null }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; holds: EditableHold[] };

const HISTORY_LIMIT = 50;

function pushHistory(state: State, next: EditableHold[]): State {
  const history = [...state.history, state.holds].slice(-HISTORY_LIMIT);
  return { ...state, holds: next, history, future: [] };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'add':
      return pushHistory(state, [...state.holds, action.hold]);
    case 'move':
      return pushHistory(
        { ...state, selectedUid: action.uid },
        state.holds.map((h) =>
          h.uid === action.uid ? { ...h, x_norm: action.x, y_norm: action.y } : h,
        ),
      );
    case 'resize':
      return pushHistory(
        state,
        state.holds.map((h) => (h.uid === action.uid ? { ...h, radius_norm: action.r } : h)),
      );
    case 'changeType':
      return pushHistory(
        state,
        state.holds.map((h) => (h.uid === action.uid ? { ...h, type: action.t } : h)),
      );
    case 'remove':
      return pushHistory(
        { ...state, selectedUid: null },
        state.holds.filter((h) => h.uid !== action.uid),
      );
    case 'select':
      return { ...state, selectedUid: action.uid };
    case 'undo': {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return {
        ...state,
        holds: prev,
        history: state.history.slice(0, -1),
        future: [state.holds, ...state.future],
        selectedUid: null,
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        ...state,
        holds: next,
        history: [...state.history, state.holds],
        future: rest,
        selectedUid: null,
      };
    }
    case 'reset':
      return { holds: action.holds, selectedUid: null, history: [], future: [] };
  }
}

export function useEditorState(initial: Hold[]) {
  const [state, dispatch] = useReducer(reducer, {
    holds: initial.map((h, i) => ({ ...h, uid: `init-${i}-${Math.random().toString(36).slice(2, 8)}` })),
    selectedUid: null,
    history: [],
    future: [],
  } satisfies State);

  const addHold = useCallback((h: Omit<EditableHold, 'uid'>) => {
    const uid = `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    dispatch({ type: 'add', hold: { ...h, uid } });
    dispatch({ type: 'select', uid });
  }, []);
  const moveHold = useCallback(
    (uid: string, x: number, y: number) => dispatch({ type: 'move', uid, x, y }),
    [],
  );
  const resizeHold = useCallback(
    (uid: string, r: number) => dispatch({ type: 'resize', uid, r }),
    [],
  );
  const changeType = useCallback(
    (uid: string, t: HoldType) => dispatch({ type: 'changeType', uid, t }),
    [],
  );
  const removeHold = useCallback((uid: string) => dispatch({ type: 'remove', uid }), []);
  const select = useCallback((uid: string | null) => dispatch({ type: 'select', uid }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const reset = useCallback(
    (holds: Hold[]) =>
      dispatch({
        type: 'reset',
        holds: holds.map((h, i) => ({
          ...h,
          uid: `init-${i}-${Math.random().toString(36).slice(2, 8)}`,
        })),
      }),
    [],
  );

  return {
    holds: state.holds,
    selectedUid: state.selectedUid,
    canUndo: state.history.length > 0,
    canRedo: state.future.length > 0,
    addHold,
    moveHold,
    resizeHold,
    changeType,
    removeHold,
    select,
    undo,
    redo,
    reset,
  };
}

export type EditableHoldT = EditableHold;
