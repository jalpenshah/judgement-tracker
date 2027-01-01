// Turns a spoken transcript into a game intent. Kept pure so it can be unit tested.

const strongNumbers = {
    zero: 0, nil: 0, nill: 0, null: 0, none: 0, nothing: 0, nada: 0,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};
// Homophones the recogniser often returns for short number answers; only used when nothing clearer was said
const weakNumbers = { oh: 0, o: 0, won: 1, to: 2, too: 2, tu: 2, free: 3, tree: 3, for: 4, fore: 4, ate: 8 };

const stopWords = new Set([
    'a', 'an', 'and', 'the', 'to', 'too', 'for', 'of', 'is', 'it', 'i', 'im', 'ill', 'we', 'he', 'she', 'they', 'you',
    'bid', 'bids', 'call', 'calls', 'say', 'says', 'take', 'takes', 'want', 'wants', 'will', 'yes', 'no', 'not',
    'all', 'every', 'everyone', 'everybody', 'nobody', 'none', 'one', 'made', 'make', 'missed', 'miss', 'lost',
    'except', 'but', 'got', 'won', 'did', 'didnt', 'that', 'this', 'right', 'round', 'results', 'result',
    'hand', 'hands', 'okay', 'ok', 'next', 'then', 'so', 'just', 'only', 'also', 'plus', 'with',
]);

export const normalize = (text) =>
    String(text || '')
        .toLowerCase()
        .replace(/(\d+)/g, ' $1 ')
        .replace(/[’']/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const tokenize = (text) => (text ? text.split(' ') : []);

const levenshtein = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const temp = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = temp;
        }
    }
    return row[b.length];
};

const soundexCodes = { b: 1, f: 1, p: 1, v: 1, c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2, d: 3, t: 3, l: 4, m: 5, n: 5, r: 6 };
const soundex = (word) => {
    const letters = word.replace(/[^a-z]/g, '');
    if (!letters) {
        return '';
    }
    let code = letters[0];
    let last = soundexCodes[letters[0]];
    for (const ch of letters.slice(1)) {
        const digit = soundexCodes[ch];
        if (digit && digit !== last) {
            code += digit;
        }
        if (ch !== 'h' && ch !== 'w') {
            last = digit;
        }
    }
    return (code + '000').slice(0, 4);
};

const nameDistance = (candidate, name) => {
    if (candidate === name) {
        return 0;
    }
    const allowed = name.length >= 8 ? 2 : name.length >= 4 ? 1 : 0;
    const distance = levenshtein(candidate, name);
    if (distance <= allowed) {
        return distance;
    }
    if (candidate.length >= 3 && !stopWords.has(candidate) && soundex(candidate) === soundex(name)) {
        return allowed + 1;
    }
    return Infinity;
};

// Players mentioned in the text, in the order they were spoken
export const findPlayers = (text, players) => {
    const tokens = tokenize(text);
    const candidates = [];
    tokens.forEach((token, index) => {
        candidates.push({ value: token, index });
        if (index < tokens.length - 1) {
            // "the vendra" → "thevendra" helps with names the recogniser splits in two
            candidates.push({ value: token + tokens[index + 1], index });
        }
    });
    const found = [];
    players.forEach((player) => {
        const name = player.toLowerCase();
        let best = null;
        candidates.forEach(({ value, index }) => {
            if (/\d/.test(value)) {
                return;
            }
            const distance = nameDistance(value, name);
            if (distance !== Infinity && (!best || distance < best.distance || (distance === best.distance && index < best.index))) {
                best = { distance, index };
            }
        });
        if (best) {
            found.push({ player, index: best.index });
        }
    });
    return found.sort((a, b) => a.index - b.index).map((entry) => entry.player);
};

// The last clearly spoken number wins ("two, no three" → 3); homophones are only a fallback
export const findNumber = (text) => {
    let strong = null;
    let weak = null;
    tokenize(text).forEach((token) => {
        if (/^\d+$/.test(token)) {
            strong = Number(token);
        } else if (token in strongNumbers) {
            strong = strongNumbers[token];
        } else if (token in weakNumbers) {
            weak = weakNumbers[token];
        }
    });
    return strong !== null ? strong : weak;
};

const has = (text, pattern) => pattern.test(text);

const greetings = new Set(['hey', 'hi', 'hello', 'ok', 'okay']);

// The distinctive part of a wake phrase: "Hey Judge" → ["judge"]. Greetings are optional when spoken.
export const wakeWordTokens = (wakeWord) => {
    const tokens = tokenize(normalize(wakeWord));
    const core = tokens.filter((token) => !greetings.has(token));
    return core.length > 0 ? core : tokens;
};

/**
 * Looks for the wake word in a transcript. Returns null when it wasn't said, otherwise the
 * command spoken after it ("jarvis bob two" → "bob two"; a bare "jarvis" → "").
 * Matching tolerates the recogniser's small slips ("computers") and joined/split words.
 */
export const findWakeWord = (transcript, wakeWord) => {
    const core = wakeWordTokens(wakeWord);
    if (core.length === 0) {
        return null;
    }
    const target = core.join('');
    const allowed = target.length >= 9 ? 2 : target.length >= 6 ? 1 : 0;
    const tokens = tokenize(normalize(transcript));
    for (let start = 0; start < tokens.length; start++) {
        // Try the same number of words first, then the recogniser joining or splitting a word
        for (const size of [core.length, core.length - 1, core.length + 1]) {
            if (size < 1 || start + size > tokens.length) {
                continue;
            }
            const candidate = tokens.slice(start, start + size).join('');
            if (candidate === target || (allowed > 0 && Math.abs(candidate.length - target.length) <= allowed && levenshtein(candidate, target) <= allowed)) {
                return { command: tokens.slice(start + size).join(' ') };
            }
        }
    }
    return null;
};

const stopPattern = /\b(stop|pause|turn off|quit) (listening|voice|the voice)\b/;
const repeatPattern = /^(repeat|again|say (that|it) again|pardon|sorry|what|come again|repeat that|one more time)$/;
const statusPattern = /\b(status|score so far|whats the total|what is the total|total so far|who is left|whos left)\b/;
const undoPattern = /\b(undo|go back|back|change (that|it)|wrong|mistake)\b/;
const yesPattern = /^(yes|yeah|yep|yup|correct|confirm|confirmed|okay|ok|thats right|that is right|right|next|next round|sure|go ahead|done|perfect|good)\b/;
const noPattern = /^(no|nope|nah|not (right|correct)|incorrect|wrong|change)\b/;
const resultsPattern = /\b(results?|scores?|round (is )?(over|done|finished|complete)|(we are|were|all|round) (done|finished)|finished|hands are done)\b/;
const cancelPattern = /^(cancel|not yet|wait|hold on|back|go back|still playing)\b/;
const bidKeywords = /\b(bid|bids|call|calls|say|says|take|takes|want|wants|going|go)\b/;

const nobodyPattern = /\b(nobody|no one|noone|none|no body)\b/;
const everyonePattern = /\b(everyone|everybody|every one|all)\b/;
const madePattern = /\b(made|make|makes|won|win|got|achieved|succeeded|passed)\b/;
const missedPattern = /\b(missed|miss|misses|lost|lose|failed|fail|didnt|did not|broke|short)\b/;
const exceptPattern = /\b(except|but|apart from|other than|besides|excluding)\b/;
const alsoPattern = /\b(also|too|as well|plus)\b/;
const onlyPattern = /\b(only|just)\b/;

// The players who missed their bid, or null when the text doesn't describe results
export const parseMissed = (text, players) => {
    const except = text.match(exceptPattern);
    if (except) {
        const before = text.slice(0, except.index);
        const named = findPlayers(text.slice(except.index + except[0].length), players);
        if (named.length > 0) {
            return has(before, missedPattern) && !has(before, madePattern) ? players.filter((p) => !named.includes(p)) : named;
        }
    }
    const named = findPlayers(text, players);
    if (has(text, nobodyPattern) && named.length === 0) {
        return has(text, madePattern) && !has(text, missedPattern) ? [...players] : [];
    }
    if (named.length > 0) {
        return has(text, madePattern) && !has(text, missedPattern) ? players.filter((p) => !named.includes(p)) : named;
    }
    if (has(text, everyonePattern)) {
        return has(text, missedPattern) && !has(text, madePattern) ? [...players] : [];
    }
    return null;
};

/**
 * phase: 'bidding' | 'playing' | 'results' | 'confirm'
 * Returns an intent, or null when the utterance isn't relevant (e.g. table chatter).
 */
export const interpret = (transcript, { phase, players, currentBidder }) => {
    const text = normalize(transcript);
    if (!text) {
        return null;
    }
    if (has(text, stopPattern)) {
        return { type: 'stop' };
    }
    if (has(text, repeatPattern)) {
        return { type: 'repeat' };
    }
    if (has(text, statusPattern)) {
        return { type: 'status' };
    }

    const tokens = tokenize(text);
    const named = findPlayers(text, players);
    const number = findNumber(text);

    if (phase === 'bidding' || phase === 'playing') {
        if (named.length > 0 && number !== null && (tokens.length <= 6 || has(text, bidKeywords))) {
            return { type: 'bid', player: named[0], hands: number };
        }
        // A bare number is the current bidder's call; longer sentences are likely table talk
        if (phase === 'bidding' && currentBidder && number !== null && named.length === 0 && (tokens.length <= 4 || has(text, bidKeywords))) {
            return { type: 'bid', player: currentBidder, hands: number };
        }
        if (has(text, undoPattern) && number === null) {
            return { type: 'undo' };
        }
        if (phase === 'playing') {
            if (has(text, resultsPattern)) {
                return { type: 'results' };
            }
            const missed = has(text, missedPattern) || has(text, madePattern) ? parseMissed(text, players) : null;
            if (missed) {
                return { type: 'missed', missed };
            }
        }
        return null;
    }

    if (phase === 'confirm' && has(text, yesPattern) && named.length === 0) {
        return { type: 'confirm' };
    }
    // Corrections to an already heard list: "Carol also missed", "Bob made it"
    if (phase === 'confirm' && named.length > 0 && !has(text, exceptPattern) && !has(text, onlyPattern)) {
        if (has(text, alsoPattern) && !has(text, madePattern)) {
            return { type: 'missed', missed: named, mode: 'add' };
        }
        if (has(text, madePattern) && !has(text, missedPattern)) {
            return { type: 'missed', missed: named, mode: 'remove' };
        }
    }
    if (has(text, cancelPattern) && named.length === 0) {
        return { type: 'cancel' };
    }
    const missed = parseMissed(text, players);
    if (missed) {
        return { type: 'missed', missed };
    }
    if (phase === 'confirm' && has(text, noPattern)) {
        return { type: 'reject' };
    }
    return null;
};
