import { useAuth0 } from '@auth0/auth0-react';
import { useEffect } from 'react';
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect({
        appState: {
          returnTo: window.location.pathname
        }
      });
    }
  }, [isAuthenticated, isLoading, loginWithRedirect]);

  if (isLoading) {
    return  (<div className="loading-spinner">
    <div className="spinner" />
  </div>
  );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="relative min-h-screen">
      {/* <UserProfile /> */}
      {children}
    </div>
  );
};

export default ProtectedRoute;
