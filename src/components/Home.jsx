import React, { useEffect, useState } from "react";
import { Link } from 'react-router-dom';
import '../styles/Home.css';  // 直接导入CSS

function Home() {
  const [displayText, setDisplayText] = useState("Er Tech");
  
  useEffect(() => {
    setDisplayText("");
    let i = 0;
    const timer = setInterval(() => {
      if (i < "Er Tech".length) {
        setDisplayText("Er Tech".substring(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="page">
      <main className="main fadeIn">
        <h1 className="title">
          <span>{displayText}</span>
        </h1>
        <ol className="features">
          <li className="slideIn">Building AI Agents for the future</li>
          <li className="slideIn">Powered by advanced language models</li>
          <li className="slideIn">Highly customizable and scalable</li>
        </ol>

        <div className="ctas bounceIn">
          <Link to="/chatbot" className="primary">
            Try ChatBot →
          </Link>
          <Link to="/agent" className="primary">
            Try Agent →
          </Link>
          <Link to="/token" className="secondary">
            Check Tokens
          </Link>
          <a
            href="/guide"
            target="_blank"
            rel="noopener noreferrer"
            className="secondary"
          >
            View Tutorial
          </a>
        </div>
      </main>
      <footer className="footer fadeIn">
        <span>© 2025 Er Tech. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default Home;