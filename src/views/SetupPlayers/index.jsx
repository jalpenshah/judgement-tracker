import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
import { ActionIcon, Anchor, Badge, Button, Card, Group, Paper, Text, Title, Tooltip } from '@mantine/core';
import { UilDraggabledots, UilTrashAlt, UilPlayCircle } from '@iconscout/react-unicons';
import './index.css';
import { StrictModeDroppable } from '../../components/Droppable';
import PageHeader from '../../components/PageHeader';
import AddPlayerInput from '../../components/AddPlayerInput';
import TrumpIcon from '../../components/TrumpIcon';
import { useGameContent, isGameInProgress } from '../../contexts/GameContext';
import { defaultTrumps } from '../../utils/constants';

const minPlayers = 3;

const SetupPlayers = () => {
    const navigate = useNavigate();
    const { setup, play, setPlay, startGame } = useGameContent();
    const gameInProgress = isGameInProgress(play);
    const trumps = setup.trumps.length > 0 ? setup.trumps : defaultTrumps;

    // Restore the line-up being built if the page was reloaded (e.g. after switching apps on mobile)
    const [players, setPlayers] = useState(() => (!gameInProgress && play.players.length > 0 ? play.players : setup.players));

    useEffect(() => {
        // Keep the draft line-up saved, but never touch the players of a game that is already running
        setPlay((prev) => (isGameInProgress(prev) ? prev : { ...prev, players }));
    }, [players, setPlay]);

    const playGame = () => {
        if (players.length >= minPlayers) {
            startGame(players);
            // Replace so the back button from the game doesn't land on this screen again
            navigate('/game', { replace: true });
        }
    };

    const onDragEnd = (e) => {
        if (!e.destination) {
            return;
        }
        const sorted = Array.from(players);
        const [removed] = sorted.splice(e.source.index, 1);
        sorted.splice(e.destination.index, 0, removed);
        setPlayers(sorted);
    };

    return (
        <div className="setup-players-page">
            <PageHeader title="New game" description="Add players in seating order — the first player leads round 1." backTo="/" backLabel="Home" />

            <Card mb="lg" className="game-summary">
                <Group position="apart" spacing="sm">
                    <Group spacing="xs">
                        <Badge size="lg" variant="light" tt="none">
                            {setup.noOfPacks || 1} {Number(setup.noOfPacks) === 1 ? 'pack' : 'packs'}
                        </Badge>
                        <Text size="sm" color="dimmed">
                            Trump order
                        </Text>
                        <Group spacing={6} className="trump-strip">
                            {trumps.map((trump) => (
                                <Tooltip key={trump} label={trump} withinPortal>
                                    <span className="trump-chip">
                                        <TrumpIcon trump={trump} size={24} />
                                    </span>
                                </Tooltip>
                            ))}
                        </Group>
                    </Group>
                    <Anchor component={Link} to="/setup" size="sm">
                        Edit in Setup
                    </Anchor>
                </Group>
            </Card>

            <Card>
                <Group position="apart" mb="md">
                    <Title order={4}>Players</Title>
                    <Badge variant="light" color={players.length >= minPlayers ? 'teal' : 'gray'}>
                        {players.length} added
                    </Badge>
                </Group>
                <AddPlayerInput players={players} onAdd={(player) => setPlayers([...players, player])} />
                {players.length > 0 ? (
                    <DragDropContext onDragEnd={onDragEnd}>
                        <StrictModeDroppable droppableId="players">
                            {(provided) => (
                                <div className="player-list" {...provided.droppableProps} ref={provided.innerRef}>
                                    {players.map((player, index) => (
                                        <Draggable key={player} draggableId={player} index={index}>
                                            {(provided, snapshot) => (
                                                <Paper withBorder radius="md" className={`player-row ${snapshot.isDragging ? 'is-dragging' : ''}`} ref={provided.innerRef} {...provided.draggableProps}>
                                                    <span className="player-handle" aria-label={`Drag ${player}`} {...provided.dragHandleProps}>
                                                        <UilDraggabledots size={20} />
                                                    </span>
                                                    <span className="player-seat">{index + 1}</span>
                                                    <Text fw={600} className="player-name">
                                                        {player}
                                                    </Text>
                                                    {index === 0 && (
                                                        <Badge size="sm" variant="light">
                                                            Leads
                                                        </Badge>
                                                    )}
                                                    <ActionIcon color="red" variant="subtle" aria-label={`Remove ${player}`} onClick={() => setPlayers(players.filter((p) => p !== player))}>
                                                        <UilTrashAlt size={18} />
                                                    </ActionIcon>
                                                </Paper>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </StrictModeDroppable>
                    </DragDropContext>
                ) : (
                    <Text color="dimmed" size="sm" mt="md">
                        No players yet. Add at least {minPlayers} to start.
                    </Text>
                )}
            </Card>

            <div className="start-bar">
                <Button size="lg" fullWidth leftIcon={<UilPlayCircle />} disabled={players.length < minPlayers} onClick={playGame}>
                    Start game
                </Button>
                {players.length < minPlayers && (
                    <Text size="xs" color="dimmed" ta="center" mt={6}>
                        Add {minPlayers - players.length} more {minPlayers - players.length === 1 ? 'player' : 'players'} to start
                    </Text>
                )}
            </div>
        </div>
    );
};

export default SetupPlayers;
