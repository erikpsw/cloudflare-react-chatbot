import React, { useState, useEffect } from 'react';
import '../styles/Dashboard.css';
import { useNavigate } from 'react-router-dom';

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newUsageCount, setNewUsageCount] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [currentTokens, setCurrentTokens] = useState(0);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  const [useAuth0, setUseAuth0] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const navigate = useNavigate();

  const getManagementToken = async () => {
    const domain = import.meta.env.VITE_AUTH0_DOMAIN;
    const response = await fetch(`https://${domain}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: import.meta.env.VITE_AUTH0_MANAGEMENT_CLIENT_ID,
        client_secret: import.meta.env.VITE_AUTH0_MANAGEMENT_CLIENT_SECRET,
        audience: `https://${domain}/api/v2/`,
        grant_type: 'client_credentials'
      })
    });
    const data = await response.json();
    return data.access_token;
  };

  const fetchUsers = async (searchQuery = '') => {
    try {
      console.log('fetching user from auth0:', useAuth0);
      if (useAuth0) {
        const token = await getManagementToken();
        const domain = import.meta.env.VITE_AUTH0_DOMAIN;
        const queryParam = searchQuery ? `?q=email:${searchQuery}*&` : '?';
        const paginationParams = `page=${page}&per_page=${perPage}`;
        
        // First get total count
        const countResponse = await fetch(`https://${domain}/api/v2/users${queryParam}include_totals=true&per_page=1`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const countData = await countResponse.json();
        setTotalUsers(countData.total);

        // Then get page data
        const response = await fetch(`https://${domain}/api/v2/users${queryParam}${paginationParams}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const userData = await response.json();
        setUsers(userData.map(user => ({
          name: user.name,
          email: user.email,
          user_id: user.user_id,
          app_metadata: { tokens: 0 },
          inDatabase: false, // Will be updated when user is selected
        })));
      } else {
        const response = await fetch(`/api/users?search=${searchQuery}&page=${page}&perPage=${perPage}`);
        const data = await response.json();
        setUsers(data.users);
        setTotalUsers(data.total);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserUsage = async (tokens) => {
    if (!selectedUser) return;
    try {
      const response = await fetch('/api/manage-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.user_id,
          tokens: parseInt(tokens),
          userData: useAuth0 ? {  // Include user data if using Auth0
            name: selectedUser.name,
            email: selectedUser.email
          } : null
        })
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.message);

      // Update tokens in UI
      const newTokens = parseInt(tokens);
      setCurrentTokens(newTokens);
      setUsers(users.map(user => 
        user.user_id === selectedUser.user_id 
          ? { ...user, app_metadata: { ...user.app_metadata, tokens: newTokens }}
          : user
      ));
    } catch (error) {
      setError(error.message);
    }
  };

  const deleteUser = async () => {
    if (!selectedUser) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch('/api/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.user_id
        })
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.message);

      // Remove user from list
      setUsers(users.filter(user => user.user_id !== selectedUser.user_id));
      setSelectedUser(null);
      setShowDeleteConfirm(false);
      
      // Update total count
      setTotalUsers(prev => prev - 1);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUserSelect = async (user) => {
    setSelectedUser(user);
    if (useAuth0) {
      try {
        const response = await fetch(`/api/tokens?userId=${user.user_id}`);
        const data = await response.json();
        const tokens = data.success ? data.tokens : 0;
        setNewUsageCount(tokens);
        setCurrentTokens(tokens);
        setUsers(users.map(u => 
          u.user_id === user.user_id 
            ? { ...u, app_metadata: { ...u.app_metadata, tokens }, hasTokens: tokens > 0 }
            : u
         ));
        
        const rows = document.querySelectorAll('.users-table tr');
        rows.forEach(row => {
          row.classList.remove('has-tokens', 'no-tokens');
          if (row.getAttribute('data-userid') === user.user_id) {
            row.classList.add(tokens > 0 ? 'has-tokens' : 'no-tokens');
          }
        });
      } catch (error) {
        setError(error.message);
      }
    } else{
      const tokens = user.app_metadata?.tokens || 0
      setNewUsageCount(tokens);
      setCurrentTokens(tokens);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    fetchUsers(searchEmail);
  }, [page, perPage]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    setIsLoading(true);
    fetchUsers(searchEmail);
  };

  useEffect(() => {
    console.log('useAuth0 has changed to:', useAuth0);
    setPage(0);
    setIsLoading(true);
    fetchUsers(searchEmail);
  }, [useAuth0]);
  

  const handleClearSearch = () => {
    setSearchEmail('');
    setPage(0);
    setIsLoading(true);
    fetchUsers('');
  };

  if (isLoading) return (
    <div className="loading-container">
      <div className="loader"></div>
      <p>Loading users...</p>
    </div>
  );
  
  if (error) return (
    <div className="error-container">
      <div className="error-icon">⚠️</div>
      <p>Error: {error}</p>
    </div>
  );

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="header-controls">
          <div className="toggle-container">
            <span>Local DB</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={useAuth0}
                onChange={(e) => {
                  setUseAuth0(e.target.checked); 
                }}
              />
              <span className="slider"></span>
            </label>
            <span>Auth0</span>
          </div>
          <button 
            onClick={() => navigate('/token-generator')} 
            className="token-generator-button"
          >
            Key
          </button>
          <a href="/all-usage" className="view-usage-button">Usage</a>
        </div>
      </div>
      
      <div className="search-panel">
        <form onSubmit={handleSearch}>
          <input
            type="text"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
            placeholder="Search by email..."
            className="search-input"
          />
          <button type="submit" className="search-button">
            Search
          </button>
          {searchEmail && (
            <button 
              type="button" 
              className="clear-button"
              onClick={handleClearSearch}
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {selectedUser && (
        <div className="controls-panel">
          <div className="selected-user-info">
            <span className="email-label">Email:</span>
            <span className="email-text" title={selectedUser.email}>
              {selectedUser.email.length > 20 
                ? selectedUser.email.substring(0, 20) + '...' 
                : selectedUser.email}
            </span>
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="btn-delete"
              title="Delete User"
            >
              🗑️
            </button>
          </div>
          <div className="usage-controls">
            <div className="input-group">
              <input
                type="number"
                value={newUsageCount}
                onChange={(e) => setNewUsageCount(e.target.value)}
                className="usage-input"
                placeholder="Usage"
              />
              <button
                onClick={() => updateUserUsage(newUsageCount)}
                className="btn-save"
              >
                ✓
              </button>
            </div>
            <div className="button-group">
              <button onClick={() => updateUserUsage(currentTokens + 1000000)} className="btn-add">+1M</button>
              <button onClick={() => updateUserUsage(currentTokens + 4000000)} className="btn-add">+4M</button>
              <button onClick={() => updateUserUsage(currentTokens + 5000000)} className="btn-add">+5M</button>
              <button onClick={() => updateUserUsage(currentTokens + 10000000)} className="btn-add-large">+10M</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="delete-confirm-modal">
          <div className="delete-confirm-content">
            <h3>Confirm Delete</h3>
            <p>Are you sure you want to delete this user?</p>
            <p><strong>User:</strong> {selectedUser?.name || selectedUser?.email || selectedUser?.user_id}</p>
            
            <div className="delete-confirm-buttons">
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                className="btn-cancel"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button 
                onClick={deleteUser} 
                className="btn-confirm-delete"
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>User ID</th>
              <th>Tokens</th>
              <th>Hourly</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr 
                key={user.user_id}
                data-userid={user.user_id}
                onClick={() => handleUserSelect(user)}
                className={`
                  ${selectedUser?.user_id === user.user_id ? 'selected-row' : ''}
                  ${useAuth0 && user.inDatabase !== undefined ? (user.inDatabase ? 'in-database' : 'not-in-database') : ''}
                `}
              >
                <td>{user.name || 'N/A'}</td>
                <td>{user.email || 'N/A'}</td>
                <td className="user-id">{user.user_id}</td>
                <td className="usage-count">{user.app_metadata?.tokens || 0}</td>
                <td className="hourly-count">{user.hourly_requests || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
        
        <div className="pagination-controls">
          <div className="page-size-selector">
            <select 
              value={perPage} 
              onChange={(e) => setPerPage(Number(e.target.value))}
            >
              <option value="5">5 per page</option>
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
            </select>
          </div>
          
          <div className="pagination-buttons">
            <button 
              onClick={() => setPage(prev => Math.max(0, prev - 1))}
              disabled={page === 0}
            >
              Previous
            </button>
            <span className="page-info">
              Page {page + 1} of {Math.ceil(totalUsers / perPage)}
            </span>
            <button 
              onClick={() => setPage(prev => prev + 1)}
              disabled={page >= Math.ceil(totalUsers / perPage) - 1}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserList;
