import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { Button, Group, Modal, Text, useMantineTheme } from '@mantine/core';
import { useGameContent, isGameInProgress } from '../../contexts/GameContext';
import { getRandomColorBasedOnTheme } from "../../utils/colors";
import GradientText from "../../components/GradientText"

const Home = () => {
    const theme = useMantineTheme();
    const navigate = useNavigate();
    const { play, initiateGame } = useGameContent()
    const [confirmNewGame, setConfirmNewGame] = useState(false)
    const gameInProgress = isGameInProgress(play)

    const navigateToSetup = () => {
        navigate('/setup')
    }

    const startNewGame = () => {
        setConfirmNewGame(false)
        initiateGame()
        navigate('/setup-players')
    }

    const navigateToStart = () => {
        if (gameInProgress) {
            setConfirmNewGame(true)
        } else {
            startNewGame()
        }
    }

    const navigateToGame = () => {
        navigate('/game')
    }

    const btnBgClr = () => `linear-gradient(to left, ${getRandomColorBasedOnTheme(theme.colorScheme)}, ${getRandomColorBasedOnTheme(theme.colorScheme)})`

    return (
        <div className="home-page">
            <button className='button' style={{ border: '2px solid', borderImageSlice: '1', borderImageSource: btnBgClr() }} onClick={() => navigateToSetup()}><GradientText style={{ fontSize: '2rem' }}>Setup</GradientText></button>
            <button className='button' style={{ border: '2px solid', borderImageSlice: '1', borderImageSource: btnBgClr() }} onClick={() => navigateToStart()}><GradientText style={{ fontSize: '2rem' }}>Start</GradientText></button>
            {gameInProgress &&
                <button className='button' style={{ border: '2px solid', borderImageSlice: '1', borderImageSource: btnBgClr() }} onClick={() => navigateToGame()}><GradientText style={{ fontSize: '2rem' }}>Continue</GradientText></button>
            }
            <Modal overlayProps={{ opacity: 0.55, blur: 3 }} opened={confirmNewGame} onClose={() => setConfirmNewGame(false)} title={'Start a new game?'} centered>
                <Text>A game is in progress (Game# {play.currentGameNo}). Starting a new game will discard it.</Text>
                <Group mt="1rem" position="right">
                    <Button variant="outline" onClick={() => setConfirmNewGame(false)}>Cancel</Button>
                    <Button onClick={startNewGame}>Start new game</Button>
                </Group>
            </Modal>
        </div>
    )
}

export default Home;
