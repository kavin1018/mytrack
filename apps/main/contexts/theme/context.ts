import type { Dispatch } from 'react';
import { createContext } from 'react';
import { PaletteMode } from '@mui/material';
import { themeConstants } from '@mmhe/client';

export const COLOR = {
  ...themeConstants.COLOR,
  WHITE_BG: '#FFFFFF',
};

export interface State {
  mode: PaletteMode;
  primaryColor: string;
  secondaryColor: string;
  spacing: number;
}

export type Action =
  | { type: 'use_initial_state' }
  | {
      type: 'change_palette_mode';
      payload: { mode: State['mode'] };
    }
  | {
      type: 'change_primary_color';
      payload: { color: State['primaryColor'] };
    }
  | {
      type: 'change_secondary_color';
      payload: { color: State['secondaryColor'] };
    }
  | {
      type: 'change_spacing';
      payload: { spacing: State['spacing'] };
    };

export const defaultState: State = {
  mode: 'light',
  primaryColor: COLOR.PRIMARY,
  secondaryColor: COLOR.SECONDARY,
  spacing: 8,
};

export const initialState = { ...defaultState };

export const reducer = (state: State, action: Action): State => {
  let newState = state;
  switch (action.type) {
    case 'use_initial_state': {
      newState = { ...defaultState };
      break;
    }

    case 'change_palette_mode': {
      newState = {
        ...state,
        mode: action.payload.mode,
      };
      break;
    }

    case 'change_primary_color': {
      newState = {
        ...state,
        primaryColor: action.payload.color,
      };
      break;
    }

    case 'change_secondary_color': {
      newState = {
        ...state,
        secondaryColor: action.payload.color,
      };
      break;
    }

    case 'change_spacing': {
      newState = {
        ...state,
        spacing: action.payload.spacing,
      };
      break;
    }

    default: {
      newState = state;
      break;
    }
  }

  return newState;
};

export const ThemeContext = createContext<{
  state: State;
  dispatch: Dispatch<Action>;
}>({
  state: initialState,
  dispatch: () => undefined,
});

export default ThemeContext;
