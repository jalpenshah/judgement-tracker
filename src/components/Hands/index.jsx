import './index.css';
const Hands = ({ children, ...props }) => {
    return (
        <div className='gradient-box' {...props}>{children}</div>
    )
}

export default Hands;