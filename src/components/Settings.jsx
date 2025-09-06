import { useAuth0 } from '@auth0/auth0-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import "../styles/Settings.css";
// import StripePayment from './StripePayment'; // Removed in open-source version

const Settings = () => {
  const { user, getAccessTokenSilently } = useAuth0();
  const navigate = useNavigate();
  const [metadata, setMetadata] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newApiKey, setNewApiKey] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [modelApiKey, setModelApiKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [alert, setAlert] = useState(null);

  const plans = [
    { name: 'Basic', tokens: 2000, price: 2.99 },
    { name: 'Pro', tokens: 5000, price: 4.99 },
  ];

  useEffect(() => {
    const fetchMetadata = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch tokens from database
        const response = await fetch(`/api/tokens?userId=${encodeURIComponent(user.sub)}`);
        const tokenData = await response.json();
        
        // Fetch API key
        const domain = import.meta.env.VITE_AUTH0_DOMAIN;
        const token = await getAccessTokenSilently({
          audience: `https://${domain}/api/v2/`,
          scope: "read:current_user"
        });

        const userId = encodeURIComponent(user.sub);
        const userResponse = await fetch(
          `https://${domain}/api/v2/users/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            }
          }
        );

        if (!userResponse.ok) {
          throw new Error(`HTTP error! status: ${userResponse.status}`);
        }

        const userData = await userResponse.json();
        
        // Force refresh metadata when returning from payment
        const query = new URLSearchParams(window.location.search);
        if (query.get("success")) {
          window.history.replaceState({}, '', window.location.pathname);
        }

        if (!userData) {
          throw new Error('User not found');
        }

        setMetadata({
          tokens: tokenData.tokens || 30000,
          apiKey: userData.user_metadata?.api_key || 'Not set',
          plan: userData.app_metadata?.plan || 'Free'
        });
      } catch (error) {
        console.error('Error fetching user metadata:', error);
        setError('Failed to load user data. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    if (user?.sub) {
      fetchMetadata();
      const modelKey = user.sub;
      setModelApiKey(modelKey);
    }
  }, [getAccessTokenSilently, user?.sub, window.location.search]);

  useEffect(() => {
    // Check URL parameters for payment status
    const query = new URLSearchParams(window.location.search);
    if (query.get("success")) {
      setAlert({
        title: "Payment Successful",
        message: "Your payment has been processed and credits have been added to your account.",
        type: "success"
      });
      // Clear URL parameters
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (query.get("canceled")) {
      setAlert({
        title: "Payment Canceled",
        message: "The payment process was canceled. Please try again when you're ready.",
        type: "error"
      });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Add new useEffect for auto-dismiss
  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => {
        setAlert(null);
      }, 10000); // 10 seconds

      return () => clearTimeout(timer);
    }
  }, [alert]);

  const updateApiKey = async () => {
    setIsUpdating(true);
    try {
      const domain = import.meta.env.VITE_AUTH0_DOMAIN;
      const token = await getAccessTokenSilently({
        audience: `https://${domain}/api/v2/`,
        scope: "read:current_user update:current_user"
      });

      const userId = encodeURIComponent(user.sub);
      const response = await fetch(
        `https://${domain}/api/v2/users/${userId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_metadata: {
              api_key: newApiKey
            }
          })
        }
      );

      if (response.ok) {
        setMetadata(prev => ({
          ...prev,
          apiKey: newApiKey
        }));
        setNewApiKey('');
      }
    } catch (error) {
      console.error('Error updating API key:', error);
      setError('Failed to update API key');
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteApiKey = async () => {
    setIsUpdating(true);
    try {
      const domain = import.meta.env.VITE_AUTH0_DOMAIN;
      const token = await getAccessTokenSilently({
        audience: `https://${domain}/api/v2/`,
        scope: "read:current_user update:current_user"
      });

      const userId = encodeURIComponent(user.sub);
      const response = await fetch(
        `https://${domain}/api/v2/users/${userId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_metadata: {
              api_key: ''
            }
          })
        }
      );

      if (response.ok) {
        setMetadata(prev => ({
          ...prev,
          apiKey: 'Not set'
        }));
      }
    } catch (error) {
      console.error('Error deleting API key:', error);
      setError('Failed to delete API key');
    } finally {
      setIsUpdating(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(modelApiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (isLoading) return <div className="settings-page">Loading...</div>;
  if (error) return <div className="settings-page error">{error}</div>;

  return (
    <div className="settings-page">
      {alert && (
        <div className="alert-container">
          <div className={`alert ${alert.type}`}>
            <div className="alert-content">
              <div className="alert-title">{alert.title}</div>
              <div className="alert-message">{alert.message}</div>
            </div>
            <button 
              className="alert-close"
              onClick={() => setAlert(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}
      <div className="settings-header">
        <button 
          className="back-button"
          onClick={() => navigate('/chatbot')}
        >
          <svg 
            width="24" 
            height="24" 
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M19 12H5M12 19L5 12L12 5" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <h1>User Settings</h1>
      </div>
      <div className="settings-container">
        <div className="settings-card">
          <h2>Profile Information</h2>
          <div className="info-item">
            <span className="label">Name:</span>
            <span className="value">{user?.name}</span>
          </div>
          <div className="info-item">
            <span className="label">Email:</span>
            <span className="value">{user?.email}</span>
          </div>
        </div>
        
        <div className="settings-card">
          <h2>Usage Information</h2>
          <div className="info-item">
            <span className="label">Remaining Tokens:</span>
            <span className="value highlight">{metadata?.tokens}</span>
          </div>
          <div className="info-item">
            <span className="label">Current Plan:</span>
            <span className="value plan-badge">{metadata?.plan}</span>
          </div>
          <div className="info-item api-key-section">
            <span className="label">Model API Key:</span>
            <div className="key-with-copy">
              <span className="value code-block">{modelApiKey}</span>
              <button
                className={`copy-button ${copied ? 'copied' : ''}`}
                onClick={copyToClipboard}
                title={copied ? 'Copied!' : 'Copy to clipboard'}
              >
                {copied ? '✓' : '📋'}
              </button>
            </div>
          </div>
          <div className="info-item api-key-section">
            <span className="label">Gemini API Key:</span>
            <span className="value code-block">{metadata?.apiKey}</span>
            <div className="api-key-input">
              <input
                type="text"
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder="Enter new API key"
              />
              <div className="api-key-buttons">
                <button 
                  onClick={updateApiKey}
                  disabled={isUpdating || !newApiKey}
                  className="update-button"
                >
                  {isUpdating ? 'Updating...' : 'Update'}
                </button>
                <button 
                  onClick={deleteApiKey}
                  disabled={isUpdating || metadata?.apiKey === 'Not set'}
                  className="delete-button"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Subscription UI removed for open-source template */}
      </div>
    </div>
  );
};

export default Settings;
