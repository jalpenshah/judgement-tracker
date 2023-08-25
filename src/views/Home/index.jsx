import React from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { useMantineTheme } from '@mantine/core';
import { useGameContent } from '../../contexts/GameContext';
import { getRandomColorBasedOnTheme } from "../../utils/colors";

const Home = () => {
    const theme = useMantineTheme();
    const navigate = useNavigate();
    const { initiateGame } = useGameContent()

    const navigateToSetup = () => {
        navigate('/setup')
    }

    const navigateToStart = () => {
        initiateGame()
        navigate('/setup-players')
    }

    const navigateToGame = () => {
        navigate('/game')
    }

    const btnBgClr = `linear-gradient(to left, ${getRandomColorBasedOnTheme(theme)}, ${getRandomColorBasedOnTheme(theme)})`

    return (
        <div className="home-page">
            <a className='button' style={{ border: '3px solid', borderImageSlice: '1', borderImageSource: btnBgClr }} onClick={() => navigateToStart()}><span>Start</span></a>
            <a className='button' style={{ border: '3px solid', borderImageSlice: '1', borderImageSource: btnBgClr }} onClick={() => navigateToSetup()}><span>Setup</span></a>
            <a className='button' style={{ border: '3px solid', borderImageSlice: '1', borderImageSource: btnBgClr }} onClick={() => navigateToGame()}><span>Continue</span></a>
        </div>
    )
}

export default Home;