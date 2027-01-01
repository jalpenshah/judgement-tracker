import React from 'react';
import './index.css';
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
import { ActionIcon, Badge, Card, CloseButton, Group, Paper, SimpleGrid, Stack, Switch, Text, TextInput, ThemeIcon, Title } from '@mantine/core';
import { UilUsersAlt, UilSlidersV, UilLayerGroup, UilDraggabledots, UilAngleUp, UilAngleDown } from '@iconscout/react-unicons';
import { useGameContent } from '../../contexts/GameContext';
import { StrictModeDroppable } from '../../components/Droppable';
import PageHeader from '../../components/PageHeader';
import AddPlayerInput from '../../components/AddPlayerInput';
import TrumpIcon from '../../components/TrumpIcon';

const SectionCard = ({ icon: Icon, color, title, description, aside, children }) => (
    <Card>
        <Group position="apart" align="flex-start" noWrap mb="md">
            <Group noWrap spacing="sm" align="flex-start">
                <ThemeIcon size={38} radius="md" variant="light" color={color}>
                    <Icon size={20} />
                </ThemeIcon>
                <div>
                    <Title order={4}>{title}</Title>
                    <Text color="dimmed" size="sm">
                        {description}
                    </Text>
                </div>
            </Group>
            {aside}
        </Group>
        {children}
    </Card>
);

const Setup = () => {
    const { setup, setSetup } = useGameContent();
    const { players, negativeMultiplier, positiveFormula, maxGamesSet, noOfPacks, trumps, trumpOrder } = setup;

    // Functional updates so several quick edits never overwrite each other with a stale setup
    const updateSetup = (changes) => setSetup((prev) => ({ ...prev, ...changes }));

    // Selected trumps are always kept in the user's chosen order
    const updateTrump = (selectedTrump, checked) => {
        setSetup((prev) => ({
            ...prev,
            trumps: prev.trumpOrder.filter((trump) => (trump === selectedTrump ? checked : prev.trumps.includes(trump))),
        }));
    };
    const moveTrump = (fromIndex, toIndex) => {
        setSetup((prev) => {
            if (toIndex < 0 || toIndex >= prev.trumpOrder.length || fromIndex === toIndex) {
                return prev;
            }
            const order = [...prev.trumpOrder];
            const [moved] = order.splice(fromIndex, 1);
            order.splice(toIndex, 0, moved);
            return {
                ...prev,
                trumpOrder: order,
                trumps: order.filter((trump) => prev.trumps.includes(trump)),
            };
        });
    };
    const onTrumpDragEnd = (result) => {
        if (result.destination) {
            moveTrump(result.source.index, result.destination.index);
        }
    };

    return (
        <div className="setup-page">
            <PageHeader title="Setup" description="Defaults used every time you start a new game." backTo="/" backLabel="Home" />
            <SimpleGrid cols={2} spacing="lg" breakpoints={[{ maxWidth: 'md', cols: 1 }]} style={{ alignItems: 'start' }}>
                <Stack spacing="lg">
                    <SectionCard
                        icon={UilUsersAlt}
                        color="teal"
                        title="Frequent players"
                        description="Pre-filled when you start a new game."
                        aside={<Badge variant="light">{players.length}</Badge>}
                    >
                        <AddPlayerInput players={players} onAdd={(player) => updateSetup({ players: [...players, player] })} />
                        {players.length > 0 ? (
                            <Group spacing="xs" mt="md">
                                {players.map((player) => (
                                    <Badge
                                        key={player}
                                        size="lg"
                                        radius="sm"
                                        variant="outline"
                                        color="gray"
                                        tt="none"
                                        pr={3}
                                        rightSection={<CloseButton size="sm" radius="xl" aria-label={`Remove ${player}`} onClick={() => updateSetup({ players: players.filter((p) => p !== player) })} />}
                                    >
                                        {player}
                                    </Badge>
                                ))}
                            </Group>
                        ) : (
                            <Text color="dimmed" size="sm" mt="sm">
                                No players yet — you can also add them when starting a game.
                            </Text>
                        )}
                    </SectionCard>

                    <SectionCard icon={UilSlidersV} color="indigo" title="Rules & scoring" description="How rounds are dealt and scored.">
                        <SimpleGrid cols={2} spacing="md" breakpoints={[{ maxWidth: 'xs', cols: 1 }]}>
                            <TextInput
                                label="Packs of cards"
                                description="Decks shuffled together"
                                inputMode="numeric"
                                value={noOfPacks}
                                onChange={(e) => /^[0-9]{0,2}$/.test(e.target.value) && updateSetup({ noOfPacks: e.target.value })}
                            />
                            <TextInput
                                label="Game sets"
                                description="Maximum game sets to play"
                                inputMode="numeric"
                                value={maxGamesSet}
                                onChange={(e) => /^[1-9]{0,1}$/.test(e.target.value) && updateSetup({ maxGamesSet: e.target.value })}
                            />
                            <TextInput
                                label="Win score formula"
                                description="x = hands called, e.g. 10*x → 20 for 2"
                                value={positiveFormula}
                                onChange={(e) => e.target.value.includes('x') && /^[x0-9+\-*/]+$/.test(e.target.value) && updateSetup({ positiveFormula: e.target.value })}
                            />
                            <TextInput
                                label="Loss multiplier"
                                description="× hands called when a bid fails"
                                inputMode="numeric"
                                value={negativeMultiplier}
                                onChange={(e) => /^-?[0-9]*$/.test(e.target.value) && updateSetup({ negativeMultiplier: e.target.value })}
                            />
                        </SimpleGrid>
                    </SectionCard>
                </Stack>

                <SectionCard
                    icon={UilLayerGroup}
                    color="grape"
                    title="Trumps"
                    description="Rounds rotate through enabled trumps in this order. Drag or use the arrows to reorder."
                    aside={
                        <Badge variant="light" color="grape" style={{ flex: 'none' }}>
                            {trumps.length}/{trumpOrder.length} on
                        </Badge>
                    }
                >
                    <DragDropContext onDragEnd={onTrumpDragEnd}>
                        <StrictModeDroppable droppableId="trumps">
                            {(provided) => (
                                <div className="trump-list" ref={provided.innerRef} {...provided.droppableProps}>
                                    {trumpOrder.map((trump, index) => {
                                        const enabled = trumps.includes(trump);
                                        const position = trumps.indexOf(trump) + 1;
                                        return (
                                            <Draggable key={trump} draggableId={trump} index={index}>
                                                {(provided, snapshot) => (
                                                    <Paper
                                                        withBorder
                                                        radius="md"
                                                        className={`trump-row ${enabled ? '' : 'is-off'} ${snapshot.isDragging ? 'is-dragging' : ''}`}
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                    >
                                                        <span className="trump-handle" aria-label={`Drag ${trump}`} {...provided.dragHandleProps}>
                                                            <UilDraggabledots size={20} />
                                                        </span>
                                                        <span className="trump-position">{enabled ? position : '–'}</span>
                                                        <span className="trump-icon">
                                                            <TrumpIcon trump={trump} size={26} />
                                                        </span>
                                                        <Text fw={600} className="trump-name">
                                                            {trump}
                                                        </Text>
                                                        <Group spacing={0} noWrap>
                                                            <ActionIcon aria-label={`Move ${trump} up`} disabled={index === 0} onClick={() => moveTrump(index, index - 1)}>
                                                                <UilAngleUp />
                                                            </ActionIcon>
                                                            <ActionIcon aria-label={`Move ${trump} down`} disabled={index === trumpOrder.length - 1} onClick={() => moveTrump(index, index + 1)}>
                                                                <UilAngleDown />
                                                            </ActionIcon>
                                                        </Group>
                                                        <Switch size="sm" aria-label={trump} checked={enabled} onChange={(e) => updateTrump(trump, e.currentTarget.checked)} />
                                                    </Paper>
                                                )}
                                            </Draggable>
                                        );
                                    })}
                                    {provided.placeholder}
                                </div>
                            )}
                        </StrictModeDroppable>
                    </DragDropContext>
                    {trumps.length === 0 && (
                        <Text color="dimmed" size="sm" mt="sm">
                            With no trumps enabled, all five default trumps are used.
                        </Text>
                    )}
                </SectionCard>
            </SimpleGrid>
        </div>
    );
};

export default Setup;
