import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { Flex, Table, Title, Text, Group, Button, useMantineTheme } from '@mantine/core';
import { useGameContent } from "../../contexts/GameContext";
import { getRandomColorBasedOnTheme } from "../../utils/colors"
import GradientText from '../../components/GradientText';

const EndGame = () => {
    const navigate = useNavigate();
    const { setup, play } = useGameContent()
    const [consolidatedResult, setConsolidatedResult] = useState([])

    const navigateToHome = () => {
        setup.initiate();
        navigate('/')
    }

    const compareByScore = (plyrStat1, plyrStat2) => {
        if (plyrStat1.score < plyrStat2.score) {
            return 1;
        }
        if (plyrStat1.score > plyrStat2.score) {
            return -1;
        }
        return 0;
    }

    useEffect(() => {
        if (play.games) {
            const consolidatedRecord = {}
            const filterGames = play.games.filter(game => Object.keys(game).length > 0)
            filterGames.forEach(game => {
                Object.keys(game).forEach(plyr => {
                    if (consolidatedRecord[plyr]) {
                        consolidatedRecord[plyr] = {
                            player: plyr,
                            score: consolidatedRecord[plyr].score + game[plyr].score,
                            winScore: consolidatedRecord[plyr].winScore + (game[plyr].won ? game[plyr].score : 0),
                            loseScore: consolidatedRecord[plyr].loseScore + (!game[plyr].won ? game[plyr].score : 0),
                        }
                    } else {
                        consolidatedRecord[plyr] = {
                            player: plyr,
                            score: game[plyr].score,
                            winScore: game[plyr].won ? game[plyr].score : 0,
                            loseScore: !game[plyr].won ? game[plyr].score : 0,
                        }
                    }
                })
            });
            console.log('Consolidated', consolidatedRecord)
            // Sort based on score and set in setConsolidatedResult
            try {
                const sorted = Object.keys(consolidatedRecord).map(plyr => { return { ...consolidatedRecord[plyr] } }).sort(compareByScore);
                setConsolidatedResult(sorted.map((plyr, index) => { return { ...plyr, rank: (index + 1) } }))
            } catch (e) {
                alert('Score', JSON.stringify(consolidatedRecord));
            }
        }
    }, [play.games])

    return (
        <div className="end-page">
            <Flex align={'center'} justify={'space-between'}>
                <Title order={2}>Scores</Title>
                <h3>Games played: {play.games.filter(game => Object.keys(game).length > 0).length}</h3>
            </Flex>
            {consolidatedResult && consolidatedResult[0] && 
                <Flex>
                    <GradientText style={{fontSize: '1.4rem', fontWeight: 600}}>Winner: {consolidatedResult[0].player}</GradientText>
                </Flex>
            }
            <Table verticalSpacing="md">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Score</th>
                        <th>Rank</th>
                        <th>Win Score</th>
                        <th>Lost Score</th>
                    </tr>
                </thead>
                <tbody>
                    {consolidatedResult && consolidatedResult.map((player, index) => {
                        return (
                            <tr key={index}>
                                <td>{player.player}</td>
                                <td>{player.score}</td>
                                <td>{player.rank}</td>
                                <td>{player.winScore}</td>
                                <td>{player.loseScore}</td>
                            </tr>
                        )
                    })}

                </tbody>
            </Table>
            <Group mt='1.5rem' position="right">
                <Button onClick={() => navigate('/game')}>Back</Button>
                <Button onClick={() => navigate('/')}>Home</Button>
            </Group>
        </div>
    )
}

export default EndGame;