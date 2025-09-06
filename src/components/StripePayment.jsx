import React from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { useAuth0 } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';
import "../styles/StripePayment.css";
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const StripePayment = ({ plan, amount, tokens }) => {
  const { user } = useAuth0();
  const navigate = useNavigate();

  const handleCheckout = async () => {
    try {
      // Payment integration removed in open-source template
      const response = { ok: false };
      const url = null;
      window.location.href = url;
    } catch (error) {
      console.error('Error:', error);
      navigate('/settings?error=true');
    }
  };

  return (
    <button
      onClick={handleCheckout}
      className="checkout-button"
    >
      Proceed to Checkout
    </button>
  );
};

export default StripePayment;