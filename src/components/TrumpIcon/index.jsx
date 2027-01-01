import React from 'react';
import { ThemeIcon } from '@mantine/core';
import { UilBan } from '@iconscout/react-unicons';
import Hearts from '../../assets/images/hearts.png';
import Spades from '../../assets/images/spades.png';
import Diamonds from '../../assets/images/diamonds.png';
import Clubs from '../../assets/images/clubs.png';
import CutTrump from '../../assets/images/cut.png';

const images = { Hearts, Spades, Diamonds, Clubs, Cut: CutTrump };

const TrumpIcon = ({ trump, size = 32 }) => {
    if (images[trump]) {
        return <img src={images[trump]} alt={trump} title={trump} width={size} height={size} style={{ objectFit: 'contain', flex: 'none' }} />;
    }
    if (trump === 'No Trump') {
        return (
            <ThemeIcon title={trump} aria-label={trump} role="img" size={size} radius="xl" variant="light" color="gray" style={{ flex: 'none' }}>
                <UilBan size={Math.round(size * 0.65)} />
            </ThemeIcon>
        );
    }
    return trump || null;
};

export default TrumpIcon;
