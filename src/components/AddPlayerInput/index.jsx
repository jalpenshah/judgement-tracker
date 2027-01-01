import React, { useState } from 'react';
import { ActionIcon, TextInput } from '@mantine/core';
import { UilPlus } from '@iconscout/react-unicons';

const namePattern = /^[a-zA-Z][a-zA-Z0-9]{2,15}$/;

const AddPlayerInput = ({ players, onAdd, placeholder = 'Player name' }) => {
    const [name, setName] = useState('');
    const [error, setError] = useState(null);

    const add = () => {
        const player = name.trim();
        if (!namePattern.test(player)) {
            setError('Use 3–16 letters or numbers, starting with a letter');
        } else if (players.includes(player)) {
            setError(`${player} is already added`);
        } else {
            onAdd(player);
            setName('');
            setError(null);
        }
    };

    return (
        <TextInput
            aria-label="Player name"
            placeholder={placeholder}
            value={name}
            error={error}
            size="md"
            onChange={(e) => {
                setName(e.target.value);
                setError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            rightSectionWidth={44}
            rightSection={
                <ActionIcon variant="filled" color="teal" size="lg" radius="md" aria-label="Add player" onClick={add}>
                    <UilPlus size={18} />
                </ActionIcon>
            }
        />
    );
};

export default AddPlayerInput;
