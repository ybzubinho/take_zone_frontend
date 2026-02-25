import React, { useState } from 'react';
import './Profile.css';
import Header from '../../components/Header/Header';

const Profile = () => {
  const [userData, setUserData] = useState({
    username: 'John Doe',
    email: 'john.doe@example.com',
    bio: 'Basketball enthusiast and stats analyst. Love making player comparisons and discussing the game.',
    comparisons: 24,
    votes: 156,
    comments: 48,
    likes: 92
  });

  const [userComparisons] = useState([
    {
      id: 1,
      title: 'Leandro Barbosa vs Eric Gordon',
      format: 'NBA',
      date: '2 days ago',
      votes: 156,
      comments: 48,
      likes: 92
    },
    {
      id: 2,
      title: 'Stephen Curry vs Damian Lillard',
      format: 'NBA',
      date: '1 week ago',
      votes: 324,
      comments: 89,
      likes: 245
    }
  ]);

  const handleEditProfile = () => {
  };

  const handleDeleteComparison = (id) => {
  };

  const handleEditComparison = (id) => {
  };

  return (
    <>
      <Header />
      <div className="profile-page">
        <div className="profile-container">
          <div className="profile-card">
            {/* User Info Section */}
            <section className="profile-section">
              <div className="profile-main">
                <div className="profile-avatar-section">
                  <div className="profile-avatar">
                    {userData.username.split(' ').map(n => n[0]).join('')}
                  </div>
                </div>
                <div className="profile-info">
                  <div className="user-info-section">
                    <h2 className="user-name">
                      {userData.username}
                      <button className="edit-profile-btn" onClick={handleEditProfile}>
                        ✏️
                      </button>
                    </h2>
                    <p className="user-email">{userData.email}</p>
                    <p className="user-bio">{userData.bio}</p>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="profile-stats">
                <div className="stat-item">
                  <span className="stat-value">{userData.comparisons}</span>
                  <span className="stat-label">Comparisons</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{userData.votes}</span>
                  <span className="stat-label">Votes</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{userData.comments}</span>
                  <span className="stat-label">Comments</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{userData.likes}</span>
                  <span className="stat-label">Likes</span>
                </div>
              </div>
            </section>

            {/* User's Comparisons Section */}
            {/* <section className="profile-section">
              <h3 className="section-title">🏆 My Comparisons</h3>
              <div className="comparisons-grid">
                {userComparisons.map(comparison => (
                  <div key={comparison.id} className="comparison-card">
                    <div className="comparison-header">
                      <h4 className="comparison-title">{comparison.title}</h4>
                      <div className="comparison-actions">
                        <button 
                          className="action-btn" 
                          onClick={() => handleEditComparison(comparison.id)}
                        >
                          ✏️
                        </button>
                        <button 
                          className="action-btn" 
                          onClick={() => handleDeleteComparison(comparison.id)}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                    <div className="comparison-stats">
                      <span className="comparison-stat">
                        👍 {comparison.likes}
                      </span>
                      <span className="comparison-stat">
                        🗳️ {comparison.votes}
                      </span>
                      <span className="comparison-stat">
                        💬 {comparison.comments}
                      </span>
                    </div>
                    <div className="comparison-date">{comparison.date}</div>
                  </div>
                ))}
              </div>
            </section> */}
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;
