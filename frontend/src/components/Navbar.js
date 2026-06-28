import React from 'react';
import { FiCpu } from 'react-icons/fi';

function Navbar({ title }) {
  return (
    <nav className="navbar">
      <div className="navbar-center">
        <FiCpu size={20} className="navbar-logo" />
        <h2>{title || 'Fab Operations'}</h2>
      </div>
    </nav>
  );
}

export default Navbar;
