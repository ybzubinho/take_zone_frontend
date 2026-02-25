import React from 'react';
import './About.css';
import Header from '../../components/Header/Header';

const About = () => {
  return (
    <>
    <Header />
    
        <div className="about-container">
      <div className="about-content">
        <h1>About TakeZone</h1>
        <div className="about-section">
          <h2>Our Mission</h2>
          <p>
            TakeZone is dedicated to helping users make informed decisions by providing
            comprehensive comparison tools. We believe in simplifying the decision-making
            process through clear, visual comparisons.
          </p>
        </div>

        <div className="about-section">
          <h2>What We Do</h2>
          <p>
            We provide an intuitive platform for creating and sharing detailed comparisons
            across various categories. Our tools help you analyze features, prices, and
            specifications to make the best choice for your needs.
          </p>
        </div>

        <div className="about-features">
          <div className="feature-card">
            <h3>Easy Comparisons</h3>
            <p>Create side-by-side comparisons with just a few clicks</p>
          </div>
          <div className="feature-card">
            <h3>Share & Collaborate</h3>
            <p>Share your comparisons with others and get their input</p>
          </div>
          <div className="feature-card">
            <h3>Detailed Analysis</h3>
            <p>Deep dive into features and specifications</p>
          </div>
        </div>

        <div className="about-section">
          <h2>Contact Us</h2>
          <p>
            Have questions or suggestions? We'd love to hear from you!<br />
            Email: contact@takezone.com<br />
            Follow us on social media for updates and tips.
          </p>
        </div>
      </div>
    </div>
    </>

  );
};

export default About;