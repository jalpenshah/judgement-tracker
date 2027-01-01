import React, { useMemo, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './index.css';
import { Button, Card, Group, Text, ThemeIcon, Title } from '@mantine/core';
import { UilTrophy, UilArrowLeft, UilHome, UilPen } from '@iconscout/react-unicons';
import { useGameContent } from '../../contexts/GameContext';
import GradientText from '../../components/GradientText';
import Celebrate from '../../components/Celebrate';
import PageHeader from '../../components/PageHeader';
import TrumpIcon from '../../components/TrumpIcon';
import EditRoundModal from '../../components/EditRoundModal';
import { makeCommaSeparatedString } from '../../utils/utils';

const consolidate = (games) => {
    const record = {};
    games.forEach((game) => {
        Object.keys(game).forEach((plyr) => {
            // Older saved games may hold scores as strings; coerce so totals don't concatenate
            const score = Number(game[plyr].score) || 0;
            const won = Boolean(game[plyr].won);
            const prev = record[plyr] || { player: plyr, score: 0, winCount: 0, loseCount: 0, winScore: 0, loseScore: 0 };
            record[plyr] = {
                player: plyr,
                score: prev.score + score,
                winCount: prev.winCount + (won ? 1 : 0),
                loseCount: prev.loseCount + (won ? 0 : 1),
                winScore: prev.winScore + (won ? score : 0),
                loseScore: prev.loseScore + (won ? 0 : score),
            };
        });
    });
    const sorted = Object.values(record).sort((a, b) => b.score - a.score);
    sorted.forEach((entry, i) => {
        entry.rank = i > 0 && entry.score === sorted[i - 1].score ? sorted[i - 1].rank : i + 1;
    });
    return sorted;
};

const EndGame = () => {
    const navigate = useNavigate();
    const { play } = useGameContent();
    const [editing, setEditing] = useState(null);

    useEffect(() => {
        if (play.players.length === 0) {
            navigate('/');
        }
    }, [play, navigate]);

    const games = useMemo(() => play.games.filter((game) => Object.keys(game).length > 0), [play.games]);
    const standings = useMemo(() => consolidate(games), [games]);
    const winners = standings.filter((entry) => entry.rank === 1);

    return (
        <div className="end-page">
            <PageHeader
                title="Scoreboard"
                description={`${games.length} ${games.length === 1 ? 'round' : 'rounds'} played`}
                actions={
                    <>
                        <Button component={Link} to="/game" variant="default" leftIcon={<UilArrowLeft size={18} />}>
                            Back to game
                        </Button>
                        <Button component={Link} to="/" leftIcon={<UilHome size={18} />}>
                            Home
                        </Button>
                    </>
                }
            />

            {standings.length === 0 ? (
                <Card>
                    <Text color="dimmed" ta="center" py="xl">
                        No rounds completed yet. Finish a round to see scores here.
                    </Text>
                </Card>
            ) : (
                <>
                    <Card className="winner-card" mb="lg">
                        <Celebrate />
                        <Group noWrap spacing="md" className="winner-content">
                            <ThemeIcon size={56} radius="xl" variant="gradient" gradient={{ from: 'yellow', to: 'orange' }}>
                                <UilTrophy size={30} />
                            </ThemeIcon>
                            <div style={{ minWidth: 0 }}>
                                <Text size="xs" color="dimmed" tt="uppercase" fw={700}>
                                    {winners.length > 1 ? 'Winners' : 'Winner'}
                                </Text>
                                <GradientText fz="1.75rem" fw={800} lh={1.2}>
                                    {makeCommaSeparatedString(winners.map((winner) => winner.player))}
                                </GradientText>
                                <Text size="sm" color="dimmed">
                                    {winners[0].score} points
                                </Text>
                            </div>
                        </Group>
                    </Card>

                    <Card mb="lg" p={0}>
                        <Title order={4} px="lg" pt="lg" pb="sm">
                            Standings
                        </Title>
                        {standings.map((entry) => (
                            <div key={entry.player} className="standing-row">
                                <span className={`rank rank-${entry.rank}`}>{entry.rank}</span>
                                <div className="standing-name">
                                    <Text fw={700} truncate>
                                        {entry.player}
                                    </Text>
                                    <Text size="xs" color="dimmed">
                                        Won {entry.winCount} ({entry.winScore}) · Lost {entry.loseCount} ({entry.loseScore})
                                    </Text>
                                </div>
                                <Text fw={800} fz="xl" className="standing-score">
                                    {entry.score}
                                </Text>
                            </div>
                        ))}
                    </Card>

                    <Card p={0}>
                        <Group position="apart" px="lg" pt="lg" pb="sm" spacing="xs">
                            <Title order={4}>Scorecard</Title>
                            <Text size="xs" color="dimmed">
                                Tap a round to fix a mistake
                            </Text>
                        </Group>
                        <div className="table-wrapper">
                            <table className="scorecard">
                                <thead>
                                    <tr>
                                        <th className="sticky-col">Player</th>
                                        {games.map((game, index) => {
                                            const round = game[Object.keys(game)[0]];
                                            const edited = Object.values(game).some((stats) => stats.edited);
                                            return (
                                                <th key={index}>
                                                    <button type="button" className="round-head" aria-label={`Fix round ${round.gameNo}`} onClick={() => setEditing(round.gameNo)}>
                                                        <span>
                                                            #{round.gameNo}
                                                            {edited && <UilPen size={10} className="round-edited" aria-label="edited" />}
                                                        </span>
                                                        <TrumpIcon trump={round.trump} size={18} />
                                                        <span className="round-cards">{round.cards}c</span>
                                                    </button>
                                                </th>
                                            );
                                        })}
                                        <th className="total-col">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {play.players.map((player) => (
                                        <tr key={player}>
                                            <td className="sticky-col">{player}</td>
                                            {games.map((game, index) =>
                                                game[player] ? (
                                                    <td key={index} className={`is-editable ${game[player].won ? 'is-won' : 'is-lost'}`} onClick={() => setEditing(game[player].gameNo)}>
                                                        <div className="cell-score">{game[player].score}</div>
                                                        <div className="cell-bid">bid {game[player].hands}</div>
                                                    </td>
                                                ) : (
                                                    <td key={index}>–</td>
                                                )
                                            )}
                                            <td className="total-col">{standings.find((entry) => entry.player === player)?.score ?? 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                    <EditRoundModal opened={editing !== null} initialGameNo={editing} onClose={() => setEditing(null)} />
                </>
            )}
        </div>
    );
};

export default EndGame;
