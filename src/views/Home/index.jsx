import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { Badge, Button, Card, Group, Modal, SimpleGrid, Text, ThemeIcon, Title, UnstyledButton } from '@mantine/core';
import { UilAngleRight, UilPlayCircle, UilSetting, UilHistory } from '@iconscout/react-unicons';
import { useGameContent, isGameInProgress } from '../../contexts/GameContext';
import GradientText from '../../components/GradientText';
import TrumpIcon from '../../components/TrumpIcon';

const ActionCard = ({ icon: Icon, title, description, color, onClick }) => (
    <Card component={UnstyledButton} className="action-card" onClick={onClick}>
        <Group noWrap>
            <ThemeIcon size={48} radius="md" variant="light" color={color}>
                <Icon size={26} />
            </ThemeIcon>
            <div style={{ flex: 1, minWidth: 0 }}>
                <Text fw={700} fz="lg">
                    {title}
                </Text>
                <Text color="dimmed" size="sm">
                    {description}
                </Text>
            </div>
            <UilAngleRight className="action-card-arrow" />
        </Group>
    </Card>
);

const Home = () => {
    const navigate = useNavigate();
    const { play, initiateGame } = useGameContent();
    const [confirmNewGame, setConfirmNewGame] = useState(false);
    const gameInProgress = isGameInProgress(play);

    const startNewGame = () => {
        setConfirmNewGame(false);
        initiateGame();
        navigate('/setup-players');
    };

    const navigateToStart = () => {
        if (gameInProgress) {
            setConfirmNewGame(true);
        } else {
            startNewGame();
        }
    };

    return (
        <div className="home-page">
            <div className="home-hero">
                <Title order={1} className="home-title">
                    Keep score, <GradientText component="span" inherit>not notes.</GradientText>
                </Title>
                <Text color="dimmed" size="lg" mt="xs">
                    Track bids, trumps and scores for every round of Judgement.
                </Text>
            </div>

            {gameInProgress && (
                <Card className="resume-card" mb="md">
                    <Group position="apart" spacing="md">
                        <Group noWrap spacing="md">
                            <TrumpIcon trump={play.currentTrump} size={44} />
                            <div>
                                <Badge color="teal" variant="dot" mb={4}>
                                    Game in progress
                                </Badge>
                                <Text fw={700} fz="lg">
                                    Round {play.currentGameNo} · {play.currentNoOfCards} {play.currentNoOfCards === 1 ? 'card' : 'cards'}
                                </Text>
                                <Text color="dimmed" size="sm">
                                    {play.players.length} players · {play.currentTrump}
                                </Text>
                            </div>
                        </Group>
                        <Button size="md" leftIcon={<UilHistory size={18} />} onClick={() => navigate('/game')} className="resume-button">
                            Continue
                        </Button>
                    </Group>
                </Card>
            )}

            <SimpleGrid cols={2} spacing="md" breakpoints={[{ maxWidth: 'xs', cols: 1 }]}>
                <ActionCard icon={UilPlayCircle} color="teal" title="New game" description="Pick players and start dealing" onClick={navigateToStart} />
                <ActionCard icon={UilSetting} color="indigo" title="Setup" description="Players, trumps and scoring rules" onClick={() => navigate('/setup')} />
            </SimpleGrid>

            <Modal opened={confirmNewGame} onClose={() => setConfirmNewGame(false)} title={<Text fw={700}>Start a new game?</Text>}>
                <Text>A game is in progress (Round {play.currentGameNo}). Starting a new game will discard it.</Text>
                <Group mt="lg" position="right">
                    <Button variant="default" onClick={() => setConfirmNewGame(false)}>
                        Cancel
                    </Button>
                    <Button color="red" onClick={startNewGame}>
                        Discard &amp; start new
                    </Button>
                </Group>
            </Modal>
        </div>
    );
};

export default Home;
