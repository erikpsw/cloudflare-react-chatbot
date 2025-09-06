import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import '../styles/Guide.css';

const Guide = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  const renderModelRow = (name, id, rate = '1x') => (
    <tr>
      <td>{name}</td>
      <td>
        <code>{id}</code>
      </td>
      <td>{rate}</td>
    </tr>
  );

  return (
    <div className="guide-container">
      <div className="guide-header">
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
        <h1 className="guide-title">{t('guide.title')}</h1>
      </div>

      <div className="language-switcher">
        <button onClick={() => changeLanguage('zh')}>中文</button>
        <button onClick={() => changeLanguage('en')}>English</button>
      </div>

      <div className="reference-link">
        🤖 {i18n.language === 'zh' ? 'Agent 使用教程' : 'Agent Tutorial'}:
        <a 
          href={i18n.language === 'zh' ? "https://www.notion.so/22994031d52480b5859adf8a11ec0e82?source=copy_link" : "https://www.notion.so/Agent-usage-tutorial-22a94031d524807abe0fcf5d15d7b81c?source=copy_link"}
          target="_blank"
          rel="noopener noreferrer"
        >
          {i18n.language === 'zh' ? '查看详细使用指南' : 'View Detailed Guide'}
        </a>
      </div>
      
      <section className="guide-section">
        <h2>{t('guide.quickStart.title')}</h2>
                <div className="format-notice">
          ⚠️ {t('guide.integration.notice')}
        </div>
         <ul className="basic-info">
          <li>
            <strong>{t('guide.basicInfo.baseUrlLabel')}:</strong>
            <code>{import.meta.env.VITE_OPENAI_BASE_URL || 'https://your-openai-compatible-base-url.example.com'}</code>
          </li>
          <li><strong>{t('guide.basicInfo.apiKeyLabel')}:</strong> {t('guide.basicInfo.apiKeyDesc')}</li>
          <li><strong>{t('guide.basicInfo.modelLabel')}:</strong> {t('guide.basicInfo.modelDesc')}</li>
        </ul>
      </section>

      <section className="guide-section">
        <h2>{t('guide.basicInfo.title')}</h2>
        <div className="steps-container">
          <div className="step-item">
            <h3>{t('guide.quickStart.step1.title')}</h3>
            <p>{t('guide.quickStart.step1.desc')}</p>
            <div className="note">{t('guide.quickStart.step1.note')}</div>
          </div>

          <div className="step-item">
            <h3>{t('guide.quickStart.step2.title')}</h3>
            <ol className="step-list">
              <li>{t('guide.quickStart.step2.list.1')}</li>
              <li>{t('guide.quickStart.step2.list.2')}</li>
              <li>{t('guide.quickStart.step2.list.3')}</li>
            </ol>
          </div>

          <div className="step-item">
            <h3>{t('guide.quickStart.step3.title')}</h3>
            <p>{t('guide.quickStart.step3.desc')}</p>
          </div>
        </div>
       
      </section>

      <section className="guide-section">
        <h2>{t('guide.models.title')}</h2>
        
        <h3>Gemini</h3>
        <table className="model-table">
          <thead>
            <tr>
              <th>{t('guide.models.name')}</th>
              <th>{t('guide.models.id')}</th>
              <th>{t('guide.models.rate')}</th>
            </tr>
          </thead>
          <tbody>
            {renderModelRow('Gemini 2.0 Flash', 'gemini-2.0-flash', "1x")}
            {renderModelRow('Gemini 2.5 Pro', 'gemini-2.5-pro-preview-05-06', "1x")}
          </tbody>
        </table>



        <h3>{t('guide.models.doubao')}</h3>
        <table className="model-table">
          <thead>
            <tr>
              <th>{t('guide.models.name')}</th>
              <th>{t('guide.models.id')}</th>
              <th>{t('guide.models.rate')}</th>
            </tr>
          </thead>
          <tbody>
            {renderModelRow(t('guide.models.doubaoPro32k'), 'doubao-pro-32k', '1x')}
          </tbody>
        </table>
      </section>

      <section className="guide-section">
        <h2>{t('guide.pricing.title')}</h2>
        <p>{t('guide.pricing.description')}</p>
        
        <div className="pricing-info">
          <ul className="pricing-rules">
            <li><strong>{t('guide.pricing.inputRate')}</strong></li>
            <li><strong>{t('guide.pricing.outputRate')}</strong></li>
          </ul>
          
          <div className="pricing-formula">
            <h4>{t('guide.pricing.formula')}</h4>
          </div>
          
          <div className="pricing-example">
            <h4>{t('guide.pricing.example')}</h4>
            <ul>
              <li>{t('guide.pricing.exampleCalc')}</li>
              <li>{t('guide.pricing.exampleCalc2')}</li>
              <li><strong>{t('guide.pricing.exampleTotal')}</strong></li>
            </ul>
          </div>
          
          <div className="note">{t('guide.pricing.note')}</div>
        </div>
      </section>

      <section className="guide-section">

      </section>

      <section className="guide-section">
        <h2>{t('guide.integration.title')}</h2>

        
        <div className="reference-link">
          📚 {t('guide.integration.documentation')}:
          <a 
            href="https://www.notion.so/API-1d794031d52480c1aa57e4f504f7d330?pvs=4"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('guide.integration.tutorial')}
          </a>
        </div>

        <p>{t('guide.integration.description')}</p>
        
        <div className="app-grid">
          <div className="app-card">
            <h3>{t('guide.integration.tavern.title')}</h3>
            <p>{t('guide.integration.tavern.desc1')}</p>
            <p>{t('guide.integration.tavern.desc2')}</p>
          </div>

          <div className="app-card">
            <h3>{t('guide.integration.clineAgent.title')}</h3>
            <p>{t('guide.integration.clineAgent.desc1')}</p>
            <p>{t('guide.integration.clineAgent.desc2')}</p>
          </div>

          <div className="app-card">
            <h3>{t('guide.integration.n8n.title')}</h3>
            <ol>
              <li>{t('guide.integration.n8n.step1')}</li>
              <li>{t('guide.integration.n8n.step2')}</li>
              <li>{t('guide.integration.n8n.step3')}</li>
            </ol>
          </div>

          <div className="app-card">
            <h3>{t('guide.integration.chatbox.title')}</h3>
            <ul>
              <li>{t('guide.integration.chatbox.feature1')}</li>
              <li>{t('guide.integration.chatbox.feature2')}</li>
              <li>{t('guide.integration.chatbox.feature3')}</li>
            </ul>
          </div>

          <div className="app-card">
            <h3>{t('guide.integration.cherryStudio.title')}</h3>
            <ol>
              <li>{t('guide.integration.cherryStudio.step1')}</li>
              <li>{t('guide.integration.cherryStudio.step2')}</li>
              <li>{t('guide.integration.cherryStudio.step3')}</li>
            </ol>
          </div>

          <div className="app-card">
            <h3>{t('guide.integration.dify.title')}</h3>
            <ol>
              <li>{t('guide.integration.dify.step1')}</li>
              <li>{t('guide.integration.dify.step2')}</li>
              <li>{t('guide.integration.dify.step3')}</li>
            </ol>
          </div>
        </div>
      </section>

      <div className="note-box">
        <h4>{t('guide.important.title')}</h4>
        <ul>
          <li>{t('guide.important.tip1')}</li>
          <li>{t('guide.important.tip2')}</li>
        </ul>
      </div>
    </div>
  );
};

export default Guide;
