import { useMantineTheme } from '@mantine/core';
import './index.css';
const Hands = ({ children, ...props }) => {
    const theme = useMantineTheme();
    return (
        <div className='gradient-box' {...props}>{children}</div>
    )
}

export default Hands;