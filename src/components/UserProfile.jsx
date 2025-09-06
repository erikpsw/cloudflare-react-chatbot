import { useAuth0 } from '@auth0/auth0-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const UserProfile = ({ credits: tokens }) => {
  const { user, logout } = useAuth0();
  const [showDropdown, setShowDropdown] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoading, setImgLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.picture && !imgError) {
      const timeoutId = setTimeout(() => {
        if (imgLoading) {
          setImgError(true);
        }
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [user?.picture, imgError, imgLoading]);

  const DefaultAvatar = () => (
    <div className="profile-image default-avatar">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2"/>
        <path d="M4 20C4 17.2386 6.23858 15 9 15H15C17.7614 15 20 17.2386 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </div>
  );

  return (
    <div className="user-profile">
      <div style={{ position: 'relative' }}>
        <button 
          onClick={() => setShowDropdown(!showDropdown)}
          className="profile-button"
        >
          {(!user?.picture || imgError) ? (
            <DefaultAvatar />
          ) : (
            <img 
              src={user.picture} 
              alt={user?.name || 'User'} 
              className="profile-image"
              onError={() => setImgError(true)}
              onLoad={() => setImgLoading(false)}
            />
          )}
          <span className="usage-count">Tokens: {(tokens / 1000).toFixed(1)}k</span>
        </button>
        
        {showDropdown && (
          <div className="dropdown-menu">
            <button
              onClick={() => navigate('/settings')}
              className="dropdown-item"
            >
              Settings
            </button>
            <button
              onClick={() => navigate('/usage')}
              className="dropdown-item"
            >
              Usages
            </button>
            <button
              onClick={() => logout({ 
                logoutParams: {
                  returnTo: window.location.origin
                }
              })}
              className="dropdown-item"
            >
              Log Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
