import { useState, useEffect } from 'react';
import '../styles/ModelSelector.css';

const ModelSelector = ({ selectedModel, onModelSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  useEffect(() => {
    if (!selectedModel) {
      onModelSelect('gemini-2.0-flash');
    }
  }, []);

  const modelGroups = {
    'Gemini Models': [
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
      { id: 'gemini-2.5-pro-preview-05-06', name: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.5-flash-preview-04-17', name: 'Gemini 2.5 Flash Preview' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' }
    ]
  };

  const handleModelSelect = (modelId) => {
    onModelSelect(modelId);
    setIsOpen(false);
  };

  const getCurrentModelName = () => {
    for (const group of Object.values(modelGroups)) {
      const model = group.find(m => m.id === selectedModel);
      if (model) return model.name;
    }
    return '';
  };

  return (
    <div className="custom-model-selector">
      <button 
        className="selector-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{getCurrentModelName() || 'Gemini 2.0 Flash'}</span>
        <svg 
          className={`arrow-icon ${isOpen ? 'open' : ''}`}
          viewBox="0 0 24 24"
          width="16"
          height="16"
        >
          <path
            fill="currentColor"
            d="M7 10l5 5 5-5H7z"
          />
        </svg>
      </button>
      
      {isOpen && (
        <div className="model-dropdown">
          {Object.entries(modelGroups).map(([groupName, models]) => (
            <div key={groupName} className="model-group">
              <div className="group-header">{groupName}</div>
              {models.map(model => (
                <div
                  key={model.id}
                  className={`model-option ${selectedModel === model.id ? 'selected' : ''}`}
                  onClick={() => handleModelSelect(model.id)}
                >
                  {model.name}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ModelSelector;
