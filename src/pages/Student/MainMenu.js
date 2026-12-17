import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

const buttonContainerStyle = {
  display: 'flex',
  flexDirection: 'column', // Stack buttons vertically
  alignItems: 'flex-start', // Align buttons to the left
  width: '100%', // Ensure the container takes full width
  gap: '10px', // Optional: add space between buttons
  marginTop: '40px', // Add margin to the top to move the container lower
  marginLeft: '10px' // Add margin to the left
};

const buttonStyle = {
  backgroundColor: '#4CAF50', // Default green background
  border: 'none',
  color: 'white', // White text
  padding: '15px 32px',
  textAlign: 'left', // Align text to the left
  textDecoration: 'none',
  display: 'block', // Display as block to take full width of parent
  width: '15%', // Set width to 15% of parent container
  fontSize: '16px',
  margin: '4px 0', // Adjust margin top and bottom
  cursor: 'pointer',
  borderRadius: '10px',
  transition: 'background-color 0.3s ease, box-shadow 0.3s ease' // Add transition for background-color and box-shadow
};

const MainMenu = () => {
  const navigate = useNavigate();
  const [hoveredButton, setHoveredButton] = useState(null); // State to track hovered button

  const handleNavigation = (path) => {
    navigate(path);
  };

  const handleMouseEnter = (label) => {
    setHoveredButton(label); // Set the label of the hovered button
  };

  const handleMouseLeave = () => {
    setHoveredButton(null); // Reset hovered button state
  };

  const options = [
    { label: "Mark Registration", path: "/GunaNeendani" },
    { label: "Progress sheet", path: "/progresssheet" },
    { label: "Collect out", path: "/collectout" },	
    { label: "Subject wise results", path: "/subjectwise" },
    { label: "Category Wise Results", path: "/categorywise" },
    { label: "Daily register", path: "/dailyregister" },
    { label: "Result Entry", path: "/result-entry" } // Add the new option for Result Entry
  ];

  return (
    <div className="main-menu">
      <h1>Result Section</h1>
      <div style={buttonContainerStyle}>
        {options.map(option => {
          const buttonHoverStyle = {
            backgroundColor: hoveredButton === option.label ? '#1B5E20' : '#4CAF50', // Dark green background on hover
            boxShadow: hoveredButton === option.label ? '0 4px 8px rgba(0, 0, 0, 0.2)' : 'none' // Add box-shadow on hover
          };

          return (
            <button
              key={option.label}
              style={{ ...buttonStyle, ...buttonHoverStyle }}
              onMouseEnter={() => handleMouseEnter(option.label)}
              onMouseLeave={handleMouseLeave}
              onClick={() => handleNavigation(option.path)} // Navigation happens on button click
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MainMenu;
