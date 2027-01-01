import React from 'react';
import './index.css';
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
import { ActionIcon, Alert, Autocomplete, Badge, Card, CloseButton, Group, List, Paper, Select, SimpleGrid, Stack, Switch, Text, TextInput, ThemeIcon, Title } from '@mantine/core';
import { UilUsersAlt, UilSlidersV, UilLayerGroup, UilDraggabledots, UilAngleUp, UilAngleDown, UilMicrophone } from '@iconscout/react-unicons';
import { useGameContent } from '../../contexts/GameContext';
import { StrictModeDroppable } from '../../components/Droppable';
import PageHeader from '../../components/PageHeader';
import AddPlayerInput from '../../components/AddPlayerInput';
import TrumpIcon from '../../components/TrumpIcon';
import { isVoiceSupported } from '../../voice/useSpeech';
import { voiceLanguages, wakeWordSuggestions, defaultWakeWord } from '../../utils/constants';
import { wakeWordTokens } from '../../voice/interpret';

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
    const { players, negativeMultiplier, positiveFormula, maxGamesSet, noOfPacks, trumps, trumpOrder, voiceEnabled, voiceSpeak, voiceLang, voiceWakeWordEnabled, voiceWakeWord } = setup;
    const voiceSupported = isVoiceSupported();
    const wakeWord = voiceWakeWord.trim() || defaultWakeWord;
    // Very short wake words get triggered by ordinary conversation
    const wakeWordTooShort = voiceWakeWord.trim() !== '' && wakeWordTokens(voiceWakeWord).join('').length < 4;
    const sayCommand = (command) => (voiceWakeWordEnabled ? `“${wakeWord}, ${command}”` : `“${command}”`);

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
                    <SectionCard
                        icon={UilMicrophone}
                        color="orange"
                        title="Voice control"
                        description="Call out bids and results hands-free instead of tapping."
                        aside={<Switch aria-label="Enable voice control" checked={voiceEnabled && voiceSupported} disabled={!voiceSupported} onChange={(e) => updateSetup({ voiceEnabled: e.currentTarget.checked })} />}
                    >
                        {!voiceSupported ? (
                            <Alert color="orange" variant="light">
                                This browser doesn’t support speech recognition. Use Chrome, Edge or Safari to enable voice control.
                            </Alert>
                        ) : voiceEnabled ? (
                            <Stack spacing="md">
                                <Switch
                                    label="Read prompts aloud"
                                    description="The phone says whose turn it is and repeats what it heard"
                                    checked={voiceSpeak}
                                    onChange={(e) => updateSetup({ voiceSpeak: e.currentTarget.checked })}
                                />
                                <Select label="Recognition language" data={voiceLanguages} value={voiceLang} onChange={(value) => value && updateSetup({ voiceLang: value })} withinPortal />
                                <Switch
                                    label="Only respond to a wake word"
                                    description="Ignores table talk. Start commands with the wake word, like you would with Alexa."
                                    checked={voiceWakeWordEnabled}
                                    onChange={(e) => updateSetup({ voiceWakeWordEnabled: e.currentTarget.checked })}
                                />
                                {voiceWakeWordEnabled && (
                                    <Autocomplete
                                        label="Wake word"
                                        description="Pick a word people don’t say while playing. Tap to see suggestions."
                                        placeholder={defaultWakeWord}
                                        data={wakeWordSuggestions}
                                        value={voiceWakeWord}
                                        onChange={(value) => updateSetup({ voiceWakeWord: value })}
                                        error={wakeWordTooShort ? 'Too short. It could be triggered by accident, so try a longer word.' : null}
                                        withinPortal
                                    />
                                )}
                                <div>
                                    <Text size="sm" fw={600} mb={4}>
                                        During a game, tap <b>Start</b> once, put the phone down, and say:
                                    </Text>
                                    <List size="sm" spacing={2} c="dimmed">
                                        {voiceWakeWordEnabled && (
                                            <List.Item>
                                                “{wakeWord}” — wait for the chime, then say the command (or say both together)
                                            </List.Item>
                                        )}
                                        <List.Item>“two” — when asked for a player’s bid (or {sayCommand('Carol one')} anytime)</List.Item>
                                        <List.Item>{sayCommand('undo')}, {sayCommand('repeat')}, {sayCommand('status')} — fix a bid, hear the prompt or totals again</List.Item>
                                        <List.Item>{sayCommand('results')} — when the round is over</List.Item>
                                        <List.Item>“Bob and Carol”, “everyone made it”, “all except Alice” — who missed</List.Item>
                                        <List.Item>“yes” — confirm and start the next round</List.Item>
                                    </List>
                                    {voiceWakeWordEnabled && (
                                        <Text size="xs" color="dimmed" mt={6}>
                                            Right after the phone asks a question (“Bob?”, “Who missed?”, “Is that right?”), just answer. You won’t need the wake word for a few seconds.
                                        </Text>
                                    )}
                                </div>
                            </Stack>
                        ) : (
                            <Text color="dimmed" size="sm">
                                Off. Turn it on to control rounds with your voice.
                            </Text>
                        )}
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
