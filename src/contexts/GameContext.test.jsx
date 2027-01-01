import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';
import { GameProvider, useGameContent } from './GameContext';
import Setup from '../views/Setup';
import { availableTrumps, defaultTrumps } from '../utils/constants';

const wrapper = ({ children }) => (
    <MantineProvider>
        <MemoryRouter>
            <GameProvider>{children}</GameProvider>
        </MemoryRouter>
    </MantineProvider>
);

beforeEach(() => {
    localStorage.clear();
});

test('new and previously saved setups leave No Trump unselected', () => {
    const { result, unmount } = renderHook(() => useGameContent(), { wrapper });
    expect(result.current.setup.trumps).toEqual(defaultTrumps);
    expect(result.current.setup.trumpOrder).toEqual(availableTrumps);
    unmount();

    localStorage.setItem('setup', JSON.stringify({
        trumps: ['Cut', 'Hearts'],
        trumpOrder: ['Cut', 'Hearts', 'Spades', 'Diamonds', 'Clubs'],
    }));
    const { result: restored } = renderHook(() => useGameContent(), { wrapper });
    expect(restored.current.setup.trumps).toEqual(['Cut', 'Hearts']);
    expect(restored.current.setup.trumpOrder).toEqual(['Cut', 'Hearts', 'Spades', 'Diamonds', 'Clubs', 'No Trump']);
});

test('No Trump can be enabled, reordered and played after restoring setup', async () => {
    localStorage.setItem('setup', JSON.stringify({
        trumps: ['Cut'],
        trumpOrder: ['Cut', 'Hearts', 'Spades', 'Diamonds', 'Clubs'],
    }));
    const { unmount } = render(<Setup />, { wrapper });

    const checkbox = await screen.findByRole('checkbox', { name: 'No Trump' });
    expect(checkbox.checked).toBe(false);
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: 'Move No Trump up' }));
    await waitFor(() => {
        expect(JSON.parse(localStorage.getItem('setup'))).toMatchObject({
            trumps: ['Cut', 'No Trump'],
            trumpOrder: ['Cut', 'Hearts', 'Spades', 'Diamonds', 'No Trump', 'Clubs'],
        });
    });
    unmount();

    const { result: game, unmount: unmountGame } = renderHook(() => useGameContent(), { wrapper });
    act(() => game.current.startGame(['Alice', 'Bob', 'Carol']));
    expect(game.current.play.currentTrump).toBe('Cut');
    act(() => game.current.newGame());
    expect(game.current.play.currentTrump).toBe('No Trump');
    unmountGame();

    const { result: resumed } = renderHook(() => useGameContent(), { wrapper });
    expect(resumed.current.play.currentTrump).toBe('No Trump');
    act(() => resumed.current.newGame());
    expect(resumed.current.play.currentTrump).toBe('Cut');
    expect(resumed.current.play.games[1].Alice.trump).toBe('No Trump');
});
