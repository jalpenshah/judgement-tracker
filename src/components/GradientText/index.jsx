import { Text } from '@mantine/core';

const GradientText = ({ children, ...props }) => (
    <Text variant="gradient" gradient={{ from: 'teal.4', to: 'cyan.5', deg: 45 }} {...props}>
        {children}
    </Text>
);

export default GradientText;
