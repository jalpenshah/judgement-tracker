import React from 'react';
import { NavLink } from 'react-router-dom';
import './index.css';
import logo from '../../assets/images/logo.svg';
import { themes } from '../../utils/constants';
import { UilSunset } from '@iconscout/react-unicons';
import { UilMoonset } from '@iconscout/react-unicons';


const Header = ({ theme, setTheme }) => {
    return (
        <div className="header">
            <NavLink to="/"><div className="brand">
                <img className="logo" src={logo} />
                <h1>Kachuful Tracker</h1>
            </div>
            </NavLink>
            <div>
                {theme === themes.dark && <UilSunset className="theme-icon" size="32" onClick={() => setTheme(themes.light)} />}
                {theme === themes.light && <UilMoonset className="theme-icon" size="32" onClick={() => setTheme(themes.dark)} />}
            </div>
        </div>
    )
}

export default Header;