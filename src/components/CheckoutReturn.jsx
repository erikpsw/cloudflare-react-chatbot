import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';

const CheckoutReturn = () => {
  const [status, setStatus] = useState(null);
  const [customerEmail, setCustomerEmail] = useState('');

  useEffect(() => {
    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    const sessionId = urlParams.get('session_id');

    if (sessionId) {
      fetch(`http://127.0.0.1:8787/session-status?session_id=${sessionId}`)
        .then((res) => res.json())
        .then((data) => {
          setStatus(data.status);
          setCustomerEmail(data.customer_email);
        });
    }
  }, []);

  if (status === 'open') {
    return <Navigate to="/settings" />;
  }

  if (status === 'complete') {
    return (
      <section id="success">
        <p>
          Payment successful! A confirmation email will be sent to {customerEmail}.
        </p>
        <button onClick={() => window.location.href = '/settings'}>
          Return to Settings
        </button>
      </section>
    );
  }

  return <div>Processing payment...</div>;
};

export default CheckoutReturn;
