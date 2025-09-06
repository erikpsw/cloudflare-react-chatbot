import React, { useState } from 'react';
import '../styles/TokenGenerator.css';
import { useNavigate } from 'react-router-dom';

const TokenGenerator = () => {
  const [token, setToken] = useState('');
  const [currentTokens, setCurrentTokens] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tokenName, setTokenName] = useState('');
  const [deliveryMessage, setDeliveryMessage] = useState('');
  const [isTemplateMessageCopied, setIsTemplateMessageCopied] = useState(false);
  const navigate = useNavigate();
  
  // Generate a random string with 'sk' prefix
  const generateToken = () => {
    const randomString = 'sk-' + Array(48)
      .fill(0)
      .map(() => Math.random().toString(36).charAt(2))
      .join('');
    
    setToken(randomString);
    setCurrentTokens(0); // Reset tokens when generating new token
    setIsCopied(false);
    setError('');
    setSuccess('');
  };

  // Copy token to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(token);
    setIsCopied(true);
    
    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };
  
  // Update token usage
  const updateUserUsage = (amount) => {
    setCurrentTokens(amount);
  };

  // Generate delivery template message
  const generateDeliveryTemplate = () => {
    const baseURL = import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin;
    const template = `您的API key是${token}，查询网址是${baseURL}/token，具体接入教程参考${baseURL}/guide`;
    setDeliveryMessage(template);
  };
  
  // Copy delivery template message to clipboard
  const copyTemplateToClipboard = () => {
    navigator.clipboard.writeText(deliveryMessage);
    setIsTemplateMessageCopied(true);
    
    setTimeout(() => {
      setIsTemplateMessageCopied(false);
    }, 2000);
  };

  // Save token to database
  const saveTokenToDatabase = async () => {
    if (!token || currentTokens === 0) {
      setError('Please generate a token and set token amount before saving');
      return;
    }

    if (!tokenName.trim()) {
      setError('Please enter a token name');
      return;
    }

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/create-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          tokens: currentTokens,
          name: tokenName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`Token created successfully with ${currentTokens.toLocaleString()} tokens`);
        // Generate delivery template after successful save
        generateDeliveryTemplate();
        // Auto copy delivery template to clipboard
        const baseURL = import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin;
        const template = `您的API key是${token}，查询网址是${baseURL}/token，具体接入教程参考${baseURL}/guide`;
        navigator.clipboard.writeText(template);
        setIsTemplateMessageCopied(true);
        setTimeout(() => {
          setIsTemplateMessageCopied(false);
        }, 2000);
      } else {
        setError(data.message || 'Failed to create token');
      }
    } catch (err) {
      setError('An error occurred: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="token-generator">
      <h2>OpenAI API Token Generator</h2>
      
      <div className="generator-actions">
        <button onClick={generateToken} className="btn-generate">
          Generate New Token
        </button>
        <button onClick={() => navigate('/manage/dashboard')} className="btn-back">
          Back to Dashboard
        </button>
      </div>
      
      {token && (
        <>
          <div className="token-display">
            <p className="token-text">{token}</p>
            <button 
              onClick={copyToClipboard} 
              className="btn-copy"
            >
              {isCopied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          
          <div className="token-info">
            <h3>Token Usage: {currentTokens.toLocaleString()} tokens</h3>
            
            <div className="name-input-container">
              <label htmlFor="tokenName">Token Name:</label>
              <input
                id="tokenName"
                type="text"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                className="token-name-input"
                placeholder="Enter a name for this token"
              />
            </div>
            
            <div className="token-buttons-compact">
              <button onClick={() => updateUserUsage(1000000)} className="btn-add-compact">1M</button>
              <button onClick={() => updateUserUsage(4000000)} className="btn-add-compact">4M</button>
              <button onClick={() => updateUserUsage(5000000)} className="btn-add-compact">5M</button>
              <button onClick={() => updateUserUsage(8000000)} className="btn-add-compact">8M</button>
              <button onClick={() => updateUserUsage(10000000)} className="btn-add-large-compact">10M</button>
            </div>
            
            <button 
              onClick={saveTokenToDatabase}
              className="btn-save-token"
              disabled={isSaving || currentTokens === 0}
            >
              {isSaving ? 'Saving...' : 'Save Token to Database'}
            </button>
            
            {error && <p className="error-message">{error}</p>}
            {success && <p className="success-message">{success}</p>}
            
            {/* Delivery template section */}
            {deliveryMessage && (
              <div className="delivery-template">
                <h3>淘宝发货话术模板</h3>
                <div className="delivery-message-container">
                  <p className="delivery-message">{deliveryMessage}</p>
                  <button 
                    onClick={copyTemplateToClipboard} 
                    className="btn-copy"
                  >
                    {isTemplateMessageCopied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default TokenGenerator;
