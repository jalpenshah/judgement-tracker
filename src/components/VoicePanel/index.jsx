import React from 'react';
import { Alert, Button, Card, Group, Text, ThemeIcon } from '@mantine/core';
import { UilMicrophone, UilMicrophoneSlash } from '@iconscout/react-unicons';
import { FOLLOW_UP_MS } from '../../voice/useVoiceGame';
import './index.css';

const statusLabels = { listening: 'Listening', speaking: 'Speaking' };

const statusLabel = (voice) => {
    if (voice.awake) {
        return 'Go ahead, I’m listening';
    }
    if (voice.wakeWord && voice.status === 'listening') {
        return `Say “${voice.wakeWord}” to give a command`;
    }
    return statusLabels[voice.status] || 'Voice on';
};

const VoicePanel = ({ voice }) => {
    if (!voice.active) {
        return (
            <Card className="voice-panel" mb="md">
                <Group position="apart" noWrap spacing="md">
                    <Group noWrap spacing="sm">
                        <ThemeIcon size={40} radius="xl" variant="light" color="orange">
                            <UilMicrophone size={22} />
                        </ThemeIcon>
                        <div>
                            <Text fw={700}>Hands-free mode</Text>
                            <Text size="sm" color="dimmed">
                                {voice.message || (voice.wakeWord ? `Tap once, put the phone down and say “${voice.wakeWord}” before commands.` : 'Tap once, put the phone down and just talk.')}
                            </Text>
                        </div>
                    </Group>
                    <Button color="orange" leftIcon={<UilMicrophone size={18} />} onClick={voice.start}>
                        Start
                    </Button>
                </Group>
                {voice.error && (
                    <Alert color="red" variant="light" mt="sm">
                        {voice.error}
                    </Alert>
                )}
            </Card>
        );
    }

    return (
        <Card className={`voice-panel is-active ${voice.awake ? 'is-awake' : ''}`} mb="md" aria-live="polite">
            <Group position="apart" noWrap align="flex-start" spacing="md">
                <Group noWrap spacing="sm" align="flex-start" style={{ minWidth: 0 }}>
                    <span className={`voice-indicator is-${voice.awake ? 'awake' : voice.status}`} aria-hidden="true">
                        <UilMicrophone size={20} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                        <Text size="xs" tt="uppercase" fw={700} color="dimmed">
                            {statusLabel(voice)}
                        </Text>
                        <Text fw={700} fz="lg" lh={1.3}>
                            {voice.message}
                        </Text>
                        {voice.heard && (
                            <Text size="sm" color="dimmed" mt={4} truncate className={voice.ignored ? 'voice-ignored' : ''}>
                                {voice.ignored ? 'Ignored' : 'Heard'}: “{voice.heard}”
                            </Text>
                        )}
                    </div>
                </Group>
                <Button variant="default" size="xs" leftIcon={<UilMicrophoneSlash size={16} />} onClick={voice.stop}>
                    Stop
                </Button>
            </Group>
            {voice.awake && <div key={voice.awakeSince} className="voice-window" style={{ animationDuration: `${FOLLOW_UP_MS}ms` }} aria-hidden="true" />}
        </Card>
    );
};

export default VoicePanel;
