import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Usage.css';

function PublicUsage() {
  const [userId, setUserId] = useState('');
  const [tokenInfo, setTokenInfo] = useState(null);
  const [usageData, setUsageData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId) {
      setError('Please enter a user ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setTokenInfo(null);
    setUsageData([]);
    
    try {
      // Fetch token information
      const tokenResponse = await fetch(`/api/public-tokens?userId=${userId}`);
      
      if (tokenResponse.status === 401) {
        throw new Error('Unauthorized: You do not have permission to access this data');
      }
      
      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json();
        throw new Error(errorData.message || 'Failed to fetch token information');
      }
      
      const tokenData = await tokenResponse.json();
      if (!tokenData.success) {
        throw new Error(tokenData.message || 'Failed to retrieve token data');
      }
      
      // Set token info immediately so user can see it even if usage data fails
      setTokenInfo(tokenData.data);
      
      try {
        // Fetch usage history in a separate try/catch to continue if it fails
        const usageResponse = await fetch(`/api/usage?userId=${userId}&page=1&limit=5`);
        
        if (usageResponse.status === 401) {
          console.error('Unauthorized: Cannot access usage data');
          // Show tokens but inform user about usage data issue
          setError('Your token information is available, but you do not have permission to view usage history.');
          return;
        }
        
        if (!usageResponse.ok) {
          const errorData = await usageResponse.json();
          throw new Error(errorData.message || 'Failed to fetch usage data');
        }
        
        const usageResult = await usageResponse.json();
        if (!usageResult.success) {
          throw new Error(usageResult.message || 'Failed to retrieve usage data');
        }
        
        setUsageData(usageResult.data || []);
      } catch (usageErr) {
        // Just show an error about usage data but keep showing tokens
        setError(`Token info retrieved, but usage data error: ${usageErr.message}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="usage-container">
      <div className="usage-header">
        <h1>Token Usage Checker</h1>
        <Link to="/" className="back-button">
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
        </Link>
      </div>
      
      <div className="usage-form">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="userId">Enter your Token:</label>
            <input
              type="text"
              id="userId"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Token"
              required
            />
          </div>
          <button type="submit" className="check-button" disabled={isLoading}>
            {isLoading ? 'Checking...' : 'Check Tokens'}
          </button>
        </form>
      </div>
      
      {tokenInfo && (
        <div className="tokens-info">
          <h2>Your Token Information</h2>
          <div className="token-card">
            <div className="token-detail">
              <span>Available Tokens:</span>
              <span className="token-value">{tokenInfo.tokens}</span>
            </div>
            <div className="token-detail">
              <span>Hourly Requests:</span>
              <span className="token-value">{tokenInfo.hourly_requests}</span>
            </div>
            <div className="token-detail">
              <span>Last Request Time:</span>
              <span className="token-value">
                {new Date(tokenInfo.last_request_time).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
      
      {error && <div className="error-message">{error}</div>}
      
      {usageData.length > 0 && (
        <div className="usage-history">
          <h2>Recent Usage History</h2>
          <table className="usage-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Model</th>
                <th>Total</th>
                <th>Input</th>
                <th>Output</th>
                <th>Text</th>
              </tr>
            </thead>
            <tbody>
              {usageData.map((item, index) => (
                <tr key={index}>
                  <td>{new Date(item.Time).toLocaleString()}</td>
                  <td>{item.Model}</td>
                  <td>{item.Tokens}</td>
                  <td>{item.Input || '-'}</td>
                  <td>{item.Output || '-'}</td>
                  <td>{item.Text.substring(0, 50)}...</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default PublicUsage;
