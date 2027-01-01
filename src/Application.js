import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { GameProvider } from './contexts/GameContext';
import { themes } from './utils/constants';
import usePersistentState from './hooks/usePersistentState';
import Header from './layouts/Header';
import Content from './layouts/Content';
import Home from './views/Home';
import Setup from './views/Setup';
import SetupPlayers from './views/SetupPlayers';
import Game from './views/Game';
import EndGame from './views/EndGame';

const fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const buildTheme = (colorScheme) => ({
  colorScheme,
  primaryColor: 'teal',
  primaryShade: { light: 7, dark: 5 },
  defaultRadius: 'md',
  fontFamily,
  headings: { fontFamily, fontWeight: 700 },
  globalStyles: (theme) => {
    const dark = theme.colorScheme === 'dark';
    return {
      ':root': {
        '--app-bg': dark ? theme.colors.dark[8] : theme.colors.gray[0],
        '--app-surface': dark ? theme.colors.dark[7] : theme.white,
        '--app-surface-2': dark ? theme.colors.dark[6] : theme.colors.gray[1],
        '--app-border': dark ? theme.colors.dark[4] : theme.colors.gray[3],
        '--app-accent': dark ? theme.colors.teal[5] : theme.colors.teal[7],
        '--app-accent-contrast': dark ? theme.colors.dark[9] : theme.white,
        '--app-win': dark ? 'rgba(18, 184, 134, 0.22)' : theme.colors.teal[0],
        '--app-lose': dark ? 'rgba(250, 82, 82, 0.2)' : theme.colors.red[0],
        '--app-danger': dark ? theme.colors.red[4] : theme.colors.red[7],
      },
      body: {
        backgroundColor: 'var(--app-bg)',
      },
    };
  },
  components: {
    Card: { defaultProps: { radius: 'lg', withBorder: true, padding: 'lg' } },
    Modal: { defaultProps: { centered: true, radius: 'lg', overlayProps: { opacity: 0.55, blur: 3 } } },
  },
});

const normalizeTheme = (stored) => (stored === themes.light ? themes.light : themes.dark);

const Application = () => {
  const [theme, setTheme] = usePersistentState('theme', normalizeTheme);
  return (
    <MantineProvider withGlobalStyles withCSSVariables withNormalizeCSS theme={buildTheme(theme)}>
      <BrowserRouter>
        <div className="app-shell">
          <Header theme={theme} setTheme={setTheme} />
          <GameProvider>
            <Content>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/setup" element={<Setup />} />
                <Route path="/setup-players" element={<SetupPlayers />} />
                <Route path="/game" element={<Game />} />
                <Route path="/end-game" element={<EndGame />} />
              </Routes>
            </Content>
          </GameProvider>
        </div>
      </BrowserRouter>
    </MantineProvider>
  );
};

export default Application;
