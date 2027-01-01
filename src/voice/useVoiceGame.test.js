import { useState } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import useVoiceGame from './useVoiceGame';

let recognition;
let spoken;

class FakeRecognition {
    constructor() {
        recognition = this;
        this.running = false;
    }
    start() {
        if (this.running) {
            throw new Error('already started');
        }
        this.running = true;
    }
    abort() {
        if (this.running) {
            this.running = false;
            setTimeout(() => this.onend?.(), 0);
        }
    }
}

beforeEach(() => {
    spoken = [];
    window.SpeechRecognition = FakeRecognition;
    window.speechSynthesis = {
        speak: (utterance) => {
            if (utterance.text) {
                spoken.push(utterance.text);
                setTimeout(() => utterance.onend?.(), 0);
            }
        },
        cancel: () => {},
    };
    window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance(text) {
        this.text = text;
    };
});

const startingPlay = {
    currentGameNo: 1,
    currentNoOfCards: 3,
    currentTrump: 'No Trump',
    currentFirstPlayer: 'Alice',
    currentLastPlayer: 'Carol',
    currentGame: Object.fromEntries(['Alice', 'Bob', 'Carol'].map((p) => [p, { hands: 0, won: true, judged: false }])),
};

// Minimal stand-in for the Game screen state the hook drives
const useHarness = (wakeWord) => {
    const [play, setPlay] = useState(startingPlay);
    const [ui, setUi] = useState({ resultOpen: false, locked: false });
    const update = (player, changes) => setPlay((prev) => ({ ...prev, currentGame: { ...prev.currentGame, [player]: { ...prev.currentGame[player], ...changes } } }));
    const voice = useVoiceGame({
        lang: 'en-US',
        speakPrompts: true,
        wakeWord,
        play,
        resultsOpen: ui.resultOpen,
        locked: ui.locked,
        actions: {
            setBid: (player, hands) => update(player, { hands, judged: true }),
            clearBid: (player) => update(player, { hands: 0, judged: false }),
            setMissed: (missed) => Object.keys(play.currentGame).forEach((p) => update(p, { won: !missed.includes(p) })),
            openResults: () => setUi({ resultOpen: true, locked: false }),
            closeResults: () => setUi((prev) => ({ ...prev, resultOpen: false })),
            lock: () => setUi((prev) => ({ ...prev, locked: true })),
            nextRound: () => {
                setUi({ resultOpen: false, locked: false });
                setPlay((prev) => ({ ...startingPlay, currentGameNo: prev.currentGameNo + 1, lastRound: prev.currentGame }));
            },
            focusPlayer: () => {},
        },
    });
    return { voice, play, ui };
};

const lastSpoken = () => spoken[spoken.length - 1];

const hear = async (text) => {
    await waitFor(() => expect(recognition.running).toBe(true));
    act(() => {
        const result = [{ transcript: text }];
        result.isFinal = true;
        recognition.onresult({ resultIndex: 0, results: [result] });
    });
};

const say = async (text, expectedReply) => {
    await hear(text);
    await waitFor(() => expect(lastSpoken()).toBe(expectedReply));
};

test('a whole round can be played without touching the screen', async () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.voice.start());
    await waitFor(() => expect(lastSpoken()).toBe('Round 1. 3 cards, no trump. Alice starts. Alice?'));

    await say('one', 'Alice, 1. Bob?');
    await say('undo', 'Cleared Alice. Alice?');
    await say('two', 'Alice, 2. Bob?');
    await say('zero', 'Bob, 0. Carol? Not 1.');
    await say('one', "Carol can't bid 1, the total would be 3. Carol? Not 1.");
    await say('two', 'Carol, 2. Total 4 of 3. Say results when the round is over.');
    expect(result.current.ui.locked).toBe(true);

    await say('results', 'Who missed?');
    expect(result.current.ui).toEqual({ resultOpen: true, locked: false });
    await say('everyone made it except Bob', 'Bob missed. Is that right?');
    await say('Carol also missed', 'Bob and Carol missed. Is that right?');
    await say('yes', 'Round 2. 3 cards, no trump. Alice starts. Alice?');

    const { lastRound } = result.current.play;
    expect(Object.fromEntries(Object.entries(lastRound).map(([p, s]) => [p, [s.hands, s.won]]))).toEqual({
        Alice: [2, true],
        Bob: [0, false],
        Carol: [2, false],
    });

    act(() => result.current.voice.stop());
    expect(result.current.voice.active).toBe(false);
    expect(recognition.running).toBe(false);
});

test('with a wake word, table talk is ignored and answers to questions need no wake word', async () => {
    const realNow = Date.now;
    let offset = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => realNow.call(Date) + offset);
    const { result } = renderHook(() => useHarness('Jarvis'));
    act(() => result.current.voice.start());
    await waitFor(() => expect(lastSpoken()).toBe('Round 1. 3 cards, no trump. Alice starts. Alice?'));
    await waitFor(() => expect(result.current.voice.awake).toBe(true));

    // Answering the question straight away doesn't need the wake word
    await say('two', 'Alice, 2. Bob?');
    await waitFor(() => expect(result.current.voice.awake).toBe(true));

    // Once the answer window has passed, chatter is ignored
    offset += 20000;
    const spokenBefore = spoken.length;
    await hear('zero');
    expect(result.current.voice.ignored).toBe(true);
    expect(result.current.play.currentGame.Bob.judged).toBe(false);
    expect(spoken.length).toBe(spokenBefore);

    // A bare wake word opens the window for the next sentence
    await hear('jarvis');
    expect(result.current.voice.awake).toBe(true);
    await say('zero', 'Bob, 0. Carol? Not 1.');
    await say('Jarvis Carol two', 'Carol, 2. Total 4 of 3. Say Jarvis, results when the round is over.');
    expect(result.current.ui.locked).toBe(true);

    // During play, nothing happens without the wake word, even if it sounds like results
    await hear('everyone made it except Bob');
    expect(result.current.ui.resultOpen).toBe(false);
    await say('jarvis what a lovely day', "Sorry, I didn't catch that.");
    await waitFor(() => expect(result.current.voice.awake).toBe(true));

    offset += 20000;
    await say('jarvis results', 'Who missed?');
    await say('Bob', 'Bob missed. Is that right?');
    await say('yes', 'Round 2. 3 cards, no trump. Alice starts. Alice?');
    expect(result.current.play.lastRound.Bob.won).toBe(false);

    act(() => result.current.voice.stop());
    expect(result.current.voice.awake).toBe(false);
    Date.now.mockRestore();
});
