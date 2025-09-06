import { useState, useEffect, useLayoutEffect } from 'react';
import '../styles/Usage.css';

const AllUsage = () => {
  const [usageData, setUsageData] = useState([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedText, setSelectedText] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [userRecordCount, setUserRecordCount] = useState(null);
  const [isCountLoading, setIsCountLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const limit = 20;

  // Check if the device is mobile
  useLayoutEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const fetchUsageData = async (page) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/all-usage?page=${page}&limit=${limit}`);
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to fetch data');
      }
      setUsageData(data.data);
      setTotalRecords(data.total);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsageData(currentPage);
  }, [currentPage]);

  const fetchUserRecordCount = async (userId) => {
    if (!userId) return;
    
    setIsCountLoading(true);
    try {
      const response = await fetch(`/api/usage-count?id=${encodeURIComponent(userId)}`);
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to fetch count data');
      }
      setUserRecordCount(data.count);
    } catch (error) {
      setError('Failed to fetch user record count: ' + error.message);
    } finally {
      setIsCountLoading(false);
    }
  };

  const handleDeleteUserRecords = async (userId) => {
    if (!userId || !confirm(`Are you sure you want to delete all records for user ${userId}?`)) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch('/api/delete-user-records', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to delete records');
      }
      alert(`Successfully deleted records for user ${userId}`);
      setSelectedText(null);
      fetchUsageData(currentPage);
    } catch (error) {
      setError('Failed to delete records: ' + error.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderTextCell = (text, id) => {
    if (isMobile) {
      return (
        <td 
          className="text-cell text-cell-mobile" 
          onClick={() => {
            setSelectedText(text);
            setSelectedId(id);
          }}
        >
          {text.substring(0, 8)}
        </td>
      );
    }
    
    return (
      <td 
        className="text-cell" 
        onClick={() => {
          setSelectedText(text);
          setSelectedId(id);
        }}
      >
        {text.length > 50 ? text.substring(0, 50) + '...' : text}
      </td>
    );
  };

  const totalPages = Math.ceil(totalRecords / limit);

  return (
    <div className="usage-container">
      <div className="back-button">
        <a href="/manage/dashboard" className="back-link">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </a>
      </div>
      <h2>All Users Usage Records</h2>
      
      {isLoading && <div className="loading">Loading...</div>}
      {error && <div className="error">Error: {error}</div>}

      {selectedText && (
        <div className="modal" onClick={() => setSelectedText(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Full Text</h3>
              <div className="modal-actions">
                <button 
                  className="count-button"
                  onClick={() => fetchUserRecordCount(selectedId)}
                  disabled={isCountLoading}
                >
                  {isCountLoading ? 'Loading...' : 'Show'}
                </button>
                <button 
                  className="delete-button"
                  onClick={() => handleDeleteUserRecords(selectedId)}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
                <button onClick={() => setSelectedText(null)} className="close-button">×</button>
              </div>
            </div>
            {userRecordCount !== null && (
              <div className="count-info">
                User ID: <span className="user-id">{selectedId}</span> has <span className="record-count">{userRecordCount}</span> records
              </div>
            )}
            <div className="modal-body">
              <p>{selectedText}</p>
            </div>
          </div>
        </div>
      )}

      {usageData.length > 0 && (
        <>
          <table className="usage-table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Text</th>
                <th>Model</th>
                <th>Total</th>
                <th>Input</th>
                <th>Output</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {usageData.map((record, index) => (
                <tr key={index}>
                  <td>{record.Id}</td>
                  {renderTextCell(record.FullText || record.Text, record.Id)}
                  <td>{record.Model}</td>
                  <td>{record.Tokens}</td>
                  <td>{record.Input || '-'}</td>
                  <td>{record.Output || '-'}</td>
                  <td>{new Date(record.Time).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div className="pagination">
            <button 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="pagination-button"
            >
              Previous
            </button>
            <span className="page-info">
              Page {currentPage} of {totalPages}
            </span>
            <button 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="pagination-button"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default AllUsage;
