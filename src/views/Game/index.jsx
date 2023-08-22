import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { Carousel } from '@mantine/carousel';
import { Group, Affix, Switch, Table, Badge, Text, useMantineTheme, Button, Modal, Flex, Card, Transition, rem } from '@mantine/core';
import { UilAnnoyedAlt, UilCheckCircle, UilTimesCircle, UilHeartSign, UilSpade, UilClub, UilDiamond, UilCreativeCommonsPd } from '@iconscout/react-unicons';
import GradientText from '../../components/GradientText';
import { useGameContent } from "../../contexts/GameContext";
import { UilInfoCircle } from '@iconscout/react-unicons';
import { getRandomColorBasedOnTheme } from "../../utils/colors"

const Game = () => {
    const navigate = useNavigate();
    const theme = useMantineTheme();
    const { play, setPlay, newGame } = useGameContent()
    const [lastPlayerCompulsory, setLastPlayerCompulsory] = useState()
    const [gameInfoModal, setGameInfoModal] = useState(false)
    const [openEnterScoreModal, setOpenEnterScoreModal] = useState(false)
    const [endGameModal, setEndGameModal] = useState(false)
    const [currentSum, setCurrentSum] = useState()

    useEffect(() => {
        const currentSum = Object.values(play.currentGame).reduce((sum, playerStats) => sum + playerStats.hands, 0)
        if (typeof (currentSum) === 'number') {
            setCurrentSum(currentSum)
            setLastPlayerCompulsory(play.currentNoOfCards - currentSum)
        }
    }, [play.currentNoOfCards, play.currentGame]);

    const initiateNextGame = () => {
        setOpenEnterScoreModal(false)
        setGameInfoModal(false)
        newGame()
    }

    const selectHandForPlayer = (hands, player) => {
        if (document) {
            // Auto moving to next slide when answer is selected
            const ctrl = document.getElementsByClassName('mantine-Carousel-controls');
            const nextCrslBtn = (ctrl && ctrl.length !== 0 && ctrl[0]?.childNodes && ctrl[0]?.childNodes.length === 2) ? ctrl[0]?.childNodes[1] : null;
            if (nextCrslBtn) {
                nextCrslBtn.click()
            }
        }
        setPlay({
            ...play,
            currentGame: {
                ...play.currentGame,
                [player]: {
                    ...play.currentGame[player],
                    hands: hands,
                    judged: true,
                }
            }
        })
    }

    const updateWinStat = (player, won) => {
        setPlay({
            ...play,
            currentGame: {
                ...play.currentGame,
                [player]: {
                    ...play.currentGame[player],
                    won: won,
                }
            }
        })
    }

    const showCardFromName = (trump, size) => {
        const cards = {
            Hearts: <UilHeartSign size={size ? size : 24} />,
            Spades: <UilSpade size={size ? size : 24} />,
            Diamonds: <UilDiamond size={size ? size : 24} />,
            Clubs: <UilClub size={size ? size : 24} />,
            Cut: <UilCreativeCommonsPd size={size ? size : 24} />,
        }
        return (cards.hasOwnProperty(trump)) ? cards[trump] : trump
    }

    const bgClr = `linear-gradient(to left, ${getRandomColorBasedOnTheme(theme.colorScheme, 0.4)}, ${getRandomColorBasedOnTheme(theme.colorScheme, 0.4)})`;
    return (
        <div className="setup-page">
            <Flex align={'center'} justify={'space-between'} my={'10px'}>
                <div>
                    <Flex align={'center'}>
                        <h2 style={{ margin: '0' }}>{play.currentNoOfCards} Cards</h2>
                        <h2 style={{ margin: '0 1rem', display: 'flex', alignItems: 'center' }}>{showCardFromName(play.currentTrump, '30px')}</h2>
                    </Flex>
                </div>
                <Flex direction={'column'} align={'end'}>
                    <UilInfoCircle size="30px" onClick={() => setGameInfoModal(!gameInfoModal)} />
                </Flex>
            </Flex>
            <Flex align={'center'} justify={'space-between'} my={'10px'}>
                <Flex className="game-info">
                    <h6>First: {play.currentFirstPlayer}</h6>
                    <h6>Current Count: {Object.values(play.currentGame).reduce((sum, playerStats) => sum + playerStats.hands, 0)}</h6>
                </Flex>
                <Flex className="game-info" direction={'column'} align={'end'}>
                    <h6>Game#: {play.currentGameNo}</h6>
                </Flex>
            </Flex>
            <div>
                {play && play.players.length > 0 &&
                    <Carousel slideSize="70%" slideGap="md"
                        controlsOffset="md" loop={true} withControls={true} withIndicators
                    >
                        {Object.keys(play.currentGame).map((player, index) => {
                            const playerStats = play.currentGame[player];
                            const firstPlayer = play.currentFirstPlayer
                            const lastPlayer = play.currentLastPlayer
                            return (
                                <Carousel.Slide key={index} style={{ cursor: 'grab' }}>
                                    <Card shadow="sm" padding="lg" radius="md" withBorder>
                                        <Card.Section withBorder inheritPadding py="xs">
                                            <GradientText align='center' fw={600} style={{ fontSize: '1.5rem' }}>{player}</GradientText>
                                        </Card.Section>
                                        <Card.Section mt="sm">
                                            <div className="hands-header">Select Hands</div>
                                            <Flex mt={'10px'} mb={'40px'} maw={'90%'} m={'auto'} gap="md" direction="row" wrap="wrap" justify={'space-evenly'}>
                                                {[...Array(play.currentNoOfCards + 1)].map((e, i) =>
                                                    <div onClick={() => !(player === lastPlayer && lastPlayerCompulsory === (play.currentNoOfCards - i)) && selectHandForPlayer((play.currentNoOfCards - i), player)}
                                                        style={{ border: '3px solid', borderImageSlice: '1', borderImageSource: bgClr }}
                                                        className={`calls ${playerStats.hands === (play.currentNoOfCards - i) ? 'selected' : ''} ${(player === lastPlayer && lastPlayerCompulsory === (play.currentNoOfCards - i)) ? 'disabled' : ''}`} key={i} >
                                                        <Text fw={600}>{play.currentNoOfCards - i}</Text>
                                                    </div>
                                                )}
                                            </Flex>
                                        </Card.Section>
                                    </Card>

                                </Carousel.Slide>
                            )
                        }
                        )}
                    </Carousel>
                }
            </div>
            <Modal opened={gameInfoModal} onClose={() => setGameInfoModal(false)} title={`Game Info (${play.currentGameNo})`} centered>
                <Flex align={'center'}>
                    <UilInfoCircle style={{ margin: '0 10px' }} /> <h3>{play.currentNoOfCards} Cards, Trump: {showCardFromName(play.currentTrump)}</h3>
                </Flex>
                <Badge style={{ height: '2.5rem', margin: '5px 15px', fontSize: '0.8rem' }}>First: {play.currentFirstPlayer}</Badge>
                <Badge style={{ height: '2.5rem', margin: '5px 15px', fontSize: '0.8rem' }}>Last: {play.currentLastPlayer}</Badge>
                <Badge style={{ height: '2.5rem', margin: '5px 15px', fontSize: '0.8rem' }}>Current Count: {Object.values(play.currentGame).reduce((sum, playerStats) => sum + playerStats.hands, 0)}</Badge>

                <Table m={'1rem'}>
                    <thead>
                        <tr>
                            <th style={{ textAlign: 'left', padding: '10px' }}>Name</th>
                            <th style={{ textAlign: 'left', padding: '10px' }}>Hands</th>
                            <th style={{ textAlign: 'left', padding: '10px' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>{
                        Object.keys(play.currentGame).map((player, index) => {
                            return (
                                <tr key={index}>
                                    <td style={{ margin: '10px 0' }}>{player}</td>
                                    <td >{play.currentGame[player].hands}</td>
                                    <td >{play.currentGame[player].judged ? 'Judged' : 'Pending'}</td>
                                </tr>
                            )
                        })
                    }</tbody>
                </Table>
            </Modal>
            <Modal style={{ fontSize: '1.4rem' }} opened={openEnterScoreModal} onClose={() => setOpenEnterScoreModal(false)} title={'Game Statistics'} centered>
                {
                    Object.keys(play.currentGame).map((player, index) => {
                        return (
                            <Flex m={'0.6rem 0.4rem'} align={'center'} key={index}>
                                <Text style={{ width: '70%' }} mr={'1rem'}>{player} - {play.currentGame[player].hands}</Text>
                                <Switch style={{ width: '30%' }} size="lg" checked={play.currentGame[player].won}
                                    onLabel={<UilCheckCircle color={theme.colors.teal[theme.fn.primaryShade()]} />}
                                    offLabel={<UilTimesCircle color={theme.colors.red[theme.fn.primaryShade()]} />}
                                    onChange={(event) => updateWinStat(player, event.currentTarget.checked)} />
                            </Flex>
                        )
                    })
                }
                <Button w={'80%'} style={{ display: 'flex', justifyContent: 'center', margin: '1rem auto' }} onClick={initiateNextGame}>Next Game</Button>
            </Modal>
            <Modal style={{ fontSize: '1.4rem' }} opened={endGameModal} onClose={() => setEndGameModal(false)} title={'Confirm End?'} centered>
                <Text>Do you want to stop the game?</Text>
                <Group>
                    <Button w={'80%'} style={{ display: 'flex', justifyContent: 'center', margin: '10px auto 0 auto' }} onClick={() => setEndGameModal(false)}>Continue Game</Button>
                    <Button variant="outline" w={'80%'} style={{ display: 'flex', justifyContent: 'center', margin: '0 auto' }} onClick={() => navigate('/end-game')}>Yes, Exit</Button>
                </Group>
            </Modal>
            <Button w={'80%'} disabled={(currentSum === play.currentNoOfCards)}
                style={{ display: 'flex', justifyContent: 'center', margin: '1rem auto', cursor: (currentSum !== play.currentNoOfCards) ? 'pointer' : 'not-allowed' }}
                onClick={() => currentSum !== play.currentNoOfCards && setOpenEnterScoreModal(true)}>Lock For All</Button>

            <Affix position={{ bottom: rem(20), right: rem(20) }}>
                <Transition transition="slide-up" mounted={true}>
                    {(transitionStyles) => (
                        <Button
                            leftIcon={<UilAnnoyedAlt size="1rem" />}
                            style={transitionStyles}
                            onClick={() => setEndGameModal(true)}
                        >
                            End Game
                        </Button>
                    )}
                </Transition>
            </Affix>
        </div >
    )
}

export default Game;