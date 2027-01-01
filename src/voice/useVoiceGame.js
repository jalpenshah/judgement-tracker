import { useCallback, useEffect, useRef, useState } from 'react';
import useSpeech from './useSpeech';
import { interpret } from './interpret';
import { makeCommaSeparatedString } from '../utils/utils';

const cardsPhrase = (cards) => `${cards} ${cards === 1 ? 'card' : 'cards'}`;
const trumpPhrase = (trump) => (trump === 'No Trump' ? 'no trump' : `${trump} trump`);

const missedPhrase = (players, missed) => {
    if (missed.length === 0) {
        return 'Everyone made it.';
    }
    if (missed.length === players.length) {
        return 'Everyone missed.';
    }
    return `${makeCommaSeparatedString(missed)} missed.`;
};

const deriveState = (play, resultsOpen, resultStage) => {
    const players = Object.keys(play.currentGame);
    const stats = play.currentGame;
    const cards = play.currentNoOfCards;
    const last = play.currentLastPlayer;
    const sum = players.reduce((total, p) => total + stats[p].hands, 0);
    const othersSum = players.reduce((total, p) => (p === last ? total : total + stats[p].hands), 0);
    const pendingBidder = players.find((p) => !stats[p].judged) || null;
    const phase = resultsOpen ? (resultStage === 'confirm' ? 'confirm' : 'results') : pendingBidder ? 'bidding' : 'playing';
    return {
        players,
        stats,
        cards,
        last,
        sum,
        restrictedBid: cards - othersSum,
        canPlay: sum !== cards,
        pendingBidder,
        phase,
        missed: players.filter((p) => !stats[p].won),
    };
};

/**
 * Hands-free round flow: announce the round, ask each player for a bid, lock the screen while cards
 * are played, then ask who missed and move to the next round once confirmed.
 * `actions` are Game screen callbacks; they're read through a ref so the latest ones are always used.
 */
const useVoiceGame = ({ lang, speakPrompts, play, resultsOpen, locked, actions }) => {
    const [resultStage, setResultStage] = useState('ask');
    const [message, setMessage] = useState('');
    const [heard, setHeard] = useState('');
    const [nonce, setNonce] = useState(0);
    const announcedRoundRef = useRef(null);
    const prefixRef = useRef('');
    const lastPromptRef = useRef('');
    const lastBidRef = useRef(null);

    const state = deriveState(play, resultsOpen, resultStage);
    const stateRef = useRef(state);
    stateRef.current = state;
    const actionsRef = useRef(actions);
    actionsRef.current = actions;
    const playRef = useRef(play);
    playRef.current = play;

    const refresh = (prefix = '') => {
        prefixRef.current = prefix;
        setNonce((n) => n + 1);
    };

    const onTranscript = (alternatives) => {
        const current = stateRef.current;
        const context = { phase: current.phase, players: current.players, currentBidder: current.pendingBidder };
        let intent = null;
        for (const alternative of alternatives) {
            intent = interpret(alternative, context);
            if (intent) {
                break;
            }
        }
        setHeard(alternatives[0] || '');
        if (!intent) {
            return;
        }
        const act = actionsRef.current;
        switch (intent.type) {
            case 'stop':
                speech.stop();
                setMessage('Voice control stopped.');
                break;
            case 'repeat':
                say(lastPromptRef.current);
                break;
            case 'status': {
                const summary = current.players.map((p) => (current.stats[p].judged ? `${p} ${current.stats[p].hands}` : `${p} pending`)).join(', ');
                const total = current.phase === 'playing' ? '' : `Total ${current.sum} of ${current.cards}. `;
                say(`${summary}. ${total}${lastPromptRef.current}`);
                break;
            }
            case 'bid': {
                const { player, hands } = intent;
                if (hands > current.cards) {
                    say(`Only ${cardsPhrase(current.cards)} this round. ${lastPromptRef.current}`);
                } else if (player === current.last && hands === current.restrictedBid) {
                    say(`${player} can't bid ${hands}, the total would be ${current.cards}. ${lastPromptRef.current}`);
                } else {
                    act.setBid(player, hands);
                    lastBidRef.current = player;
                    refresh(`${player}, ${hands}.`);
                }
                break;
            }
            case 'undo': {
                const judged = current.players.filter((p) => current.stats[p].judged);
                const target = judged.includes(lastBidRef.current) ? lastBidRef.current : judged[judged.length - 1];
                if (target) {
                    act.clearBid(target);
                    lastBidRef.current = null;
                    refresh(`Cleared ${target}.`);
                }
                break;
            }
            case 'results':
                if (current.canPlay) {
                    act.openResults();
                }
                break;
            case 'missed': {
                if (current.phase === 'playing') {
                    if (!current.canPlay) {
                        break;
                    }
                    act.openResults();
                }
                let missed = intent.missed;
                if (intent.mode === 'add') {
                    missed = current.players.filter((p) => current.missed.includes(p) || missed.includes(p));
                } else if (intent.mode === 'remove') {
                    missed = current.missed.filter((p) => !missed.includes(p));
                }
                act.setMissed(missed);
                setResultStage('confirm');
                refresh();
                break;
            }
            case 'reject':
                setResultStage('ask');
                refresh();
                break;
            case 'cancel':
                act.closeResults();
                refresh();
                break;
            case 'confirm':
                act.nextRound();
                break;
            default:
                break;
        }
    };

    const speech = useSpeech({ lang, speakPrompts, onTranscript });
    const { speak } = speech;

    const say = useCallback(
        (text) => {
            setMessage(text);
            speak(text);
        },
        [speak]
    );

    // Results start with "who missed?" every time the dialog is opened
    useEffect(() => {
        if (!resultsOpen) {
            setResultStage('ask');
        }
    }, [resultsOpen]);

    const phaseKey = state.phase === 'bidding' ? `bidding:${state.pendingBidder}` : state.phase;

    useEffect(() => {
        if (!speech.active) {
            return;
        }
        const current = stateRef.current;
        const currentPlay = playRef.current;
        const parts = [];
        if (announcedRoundRef.current !== currentPlay.currentGameNo) {
            announcedRoundRef.current = currentPlay.currentGameNo;
            lastBidRef.current = null;
            parts.push(`Round ${currentPlay.currentGameNo}. ${cardsPhrase(current.cards)}, ${trumpPhrase(currentPlay.currentTrump)}. ${currentPlay.currentFirstPlayer} starts.`);
        }
        if (prefixRef.current) {
            parts.push(prefixRef.current);
            prefixRef.current = '';
        }

        let prompt = '';
        if (current.phase === 'bidding') {
            const bidder = current.pendingBidder;
            const restricted = bidder === current.last && current.restrictedBid >= 0 && current.restrictedBid <= current.cards;
            prompt = restricted ? `${bidder}? Not ${current.restrictedBid}.` : `${bidder}?`;
            actionsRef.current.focusPlayer(bidder);
        } else if (current.phase === 'playing') {
            if (current.canPlay) {
                prompt = `Total ${current.sum} of ${current.cards}. Say results when the round is over.`;
                if (!locked) {
                    actionsRef.current.lock();
                }
            } else {
                prompt = `The total can't be ${current.cards}. Someone needs to change their bid.`;
            }
        } else if (current.phase === 'results') {
            prompt = 'Who missed?';
        } else {
            prompt = `${missedPhrase(current.players, current.missed)} Is that right?`;
        }
        lastPromptRef.current = prompt;
        say([...parts, prompt].join(' '));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [speech.active, nonce, play.currentGameNo, phaseKey]);

    const start = () => {
        announcedRoundRef.current = null;
        setHeard('');
        speech.start();
    };

    const stop = () => {
        speech.stop();
        setMessage('');
    };

    return { active: speech.active, status: speech.status, error: speech.error, message, heard, phase: state.phase, start, stop };
};

export default useVoiceGame;
