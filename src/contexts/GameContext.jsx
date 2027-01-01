import React, { createContext, useContext, useState, useCallback } from 'react';
import { availableTrumps, defaultMaxGameSet, defaultNegativeMultiplier, defaultPositiveFormula, defaultTrumps, defaultPacks, defaultVoiceLang, voiceLanguages } from '../utils/constants';
import usePersistentState from '../hooks/usePersistentState';

export const GameContext = createContext();

const initialSetup = {
    players: [],
    negativeMultiplier: defaultNegativeMultiplier,
    positiveFormula: defaultPositiveFormula,
    trumps: defaultTrumps,
    trumpOrder: availableTrumps,
    noOfPacks: defaultPacks,
    maxGamesSet: defaultMaxGameSet,
    voiceEnabled: false,
    voiceSpeak: true,
    voiceLang: defaultVoiceLang,
    voiceWakeWordEnabled: true,
    // Empty means "use the app's default wake word"
    voiceWakeWord: '',
};

const initialPlay = {
    players: [],
    currentGame: {},
    games: [],
    maxGamesSet: defaultMaxGameSet,
    maxNoOfCards: 0,
    currentGameNo: 0,
    currentNoOfCards: 0,
    increaseCards: false,
    currentTrump: null,
    currentFirstPlayer: null,
    currentLastPlayer: null,
};

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const validTrumps = (list) => (Array.isArray(list) ? list.filter((trump, index) => availableTrumps.includes(trump) && list.indexOf(trump) === index) : []);

const normalizeSetup = (stored) => {
    const setup = { ...initialSetup, ...(isObject(stored) ? stored : {}) };
    const selected = Array.isArray(setup.trumps) ? validTrumps(setup.trumps) : defaultTrumps;
    // Full play order of every trump (selected or not), so a re-selected trump keeps its position
    const ordered = validTrumps(setup.trumpOrder).length > 0 ? validTrumps(setup.trumpOrder) : selected;
    const trumpOrder = [...ordered, ...availableTrumps.filter((trump) => !ordered.includes(trump))];
    return {
        ...setup,
        players: Array.isArray(setup.players) ? setup.players : [],
        trumpOrder,
        trumps: trumpOrder.filter((trump) => selected.includes(trump)),
        positiveFormula: setup.positiveFormula || defaultPositiveFormula,
        voiceEnabled: setup.voiceEnabled === true,
        voiceSpeak: setup.voiceSpeak !== false,
        voiceLang: voiceLanguages.some((lang) => lang.value === setup.voiceLang) ? setup.voiceLang : defaultVoiceLang,
        voiceWakeWordEnabled: setup.voiceWakeWordEnabled !== false,
        // "Computer" was only ever saved as the earlier default, so it now follows the current default
        voiceWakeWord: typeof setup.voiceWakeWord === 'string' && setup.voiceWakeWord.trim() !== 'Computer' ? setup.voiceWakeWord : '',
    };
};

const normalizePlay = (stored) => {
    const play = { ...initialPlay, ...(isObject(stored) ? stored : {}) };
    return {
        ...play,
        players: Array.isArray(play.players) ? play.players : [],
        games: Array.isArray(play.games) ? play.games : [],
        currentGame: isObject(play.currentGame) ? play.currentGame : {},
    };
};

// Setup inputs are stored as typed strings, so coerce them before doing any maths.
const toNumber = (value, fallback) => {
    const number = Number(value);
    return value !== '' && value !== null && Number.isFinite(number) ? number : fallback;
};

const calculateWinningScore = (positiveFormula, hands) => {
    try {
        const formula = (positiveFormula || defaultPositiveFormula).replaceAll('x', hands);
        // eslint-disable-next-line no-eval
        const value = eval(formula);
        return typeof value === 'number' && Number.isFinite(value) ? value : hands * 10;
    } catch (error) {
        console.error('Formula invalid, considering 10x as default');
        return hands * 10;
    }
};

export const calculateScore = ({ hands, won }, setup) => {
    const negativeMultiplier = toNumber(setup.negativeMultiplier, defaultNegativeMultiplier);
    if (won) {
        return hands === 0 ? 10 : calculateWinningScore(setup.positiveFormula, hands);
    }
    return hands === 0 ? negativeMultiplier : hands * negativeMultiplier;
};

const calculateNoOfCards = (play) => {
    const lastGameCards = play.currentNoOfCards;
    const lastGameIncrease = play.increaseCards;
    if (lastGameCards === 0) {
        return { nextCard: play.maxNoOfCards, increase: false };
    }
    if (lastGameCards === play.maxNoOfCards && lastGameIncrease) {
        return { nextCard: play.maxNoOfCards, increase: false };
    }
    if (lastGameCards === 1 && !lastGameIncrease) {
        return { nextCard: 1, increase: true };
    }
    if (lastGameCards === 1 && lastGameIncrease) {
        return { nextCard: 2, increase: lastGameIncrease };
    }
    if (lastGameCards === play.maxNoOfCards && !lastGameIncrease) {
        return { nextCard: play.maxNoOfCards - 1, increase: lastGameIncrease };
    }
    return {
        nextCard: lastGameIncrease ? lastGameCards + 1 : lastGameCards - 1,
        increase: lastGameIncrease,
    };
};

const calculateFirstAndLastPlayer = (play) => {
    const currentIndex = play.currentFirstPlayer ? play.players.indexOf(play.currentFirstPlayer) : -1;
    if (currentIndex === -1 || currentIndex === play.players.length - 1) {
        return { fplayer: play.players[0], lplayer: play.players[play.players.length - 1] };
    }
    return { fplayer: play.players[currentIndex + 1], lplayer: play.players[currentIndex] };
};

// Pure: builds the next round from the previous play state, scoring the round that just finished.
const buildNextRound = (play, setup) => {
    const { nextCard, increase } = calculateNoOfCards(play);
    const { fplayer, lplayer } = calculateFirstAndLastPlayer(play);

    const completedGame = {};
    for (const [player, stats] of Object.entries(play.currentGame)) {
        completedGame[player] = { ...stats, score: calculateScore(stats, setup), gameNo: play.currentGameNo };
    }

    // Derive the next trump from the current one (instead of in-memory state) so the rotation
    // continues correctly after the page is reloaded.
    const trumps = setup.trumps && setup.trumps.length > 0 ? setup.trumps : defaultTrumps;
    const trump = trumps[(trumps.indexOf(play.currentTrump) + 1) % trumps.length];

    const playerStat = {};
    const indexOfFirstPlayer = play.players.indexOf(fplayer);
    for (let i = 0; i < play.players.length; i++) {
        const player = play.players[(indexOfFirstPlayer + i) % play.players.length];
        playerStat[player] = {
            hands: 0,
            won: true,
            score: 0,
            judged: false,
            gameNo: 0,
            lastPlayer: player === lplayer,
            trump,
            cards: nextCard,
        };
    }

    return {
        ...play,
        currentGameNo: play.currentGameNo + 1,
        currentNoOfCards: nextCard,
        increaseCards: increase,
        games: Object.keys(completedGame).length > 0 ? [...play.games, completedGame] : [],
        currentGame: playerStat,
        currentTrump: trump,
        currentFirstPlayer: fplayer,
        currentLastPlayer: lplayer,
    };
};

export const isGameInProgress = (play) => Boolean(play && play.players.length > 0 && play.currentGameNo > 0);

export const GameProvider = ({ children }) => {
    const [setup, setSetup] = usePersistentState('setup', normalizeSetup);
    const [play, setPlay] = usePersistentState('play', normalizePlay);
    const [history, setHistory] = useState({});

    const startGame = useCallback((players) => {
        const noOfPacks = Math.max(1, toNumber(setup.noOfPacks, defaultPacks));
        const maxNoOfCards = Math.max(1, Math.floor((noOfPacks * 52) / players.length));
        setPlay(buildNextRound({ ...initialPlay, players: [...players], maxGamesSet: setup.maxGamesSet, maxNoOfCards }, setup));
    }, [setup, setPlay]);

    // `expectedGameNo` guards against a double tap (or a stale screen) advancing more than one round.
    const newGame = useCallback((expectedGameNo) => {
        setPlay((prev) => {
            if (expectedGameNo !== undefined && prev.currentGameNo !== expectedGameNo) {
                return prev;
            }
            return buildNextRound(prev, setup);
        });
    }, [setup, setPlay]);

    // Corrects a finished round: `results` maps player → { hands, won }; scores are recalculated.
    const updateRound = useCallback((gameNo, results) => {
        setPlay((prev) => ({
            ...prev,
            games: prev.games.map((game) => {
                const round = Object.values(game)[0];
                if (!round || round.gameNo !== gameNo) {
                    return game;
                }
                return Object.fromEntries(
                    Object.entries(game).map(([player, stats]) => {
                        if (!results[player]) {
                            return [player, stats];
                        }
                        const hands = Math.max(0, Math.min(Number(results[player].hands) || 0, stats.cards ?? Infinity));
                        const won = Boolean(results[player].won);
                        if (hands === stats.hands && won === stats.won) {
                            return [player, stats];
                        }
                        return [player, { ...stats, hands, won, score: calculateScore({ hands, won }, setup), edited: true }];
                    })
                );
            }),
        }));
    }, [setup, setPlay]);

    const initiateGame = useCallback(() => {
        setPlay(initialPlay);
    }, [setPlay]);

    return (
        <GameContext.Provider
            value={{
                setup,
                setSetup,
                play,
                setPlay,
                history,
                setHistory,
                startGame,
                newGame,
                updateRound,
                initiateGame,
            }}
        >
            {children}
        </GameContext.Provider>
    );
};

export const useGameContent = () => {
    const context = useContext(GameContext);
    if (typeof context === 'undefined') {
        throw new Error('The `useGameContent` is accesible only under GameProvider');
    }
    return context;
};
