import React, { useEffect, useMemo, useState } from 'react';
import { ActionIcon, Alert, Button, Group, Modal, Switch, Text } from '@mantine/core';
import { UilAngleLeft, UilAngleRight, UilCheckCircle, UilMinus, UilPlus, UilTimesCircle } from '@iconscout/react-unicons';
import { calculateScore, useGameContent } from '../../contexts/GameContext';
import TrumpIcon from '../TrumpIcon';
import './index.css';

const roundOf = (game) => Object.values(game || {})[0] || null;
const toDraft = (game) => Object.fromEntries(Object.entries(game || {}).map(([player, stats]) => [player, { hands: stats.hands, won: Boolean(stats.won) }]));

/**
 * Fixes the bids and made/missed results of a finished round. Opens on `initialGameNo`
 * (the latest round by default) and can step between rounds while nothing is unsaved.
 */
const EditRoundModal = ({ opened, onClose, initialGameNo }) => {
    const { play, setup, updateRound } = useGameContent();
    const games = useMemo(() => play.games.filter((game) => Object.keys(game).length > 0), [play.games]);
    const [gameNo, setGameNo] = useState(null);
    // Unsaved edits, tied to the round they were made on
    const [draft, setDraft] = useState({ gameNo: null, values: {} });

    const index = Math.max(0, games.findIndex((game) => roundOf(game).gameNo === gameNo));
    const game = games.length > 0 ? games[gameNo === null ? games.length - 1 : index] : null;
    const round = roundOf(game);

    useEffect(() => {
        if (opened) {
            setDraft({ gameNo: null, values: {} });
            setGameNo(initialGameNo ?? roundOf(games[games.length - 1])?.gameNo ?? null);
        }
        // Only pick the starting round when the dialog opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [opened, initialGameNo]);

    if (!game) {
        return null;
    }

    const players = [...play.players.filter((p) => game[p]), ...Object.keys(game).filter((p) => !play.players.includes(p))];
    const cards = round.cards;
    const hasCards = typeof cards === 'number';
    const entryFor = (player) => (draft.gameNo === round.gameNo && draft.values[player]) || toDraft(game)[player];
    const dirty = players.some((p) => entryFor(p).hands !== game[p].hands || entryFor(p).won !== Boolean(game[p].won));
    const totalBids = players.reduce((sum, p) => sum + entryFor(p).hands, 0);
    const invalidTotal = hasCards && totalBids === cards;

    const change = (player, patch) =>
        setDraft((prev) => {
            const values = prev.gameNo === round.gameNo ? prev.values : {};
            return { gameNo: round.gameNo, values: { ...values, [player]: { ...(values[player] || toDraft(game)[player]), ...patch } } };
        });
    const reset = () => setDraft({ gameNo: null, values: {} });
    const goTo = (offset) => setGameNo(roundOf(games[index + offset]).gameNo);

    const save = () => {
        updateRound(round.gameNo, Object.fromEntries(players.map((p) => [p, entryFor(p)])));
        reset();
        onClose();
    };

    return (
        <Modal opened={opened} onClose={onClose} title={<Text fw={700}>Fix a finished round</Text>}>
            <Group position="apart" noWrap mb="md" className="edit-round-nav">
                <ActionIcon variant="default" size="lg" aria-label="Previous round" disabled={index === 0 || dirty} onClick={() => goTo(-1)}>
                    <UilAngleLeft size={20} />
                </ActionIcon>
                <Group spacing="xs" noWrap>
                    <TrumpIcon trump={round.trump} size={28} />
                    <div>
                        <Text fw={700}>
                            Round {round.gameNo}
                            {hasCards && ` · ${cards} ${cards === 1 ? 'card' : 'cards'}`}
                        </Text>
                        <Text size="xs" color="dimmed">
                            {round.trump} · bids {totalBids}
                            {hasCards && `/${cards}`}
                        </Text>
                    </div>
                </Group>
                <ActionIcon variant="default" size="lg" aria-label="Next round" disabled={index === games.length - 1 || dirty} onClick={() => goTo(1)}>
                    <UilAngleRight size={20} />
                </ActionIcon>
            </Group>

            {players.map((player) => {
                const entry = entryFor(player);
                const score = calculateScore(entry, setup);
                return (
                    <Group key={player} position="apart" noWrap className={`edit-round-row ${entry.won ? 'is-won' : 'is-lost'}`}>
                        <div className="edit-round-player">
                            <Text fw={600} truncate>
                                {player}
                            </Text>
                            <Text size="xs" color="dimmed">
                                {entry.won ? 'Made it' : 'Missed'} · {score > 0 ? `+${score}` : score}
                            </Text>
                        </div>
                        <Group spacing={4} noWrap className="edit-round-stepper">
                            <ActionIcon variant="default" aria-label={`Lower ${player}'s bid`} disabled={entry.hands <= 0} onClick={() => change(player, { hands: entry.hands - 1 })}>
                                <UilMinus size={16} />
                            </ActionIcon>
                            <Text fw={700} className="edit-round-bid" data-testid={`bid-${player}`}>
                                {entry.hands}
                            </Text>
                            <ActionIcon variant="default" aria-label={`Raise ${player}'s bid`} disabled={hasCards && entry.hands >= cards} onClick={() => change(player, { hands: entry.hands + 1 })}>
                                <UilPlus size={16} />
                            </ActionIcon>
                        </Group>
                        <Switch
                            size="lg"
                            aria-label={`${player} made their bid`}
                            checked={entry.won}
                            onLabel={<UilCheckCircle size={16} />}
                            offLabel={<UilTimesCircle size={16} />}
                            color="teal"
                            onChange={(event) => change(player, { won: event.currentTarget.checked })}
                        />
                    </Group>
                );
            })}

            {invalidTotal && (
                <Alert color="red" variant="light" mt="md">
                    Bids can’t add up to {cards}, the number of cards dealt. Check the bids again.
                </Alert>
            )}

            <Group mt="lg" position="right">
                <Button variant="default" onClick={dirty ? reset : onClose}>
                    {dirty ? 'Reset' : 'Close'}
                </Button>
                <Button disabled={!dirty || invalidTotal} onClick={save}>
                    Save changes
                </Button>
            </Group>
        </Modal>
    );
};

export default EditRoundModal;
