import React from 'react';
import './index.css';

const MobileContainer = ({ children }) => {
    return (
        <div className="container">
        { children }
        </div>
    )
}

export default MobileContainer;