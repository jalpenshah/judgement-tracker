import React from 'react';
import { Link } from 'react-router-dom';
import { ActionIcon, Box, Group, Text, Tooltip } from '@mantine/core';
import { UilMoon, UilSun } from '@iconscout/react-unicons';
import './index.css';
import logo from '../../assets/images/logo.svg';
import { themes } from '../../utils/constants';

const Header = ({ theme, setTheme }) => {
  const isDark = theme === themes.dark;
  const nextTheme = isDark ? themes.light : themes.dark;
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <Box
      component="header"
      className="header"
      sx={(t) => ({
        backgroundColor: t.colorScheme === 'dark' ? 'rgba(26, 27, 30, 0.85)' : 'rgba(255, 255, 255, 0.85)',
        borderBottom: `1px solid ${t.colorScheme === 'dark' ? t.colors.dark[5] : t.colors.gray[2]}`,
      })}
    >
      <Group position="apart" noWrap className="header-inner">
        <Link to="/" className="brand" aria-label="Judgement Tracker home">
          <img className="logo" src={logo} alt="" />
          <Text component="span" className="brand-name">
            Judgement Tracker
          </Text>
        </Link>
        <Tooltip label={label} withinPortal>
          <ActionIcon variant="default" size="lg" radius="md" aria-label={label} onClick={() => setTheme(nextTheme)}>
            {isDark ? <UilSun size={20} /> : <UilMoon size={20} />}
          </ActionIcon>
        </Tooltip>
      </Group>
    </Box>
  );
};

export default Header;
