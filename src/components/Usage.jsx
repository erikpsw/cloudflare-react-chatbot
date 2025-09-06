import { useState, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import '../styles/Usage.css';

const Usage = () => {
  const [usageData, setUsageData] = useState([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user, getAccessTokenSilently } = useAuth0();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const limit = 10;

  const fetchUsageData = async (page) => {
    setIsLoading(true);
    setError(null);

    try {
      const token = await getAccessTokenSilently();
      const response = await fetch(`/api/usage?userId=${user.sub}&page=${page}&limit=${limit}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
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
    if (user) {
      fetchUsageData(currentPage);
    }
  }, [user, currentPage]);

  const totalPages = Math.ceil(totalRecords / limit);

  return (
    <div className="usage-container">
      <div className="usage-header">
        <h2 className="usage-title">Usage Records</h2>
        <a href="/chatbot" className="back-button">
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
        </a>
      </div>
      
      {isLoading && <div className="loading-indicator">Loading...</div>}
      {error && <div className="error-message">Error: {error}</div>}

      {usageData.length > 0 && (
        <>
          <div className="usage-history">
            <table className="usage-table">
              <thead>
                <tr>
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
                    <td>{record.Text}</td>
                    <td>{record.Model}</td>
                    <td>{record.Tokens}</td>
                    <td>{record.Input || '-'}</td>
                    <td>{record.Output || '-'}</td>
                    <td>{new Date(record.Time).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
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
      
      {!isLoading && usageData.length === 0 && !error && (
        <div className="no-data-message">No usage records found.</div>
      )}
    </div>
  );
};

export default Usage;