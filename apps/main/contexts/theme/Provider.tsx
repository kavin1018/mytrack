import { useMemo, useReducer } from 'react';
import { createTheme, CssBaseline, ThemeProvider } from '@mui/material';
import type { ThemeOptions } from '@mui/material';
import ThemeContext, { reducer, defaultState } from './context';
import type {} from '@mui/x-data-grid/themeAugmentation';
// import localFont from 'next/font/local';
import { generateTheme } from '@mmhe/client';

// const quicksandFont = localFont({
//   src: [
//     {
//       path: '../../public/assets/fonts/Quicksand/Quicksand-Medium.ttf',
//       weight: '400',
//       style: 'normal',
//     },
//     {
//       path: '../../public/assets/fonts/Quicksand/Quicksand-Bold.ttf',
//       weight: '700',
//       style: 'normal',
//     },
//   ],
// });

// const sfCompactDisplayFont = localFont({
//   src: '../../public/assets/fonts/SFCompactDisplay/SFCOMPACTDISPLAY-BOLD.otf',
// });

type Props = { children: React.ReactNode };

export const Provider: React.FC<Props> = props => {
  const [state, dispatch] = useReducer(reducer, defaultState);

  const appTheme: ThemeOptions = {};

  const theme = useMemo(() => {
    return createTheme(generateTheme(appTheme));
  }, [state]);

  return (
    <ThemeContext.Provider value={{ state, dispatch }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {props.children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
};

export default Provider;
