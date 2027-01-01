import React, { useState } from 'react';
import './index.css';
import { useDisclosure } from '@mantine/hooks';
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
import {
  Accordion,
  ActionIcon,
  Button,
  Input,
  Checkbox,
  Modal,
  Notification,
  Table,
} from '@mantine/core';
import {
  UilPlusCircle,
  UilHeartSign,
  UilSpade,
  UilClub,
  UilDiamond,
  UilCreativeCommonsPd,
  UilTrashAlt,
  UilPrevious,
  UilDraggabledots,
  UilAngleUp,
  UilAngleDown,
} from '@iconscout/react-unicons';
import { useGameContent } from '../../contexts/GameContext';
import { StrictModeDroppable } from '../../components/Droppable';
import { NavLink } from 'react-router-dom';

const trumpIcons = {
  Hearts: UilHeartSign,
  Spades: UilSpade,
  Diamonds: UilDiamond,
  Clubs: UilClub,
  Cut: UilCreativeCommonsPd,
};

const Setup = () => {
  const [opened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const { setup, setSetup } = useGameContent();

  const [player, setPlayer] = useState('');
  const { players, negativeMultiplier, positiveFormula, maxGamesSet, noOfPacks, trumps, trumpOrder } = setup;

  // Functional updates so several quick edits never overwrite each other with a stale setup
  const updateSetup = (changes) => setSetup((prev) => ({ ...prev, ...changes }));
  const setPlayers = (value) => updateSetup({ players: value });
  const setNegativeMultiplier = (value) => updateSetup({ negativeMultiplier: value });
  const setPositiveFormula = (value) => updateSetup({ positiveFormula: value });
  const setMaxGamesSet = (value) => updateSetup({ maxGamesSet: value });
  const setNoOfPacks = (value) => updateSetup({ noOfPacks: value });

  // Selected trumps are always kept in the user's chosen order
  const updateTrump = (selectedTrump, checked) => {
    setSetup((prev) => ({
      ...prev,
      trumps: prev.trumpOrder.filter((trump) =>
        trump === selectedTrump ? checked : prev.trumps.includes(trump)
      ),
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
  const addPlayer = () => {
    if (
      /^[a-zA-Z][a-zA-Z0-9]{2,15}$/.test(player) &&
      !setup.players.includes(player)
    ) {
      setPlayers([...players, player]);
      closeModal();
      setPlayer('');
    }
  };
  const removePlayer = (rplayer) => {
    setPlayers(players.filter((cplayer) => cplayer !== rplayer));
  };

  return (
    <div className="setup-page">
      <h1 className="content-header">Setup</h1>
      <NavLink to={'/'}>
        <Button
          variant="light"
          leftIcon={<UilPrevious />}
          className="margin-vertical-4 font-size-3"
        >
          Back
        </Button>
      </NavLink>
      <Accordion
        variant="separated"
        transitionDuration={400}
        defaultValue="players"
      >
        <Accordion.Item value="players">
          <Accordion.Control>Players</Accordion.Control>
          <Accordion.Panel>
            <Button
              variant="light"
              leftIcon={<UilPlusCircle />}
              onClick={() => {
                openModal();
              }}
            >
              Player
            </Button>
            {players?.length > 0 && (
              <Table withBorder className="margin-vertical">
                <thead>
                  <tr>
                    <th style={{ width: '70%' }}>Name</th>
                    <th>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((player, index) => (
                    <React.Fragment key={index}>
                      <tr key={player}>
                        <td>{player}</td>
                        <td>
                          <UilTrashAlt
                            style={{ cursor: 'pointer' }}
                            onClick={() => removePlayer(player)}
                          />
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </Table>
            )}
            <Modal
              opened={opened}
              onClose={closeModal}
              title="Add Player"
              centered
            >
              <Notification title="Info">
                Add players you play with frequently. You can also add players
                while starting game.
              </Notification>
              <Input
                data-autofocus
                className="margin-vertical"
                value={player}
                onChange={(e) => setPlayer(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
              />
              <Button
                variant="light"
                leftIcon={<UilPlusCircle />}
                onClick={() => addPlayer()}
              >
                Add
              </Button>
            </Modal>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="no-of-packs">
          <Accordion.Control>No of Packs</Accordion.Control>
          <Accordion.Panel>
            <Notification title="Info">
              Total number of pack of cards used to play the game
            </Notification>
            <Input
              className="margin-vertical"
              value={noOfPacks}
              onChange={(e) =>
                /^[0-9]{0,2}$/.test(e.target.value) &&
                setNoOfPacks(e.target.value)
              }
            />
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="trumps">
          <Accordion.Control>Trumps</Accordion.Control>
          <Accordion.Panel>
            <Notification title="Info">
              Rounds will be generated for the selected trumps, in the order
              shown. Drag a trump or use the arrows to change the order.
            </Notification>
            <DragDropContext onDragEnd={onTrumpDragEnd}>
              <StrictModeDroppable droppableId="trumps">
                {(provided) => (
                  <div
                    className="margin-vertical"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    {trumpOrder.map((trump, index) => {
                      return (
                        <Draggable key={trump} draggableId={trump} index={index}>
                          {(provided) => (
                            <div
                              className="trump-row"
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                            >
                              <span
                                className="trump-handle"
                                aria-label={`Drag ${trump}`}
                                {...provided.dragHandleProps}
                              >
                                <UilDraggabledots />
                              </span>
                              <Checkbox
                                icon={trumpIcons[trump]}
                                label={trump}
                                checked={trumps.includes(trump)}
                                onChange={(e) =>
                                  updateTrump(trump, e.currentTarget.checked)
                                }
                              />
                              <ActionIcon
                                aria-label={`Move ${trump} up`}
                                disabled={index === 0}
                                onClick={() => moveTrump(index, index - 1)}
                              >
                                <UilAngleUp />
                              </ActionIcon>
                              <ActionIcon
                                aria-label={`Move ${trump} down`}
                                disabled={index === trumpOrder.length - 1}
                                onClick={() => moveTrump(index, index + 1)}
                              >
                                <UilAngleDown />
                              </ActionIcon>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </div>
                )}
              </StrictModeDroppable>
            </DragDropContext>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="negative-score">
          <Accordion.Control>Negative Score Multiplier</Accordion.Control>
          <Accordion.Panel>
            <Notification title="Info">
              This value will be used to as multiplier for lost games
            </Notification>
            <Input
              className="margin-vertical"
              value={negativeMultiplier}
              onChange={(e) =>
                /^-?[0-9]*$/.test(e.target.value) &&
                setNegativeMultiplier(e.target.value)
              }
            />
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="positive-score">
          <Accordion.Control>Positive Score Formula</Accordion.Control>
          <Accordion.Panel>
            <Notification title="Info">
              This value will be used to calculate the winning score. 'x' should be the value of the hands won in the game.
              For eg. 10*x will result in 20, if the player said 2 hands and won. Similarly, 10+x will result in 13, if the player said 3 hands and won.
            </Notification>
            <Input
              className="margin-vertical"
              value={positiveFormula}
              onChange={(e) =>
                e.target.value.includes('x') &&
                /^[x0-9+\-*/]+$/.test(e.target.value) &&
                setPositiveFormula(e.target.value)
              }
            />
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="max-game-set">
          <Accordion.Control>Maximum Game Set to Play</Accordion.Control>
          <Accordion.Panel>
            <Notification title="Info">
              This value will be used to compute max number of games to be
              played
            </Notification>
            <Input
              className="margin-vertical"
              value={maxGamesSet}
              onChange={(e) =>
                /^[1-9]{0,1}$/.test(e.target.value) &&
                setMaxGamesSet(e.target.value)
              }
            />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
};

export default Setup;
