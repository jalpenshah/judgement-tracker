import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';
import { GameProvider, useGameContent } from './GameContext';
import Setup from '../views/Setup';
import EndGame from '../views/EndGame';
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

test('a finished round can be corrected from the scoreboard and is re-scored', async () => {
    const { result, unmount } = renderHook(() => useGameContent(), { wrapper });
    act(() => result.current.startGame(['Alice', 'Bob', 'Carol']));
    act(() => result.current.newGame());
    act(() => result.current.newGame());
    unmount();

    render(<EndGame />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: 'Fix round 1' }));
    const save = await screen.findByRole('button', { name: 'Save changes' });
    expect(save.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: "Raise Bob's bid" }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alice made their bid' }));
    fireEvent.click(save);

    await waitFor(() => expect(JSON.parse(localStorage.getItem('play')).games[0].Alice.edited).toBe(true));
    const [first, second] = JSON.parse(localStorage.getItem('play')).games;
    expect(first.Alice).toMatchObject({ hands: 0, won: false, score: -10, edited: true });
    expect(first.Bob).toMatchObject({ hands: 1, won: true, score: 10, edited: true });
    expect(first.Carol).toMatchObject({ hands: 0, won: true, score: 10 });
    expect(first.Carol.edited).toBeUndefined();
    expect(second.Alice).toMatchObject({ won: true, score: 10 });
});

test('the earlier default wake word follows the current default, custom ones are kept', () => {
    localStorage.setItem('setup', JSON.stringify({ voiceWakeWord: 'Computer' }));
    const { result, unmount } = renderHook(() => useGameContent(), { wrapper });
    expect(result.current.setup.voiceWakeWord).toBe('');
    unmount();

    localStorage.setItem('setup', JSON.stringify({ voiceWakeWord: 'Hey Judge' }));
    const { result: custom } = renderHook(() => useGameContent(), { wrapper });
    expect(custom.current.setup.voiceWakeWord).toBe('Hey Judge');
});
