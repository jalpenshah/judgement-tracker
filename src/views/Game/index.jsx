import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { Carousel } from '@mantine/carousel';
import { useMediaQuery } from '@mantine/hooks';
import { ActionIcon, Avatar, Badge, Button, Card, Group, Modal, Switch, Text, Title, Tooltip, useMantineTheme } from '@mantine/core';
import { UilStopCircle, UilCheckCircle, UilTimesCircle, UilPlay, UilLock, UilInfoCircle, UilTimes, UilArrowRight, UilMicrophone, UilHistory } from '@iconscout/react-unicons';
import { useGameContent } from '../../contexts/GameContext';
import LockScreen from '../../components/LockScreen';
import TrumpIcon from '../../components/TrumpIcon';
import usePersistentState from '../../hooks/usePersistentState';
import VoicePanel from '../../components/VoicePanel';
import EditRoundModal from '../../components/EditRoundModal';
import useVoiceGame from '../../voice/useVoiceGame';
import { isVoiceSupported } from '../../voice/useSpeech';
import { defaultWakeWord } from '../../utils/constants';

const defaultUi = { gameNo: null, locked: false, resultOpen: false, slide: 0 };
const normalizeUi = (stored) => ({ ...defaultUi, ...(stored && typeof stored === 'object' ? stored : {}) });
const avatarColors = ['teal', 'indigo', 'grape', 'orange', 'cyan', 'pink', 'lime', 'violet', 'yellow', 'blue'];

const Stat = ({ label, value, danger }) => (
    <div className="round-stat">
        <Text size="xs" color="dimmed" tt="uppercase" fw={600}>
            {label}
        </Text>
        <Text fw={700} className={danger ? 'is-danger' : ''} truncate>
            {value}
        </Text>
    </div>
);

const Game = () => {
    const navigate = useNavigate();
    const theme = useMantineTheme();
    const isMobile = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);
    const { setup, play, setPlay, newGame } = useGameContent();
    const [gameInfoModal, setGameInfoModal] = useState(false);
    const [endGameModal, setEndGameModal] = useState(false);
    const [editRoundModal, setEditRoundModal] = useState(false);
    const emblaRef = useRef(null);

    // Lock screen, result dialog and carousel position are persisted per round, so switching apps
    // (which can make mobile browsers reload the page) doesn't reveal locked bids or lose progress.
    const [storedUi, setStoredUi] = usePersistentState('gameUi', normalizeUi);
    const ui = storedUi.gameNo === play.currentGameNo ? storedUi : defaultUi;
    const updateUi = useCallback(
        (patch) => setStoredUi((prev) => ({ ...(prev.gameNo === play.currentGameNo ? prev : defaultUi), ...patch, gameNo: play.currentGameNo })),
        [setStoredUi, play.currentGameNo]
    );
    const openLockModal = ui.locked;
    const openEnterScoreModal = ui.resultOpen;
    const setOpenLockModal = (locked) => updateUi({ locked });
    const setOpenEnterScoreModal = (resultOpen) => updateUi({ resultOpen });

    useEffect(() => {
        if (play.players.length === 0) {
            navigate('/');
        }
    }, [play, navigate]);

    const currentSum = Object.values(play.currentGame).reduce((sum, playerStats) => sum + playerStats.hands, 0);
    // The last player may not call the number of hands that makes the total equal to the cards dealt,
    // so only the other players' calls count towards the restricted value.
    const othersSum = Object.entries(play.currentGame).reduce((sum, [player, playerStats]) => (player === play.currentLastPlayer ? sum : sum + playerStats.hands), 0);
    const lastPlayerCompulsory = play.currentNoOfCards - othersSum;
    const canPlay = currentSum !== play.currentNoOfCards;
    const judgedCount = Object.values(play.currentGame).filter((playerStats) => playerStats.judged).length;
    const cardsLabel = `${play.currentNoOfCards} ${play.currentNoOfCards === 1 ? 'card' : 'cards'}`;

    const initiateNextGame = () => {
        // The dialog stays on screen while it animates out; ignore extra taps once the round has moved on
        if (!openEnterScoreModal) {
            return;
        }
        setOpenEnterScoreModal(false);
        setGameInfoModal(false);
        newGame(play.currentGameNo);
    };

    const updateCurrentGamePlayer = (player, changes) => {
        setPlay((prev) => {
            if (!prev.currentGame[player]) {
                return prev;
            }
            return {
                ...prev,
                currentGame: {
                    ...prev.currentGame,
                    [player]: { ...prev.currentGame[player], ...changes },
                },
            };
        });
    };

    const selectHandForPlayer = (hands, player) => {
        // Auto move to the next player once a call is selected
        emblaRef.current?.scrollNext();
        updateCurrentGamePlayer(player, { hands, judged: true });
    };

    const isRestricted = (player, hands) => player === play.currentLastPlayer && lastPlayerCompulsory === hands;

    const handlePlayerHandClick = (player, hands) => {
        if (!isRestricted(player, hands)) {
            selectHandForPlayer(hands, player);
        }
    };

    const openResults = () => {
        if (canPlay) {
            setOpenEnterScoreModal(true);
            setOpenLockModal(false);
        }
    };

    const players = Object.keys(play.currentGame);

    const voiceAvailable = setup.voiceEnabled && isVoiceSupported();
    const voice = useVoiceGame({
        lang: setup.voiceLang,
        speakPrompts: setup.voiceSpeak,
        wakeWord: setup.voiceWakeWordEnabled ? setup.voiceWakeWord.trim() || defaultWakeWord : '',
        play,
        resultsOpen: openEnterScoreModal,
        locked: openLockModal,
        actions: {
            setBid: (player, hands) => updateCurrentGamePlayer(player, { hands, judged: true }),
            clearBid: (player) => updateCurrentGamePlayer(player, { hands: 0, judged: false }),
            setMissed: (missed) =>
                setPlay((prev) => ({
                    ...prev,
                    currentGame: Object.fromEntries(Object.entries(prev.currentGame).map(([player, stats]) => [player, { ...stats, won: !missed.includes(player) }])),
                })),
            openResults: () => updateUi({ resultOpen: true, locked: false }),
            closeResults: () => updateUi({ resultOpen: false }),
            lock: () => updateUi({ locked: true }),
            nextRound: initiateNextGame,
            focusPlayer: (player) => {
                const index = players.indexOf(player);
                if (index >= 0) {
                    emblaRef.current?.scrollTo(index);
                }
            },
        },
    });
    const voiceHint = voiceAvailable && voice.active && voice.message;

    const bids = [...Array(play.currentNoOfCards + 1)].map((e, i) => play.currentNoOfCards - i);

    return (
        <div className="game-page">
            <Card className="round-card" mb="md">
                <Group position="apart" noWrap align="flex-start">
                    <Group noWrap spacing="md">
                        <div className="round-trump">
                            <TrumpIcon trump={play.currentTrump} size={40} />
                        </div>
                        <div>
                            <Text size="xs" color="dimmed" tt="uppercase" fw={700}>
                                Round {play.currentGameNo} · {play.currentTrump}
                            </Text>
                            <Title order={2} className="round-title">
                                {cardsLabel}
                            </Title>
                        </div>
                    </Group>
                    <Group spacing="xs" noWrap>
                        {play.games.length > 0 && (
                            <Tooltip label="Fix previous rounds" withinPortal>
                                <ActionIcon variant="default" size="lg" aria-label="Fix previous rounds" onClick={() => setEditRoundModal(true)}>
                                    <UilHistory size={20} />
                                </ActionIcon>
                            </Tooltip>
                        )}
                        <Tooltip label="Round details" withinPortal>
                            <ActionIcon variant="default" size="lg" aria-label="Round details" onClick={() => setGameInfoModal(true)}>
                                <UilInfoCircle size={20} />
                            </ActionIcon>
                        </Tooltip>
                    </Group>
                </Group>
                <div className="round-stats">
                    <Stat label="Leads" value={play.currentFirstPlayer} />
                    <Stat label="Last" value={play.currentLastPlayer} />
                    <Stat label="Bids" value={`${currentSum} / ${play.currentNoOfCards}`} danger={!canPlay} />
                </div>
            </Card>

            {voiceAvailable && <VoicePanel voice={voice} />}

            <div className="bid-strip" role="list" aria-label="Bids">
                {players.map((player, index) => {
                    const playerStats = play.currentGame[player];
                    return (
                        <button
                            type="button"
                            role="listitem"
                            key={player}
                            className={`bid-chip ${playerStats.judged ? 'is-judged' : ''} ${ui.slide === index ? 'is-active' : ''}`}
                            onClick={() => emblaRef.current?.scrollTo(index)}
                        >
                            <span className="bid-chip-name">{player}</span>
                            <span className="bid-chip-value">{playerStats.judged ? playerStats.hands : '–'}</span>
                        </button>
                    );
                })}
            </div>

            {play.players.length > 0 && (
                <Carousel
                    key={play.currentGameNo}
                    slideSize="33.333%"
                    slideGap="md"
                    breakpoints={[
                        { maxWidth: 'md', slideSize: '50%' },
                        { maxWidth: 'xs', slideSize: '88%', slideGap: 'sm' },
                    ]}
                    align={isMobile ? 'center' : 'start'}
                    loop
                    withControls={!isMobile}
                    controlsOffset={-8}
                    initialSlide={ui.slide}
                    getEmblaApi={(embla) => (emblaRef.current = embla)}
                    onSlideChange={(slide) => updateUi({ slide })}
                    className="bid-carousel"
                >
                    {players.map((player, index) => {
                        const playerStats = play.currentGame[player];
                        const isLast = player === play.currentLastPlayer;
                        return (
                            <Carousel.Slide key={player}>
                                <Card className={`player-card ${playerStats.judged ? 'is-judged' : ''}`}>
                                    <Group position="apart" noWrap mb="sm">
                                        <Group noWrap spacing="sm" style={{ minWidth: 0 }}>
                                            <Avatar radius="xl" color={avatarColors[index % avatarColors.length]}>
                                                {player.slice(0, 2).toUpperCase()}
                                            </Avatar>
                                            <Text fw={700} fz="lg" truncate>
                                                {player}
                                            </Text>
                                        </Group>
                                        {player === play.currentFirstPlayer && <Badge variant="light">Leads</Badge>}
                                        {isLast && (
                                            <Badge variant="light" color="orange">
                                                Last
                                            </Badge>
                                        )}
                                    </Group>
                                    <Text size="sm" color="dimmed" mb="sm">
                                        {playerStats.judged ? (
                                            <>
                                                Bid <b>{playerStats.hands}</b> — tap to change
                                            </>
                                        ) : (
                                            'How many hands?'
                                        )}
                                    </Text>
                                    <div className="bid-grid">
                                        {bids.map((hands) => {
                                            const restricted = isRestricted(player, hands);
                                            const selected = playerStats.judged && playerStats.hands === hands;
                                            return (
                                                <button
                                                    type="button"
                                                    key={hands}
                                                    className={`bid-button ${selected ? 'selected' : ''}`}
                                                    aria-pressed={selected}
                                                    aria-label={`${player} bids ${hands}`}
                                                    disabled={restricted}
                                                    onClick={() => handlePlayerHandClick(player, hands)}
                                                >
                                                    {hands}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {isLast && lastPlayerCompulsory >= 0 && lastPlayerCompulsory <= play.currentNoOfCards && (
                                        <Text size="xs" mt="sm" className="restricted-note">
                                            Can’t bid {lastPlayerCompulsory} — total would equal the cards dealt
                                        </Text>
                                    )}
                                </Card>
                            </Carousel.Slide>
                        );
                    })}
                </Carousel>
            )}

            <div className="action-bar">
                <div className="action-bar-inner">
                    <Button variant="default" size="md" leftIcon={<UilStopCircle size={18} />} onClick={() => setEndGameModal(true)}>
                        End
                    </Button>
                    <Tooltip label="Lock screen" withinPortal>
                        <ActionIcon variant="default" size={42} radius="md" aria-label="Lock screen" disabled={!canPlay} onClick={() => canPlay && setOpenLockModal(true)}>
                            <UilLock size={20} />
                        </ActionIcon>
                    </Tooltip>
                    <Button size="md" className="action-primary" rightIcon={<UilArrowRight size={18} />} disabled={!canPlay} onClick={openResults}>
                        {judgedCount < players.length ? `Play (${judgedCount}/${players.length} bid)` : 'Play'}
                    </Button>
                </div>
            </div>

            <Modal opened={gameInfoModal} onClose={() => setGameInfoModal(false)} title={<Text fw={700}>Round {play.currentGameNo}</Text>}>
                <Group spacing="sm" mb="md">
                    <TrumpIcon trump={play.currentTrump} size={32} />
                    <div>
                        <Text fw={700}>{cardsLabel}</Text>
                        <Text size="sm" color="dimmed">
                            Trump: {play.currentTrump}
                        </Text>
                    </div>
                </Group>
                <Group spacing="xs" mb="md">
                    <Badge variant="light">Leads: {play.currentFirstPlayer}</Badge>
                    <Badge variant="light" color="orange">
                        Last: {play.currentLastPlayer}
                    </Badge>
                    <Badge variant="light" color={canPlay ? 'gray' : 'red'}>
                        Bids: {currentSum}/{play.currentNoOfCards}
                    </Badge>
                </Group>
                {players.map((player) => (
                    <Group key={player} position="apart" className="info-row">
                        <Text>{player}</Text>
                        <Group spacing="xs">
                            <Text fw={700}>{play.currentGame[player].hands}</Text>
                            <Badge size="sm" variant="dot" color={play.currentGame[player].judged ? 'teal' : 'gray'}>
                                {play.currentGame[player].judged ? 'Bid' : 'Pending'}
                            </Badge>
                        </Group>
                    </Group>
                ))}
            </Modal>

            <Modal opened={openLockModal} onClose={() => setOpenLockModal(false)} fullScreen={isMobile} size="lg" withCloseButton={false} padding={0} className="lockscreen-modal">
                <div className={`fullscreen ${isMobile ? 'is-full' : ''}`}>
                    <LockScreen />
                    <ActionIcon className="lockscreen-close" variant="default" size="lg" radius="xl" aria-label="Close lock screen" onClick={() => setOpenLockModal(false)}>
                        <UilTimes size={18} />
                    </ActionIcon>
                    <div className="lockscreen-btns">
                        <Text fw={700} fz="xl" ta="center">
                            Round {play.currentGameNo} in play
                        </Text>
                        {voiceHint && (
                            <Group spacing={6} noWrap position="center" className="voice-hint">
                                <UilMicrophone size={16} />
                                <Text size="sm">Say “{voice.wakeWord ? `${voice.wakeWord}, results` : 'results'}” when the round is over</Text>
                            </Group>
                        )}
                        <Button size="lg" leftIcon={<UilPlay size={18} />} disabled={!canPlay} onClick={openResults}>
                            Enter results
                        </Button>
                        <Button size="lg" variant="default" onClick={() => setOpenLockModal(false)}>
                            Back to bids
                        </Button>
                    </div>
                </div>
            </Modal>

            <Modal opened={openEnterScoreModal} onClose={() => setOpenEnterScoreModal(false)} title={<Text fw={700}>Round {play.currentGameNo} results</Text>}>
                <Text size="sm" color="dimmed" mb="sm">
                    Switch off anyone who missed their bid.
                </Text>
                {voiceHint && (
                    <Group spacing={6} noWrap className="voice-hint" mb="sm">
                        <UilMicrophone size={16} />
                        <Text size="sm">{voice.message}</Text>
                    </Group>
                )}
                {players.map((player) => {
                    const won = play.currentGame[player].won;
                    return (
                        <Group key={player} position="apart" noWrap className={`result-row ${won ? 'is-won' : 'is-lost'}`}>
                            <div style={{ minWidth: 0 }}>
                                <Text fw={600} truncate>
                                    {player}
                                </Text>
                                <Text size="xs" color="dimmed">
                                    Bid {play.currentGame[player].hands} · {won ? 'Made it' : 'Missed'}
                                </Text>
                            </div>
                            <Switch
                                size="lg"
                                aria-label={`${player} made their bid`}
                                checked={won}
                                onLabel={<UilCheckCircle size={16} />}
                                offLabel={<UilTimesCircle size={16} />}
                                color="teal"
                                onChange={(event) => updateCurrentGamePlayer(player, { won: event.currentTarget.checked })}
                            />
                        </Group>
                    );
                })}
                <Button fullWidth size="md" mt="lg" rightIcon={<UilArrowRight size={18} />} onClick={initiateNextGame}>
                    Next round
                </Button>
            </Modal>

            <EditRoundModal opened={editRoundModal} onClose={() => setEditRoundModal(false)} />

            <Modal opened={endGameModal} onClose={() => setEndGameModal(false)} title={<Text fw={700}>End the game?</Text>}>
                <Text>You’ll see the final scoreboard. You can still come back to this round from there.</Text>
                <Group mt="lg" position="right">
                    <Button variant="default" onClick={() => setEndGameModal(false)}>
                        Keep playing
                    </Button>
                    <Button color="red" onClick={() => navigate('/end-game')}>
                        End game
                    </Button>
                </Group>
            </Modal>
        </div>
    );
};

export default Game;
