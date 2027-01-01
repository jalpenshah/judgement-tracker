import { useState, useEffect, useRef } from 'react';

const readRaw = (key) => {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null;
    }
};

const parse = (raw) => {
    if (!raw) {
        return null;
    }
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
};

/**
 * State that is mirrored to localStorage so it survives the browser discarding/reloading the tab
 * (common on mobile when switching apps). It also re-syncs when the page becomes visible again or
 * when another tab/window of the app writes the same key, so a stale copy never overwrites newer data.
 * `normalize` must be a stable (module level) function that turns the stored value into a valid state.
 */
const usePersistentState = (key, normalize) => {
    const [value, setValue] = useState(() => normalize(parse(readRaw(key))));
    const lastWritten = useRef(null);

    useEffect(() => {
        const serialized = JSON.stringify(value);
        if (serialized === lastWritten.current) {
            return;
        }
        lastWritten.current = serialized;
        try {
            localStorage.setItem(key, serialized);
        } catch (e) {
            // Storage can be unavailable (private mode / quota); keep working in memory.
        }
    }, [key, value]);

    useEffect(() => {
        const sync = () => {
            const raw = readRaw(key);
            if (raw === null || raw === lastWritten.current) {
                return;
            }
            const parsed = parse(raw);
            if (parsed !== null) {
                lastWritten.current = raw;
                setValue(normalize(parsed));
            }
        };
        const onStorage = (event) => {
            if (event.key === key) {
                sync();
            }
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                sync();
            }
        };
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', sync);
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('pageshow', sync);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [key, normalize]);

    return [value, setValue];
};

export default usePersistentState;
