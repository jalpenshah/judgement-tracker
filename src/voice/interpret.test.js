import { findWakeWord, interpret } from './interpret';

const players = ['Alice', 'Bob', 'Carol', 'Devendra'];
const bidding = { phase: 'bidding', players, currentBidder: 'Bob' };

test.each([
    ['two', 'Bob', 2],
    ['3', 'Bob', 3],
    ['nil', 'Bob', 0],
    ['to', 'Bob', 2],
    ['I will take four', 'Bob', 4],
    ['Carol 1', 'Carol', 1],
    ['the vendra three', 'Devendra', 3],
    ['Alice says two no three', 'Alice', 3],
])('bidding: "%s" → %s bids %i', (speech, player, hands) => {
    expect(interpret(speech, bidding)).toEqual({ type: 'bid', player, hands });
});

test('bidding ignores long table talk and understands undo, repeat and stop', () => {
    expect(interpret('I think I have two aces in my hand right now', bidding)).toBeNull();
    expect(interpret('undo', bidding)).toEqual({ type: 'undo' });
    expect(interpret('repeat', bidding)).toEqual({ type: 'repeat' });
    expect(interpret('stop listening', bidding)).toEqual({ type: 'stop' });
});

test('playing waits for results, but still accepts bid changes and direct results', () => {
    const playing = { phase: 'playing', players };
    expect(interpret('two', playing)).toBeNull();
    expect(interpret('round over', playing)).toEqual({ type: 'results' });
    expect(interpret('Bob 2', playing)).toEqual({ type: 'bid', player: 'Bob', hands: 2 });
    expect(interpret('Bob missed', playing)).toEqual({ type: 'missed', missed: ['Bob'] });
});

test.each([
    ['Bob and Carol', ['Bob', 'Carol']],
    ['Bob missed', ['Bob']],
    ['nobody', []],
    ['everyone made it', []],
    ['everyone made it except Bob', ['Bob']],
    ['all missed except Alice', ['Bob', 'Carol', 'Devendra']],
    ['only Alice made it', ['Bob', 'Carol', 'Devendra']],
    ['Bob did not make it', ['Bob']],
    ['nobody made it', players],
])('results: "%s"', (speech, missed) => {
    expect(interpret(speech, { phase: 'results', players })).toEqual({ type: 'missed', missed });
});

test('confirming results', () => {
    const confirm = { phase: 'confirm', players };
    expect(interpret('yes', confirm)).toEqual({ type: 'confirm' });
    expect(interpret('next round', confirm)).toEqual({ type: 'confirm' });
    expect(interpret('no', confirm)).toEqual({ type: 'reject' });
    expect(interpret('no Carol also missed', confirm)).toEqual({ type: 'missed', missed: ['Carol'], mode: 'add' });
    expect(interpret('Bob made it', confirm)).toEqual({ type: 'missed', missed: ['Bob'], mode: 'remove' });
    expect(interpret('only Bob missed', confirm)).toEqual({ type: 'missed', missed: ['Bob'] });
    expect(interpret('not yet', { phase: 'results', players })).toEqual({ type: 'cancel' });
    expect(interpret('what a game', confirm)).toBeNull();
});

test.each([
    ['Jarvis, Bob two', 'Jarvis', 'bob two'],
    ['jervis results', 'Jarvis', 'results'],
    ['hey jarvis', 'Jarvis', ''],
    ['so anyway jarvis everyone made it', 'Jarvis', 'everyone made it'],
    ['computers results', 'Computer', 'results'],
    ['hey judge Carol one', 'Hey Judge', 'carol one'],
    ['judge undo', 'Hey Judge', 'undo'],
    ['score keeper status', 'Scorekeeper', 'status'],
])('wake word: "%s" with %s → "%s"', (speech, wakeWord, command) => {
    expect(findWakeWord(speech, wakeWord)).toEqual({ command });
});

test('table talk without the wake word is not a command', () => {
    expect(findWakeWord('Bob two', 'Jarvis')).toBeNull();
    expect(findWakeWord('ask Travis about it', 'Jarvis')).toBeNull();
    expect(findWakeWord('I judged that badly', 'Hey Judge')).toBeNull();
    expect(findWakeWord('my computing class', 'Computer')).toBeNull();
});
