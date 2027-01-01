import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Group, Text, Title } from '@mantine/core';
import { UilArrowLeft } from '@iconscout/react-unicons';

const PageHeader = ({ title, description, backTo, backLabel = 'Back', actions }) => (
    <Group position="apart" align="flex-end" spacing="sm" mb="lg">
        <div style={{ minWidth: 0 }}>
            {backTo && (
                <Button component={Link} to={backTo} variant="subtle" color="gray" size="xs" compact leftIcon={<UilArrowLeft size={16} />} mb={6} ml={-6}>
                    {backLabel}
                </Button>
            )}
            <Title order={2}>{title}</Title>
            {description && (
                <Text color="dimmed" size="sm" mt={2}>
                    {description}
                </Text>
            )}
        </div>
        {actions && <Group spacing="xs">{actions}</Group>}
    </Group>
);

export default PageHeader;
