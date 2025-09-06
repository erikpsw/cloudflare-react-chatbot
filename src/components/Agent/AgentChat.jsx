import { useState, useCallback, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import OpenAI from 'openai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import '../../styles/Agent/AgentChat.css';
import UserProfile from '../UserProfile';
import ModelSelector from '../ModelSelector';
import ToolSidebar from './ToolSidebar';
import { callModelWithToolsStreaming } from '../../utils/toolAgent';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { toolManager } from '../../utils/toolManager';

function Agent() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemini-2.0-flash');
  const [copySuccess, setCopySuccess] = useState(null);
  const [alert, setAlert] = useState(null);
  const [isEmailVerified, setIsEmailVerified] = useState(true);
  const [tokens, setTokens] = useState(0);
  const [messageTokens, setMessageTokens] = useState({});
  const [metadata, setMetadata] = useState({ apiKey: '', tokens: 0, plan: 'Free' });
  const [useToolCalling, setUseToolCalling] = useState(true);
  const [toolSidebarOpen, setToolSidebarOpen] = useState(false);
  const [enabledTools, setEnabledTools] = useState(() => toolManager.getEnabledToolNames());
  const [toolResultModal, setToolResultModal] = useState({ visible: false, toolName: '', result: '' });
  const { user, getAccessTokenSilently } = useAuth0();

  // 添加全局函数和点击事件处理
  useEffect(() => {
    window.showToolResultById = (toolName, resultId) => {
      if (window.toolResults && window.toolResults[resultId]) {
        setToolResultModal({ visible: true, toolName, result: window.toolResults[resultId] });
      } else {
        console.error('Tool result not found for ID:', resultId);
      }
    };

    // 添加点击事件委托处理工具卡片点击
    const handleToolCardClick = (e) => {
      const toolCard = e.target.closest('.tool-call-card.clickable');
      if (toolCard) {
        const toolName = toolCard.getAttribute('data-tool-name');
        const resultId = toolCard.getAttribute('data-result-id');
        if (toolName && resultId) {
          window.showToolResultById(toolName, resultId);
        }
      }
    };

    document.addEventListener('click', handleToolCardClick);
    
    return () => {
      delete window.showToolResultById;
      document.removeEventListener('click', handleToolCardClick);
    };
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;
      
      try {
        // Fetch tokens
        const tokenResponse = await fetch(`/api/tokens?userId=${encodeURIComponent(user.sub)}`);
        const tokenData = await tokenResponse.json();
        
        // Fetch API key
        const domain = import.meta.env.VITE_AUTH0_DOMAIN;
        const token = await getAccessTokenSilently({
          audience: `https://${domain}/api/v2/`,
          scope: "read:current_user"
        });

        const userId = encodeURIComponent(user.sub);
        const userResponse = await fetch(
          `https://${domain}/api/v2/users/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            }
          }
        );

        if (!userResponse.ok) {
          throw new Error(`HTTP error! status: ${userResponse.status}`);
        }

        const userData = await userResponse.json();
        
        // Force refresh metadata when returning from payment
        const query = new URLSearchParams(window.location.search);
        if (query.get("success")) {
          window.history.replaceState({}, '', window.location.pathname);
        }

        if (!userData) {
          throw new Error('User not found');
        }

        setTokens(tokenData.success ? tokenData.tokens || 30000 : 30000);
        setMetadata({
          tokens: tokenData.success ? tokenData.tokens || 30000 : 30000,
          apiKey: userData.user_metadata?.api_key || '',
          plan: userData.app_metadata?.plan || 'Free'
        });
      } catch (error) {
        console.error('Failed to fetch user data:', error);
        showAlert('Error', 'Failed to load user data');
      }
    };

    if (user) {
      fetchUserData();
    }
  }, [user, getAccessTokenSilently]);

  const handleClear = () => {
    setMessages([]);
  };
  
  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(text);
      setTimeout(() => setCopySuccess(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const showAlert = (title, message) => {
    setAlert({ title, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const closeToolResultModal = () => {
    setToolResultModal({ visible: false, toolName: '', result: '' });
  };

  // 工具管理相关函数
  const handleToolToggle = (toolName) => {
    setEnabledTools(prev => {
      const newEnabled = prev.includes(toolName)
        ? prev.filter(name => name !== toolName)
        : [...prev, toolName];
      
      // 更新工具管理器中的工具状态
      toolManager.setToolEnabled(toolName, newEnabled.includes(toolName));
      
      return newEnabled;
    });
  };

  const toggleToolSidebar = () => {
    setToolSidebarOpen(!toolSidebarOpen);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isTest = true;
    if (!isTest) {if (!input.trim() || !isEmailVerified || tokens <= 0) return;}
    

    const userMessage = { role: 'user', content: input };
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      // Gemini-only configuration via env base URL
      const baseURL = import.meta.env.VITE_OPENAI_BASE_URL;
      if (!metadata.apiKey || !baseURL) {
        showAlert('Configuration Required', 'Please set your Gemini API key in Settings and VITE_OPENAI_BASE_URL in .env');
        setIsLoading(false);
        setInput(currentInput);
        return;
      }
      const apiKey = metadata.apiKey;

      setMessages(prev => [...prev, userMessage]);
      const messageId = Date.now().toString();

      // Check if we should use tool calling
      if (useToolCalling) {
        // Convert messages to LangChain format
        const langChainMessages = messages.map(msg => 
          msg.role === 'user' 
            ? new HumanMessage({ content: msg.content })
            : new AIMessage({ content: msg.content })
        );
        langChainMessages.push(new HumanMessage({ content: input }));

        // Add empty assistant message for streaming
        setMessages(prev => [...prev, { role: 'assistant', content: '', id: messageId }]);

        // Use tool calling with streaming
        await callModelWithToolsStreaming(
          langChainMessages,
          apiKey,
          baseURL,
          selectedModel,
          (content, isFinal) => {
            setMessages(prev => [
              ...prev.slice(0, -1),
              { 
                role: 'assistant', 
                content: content,
                id: messageId
              }
            ]);
          }
        );
      } else {
        // Use regular OpenAI streaming
        const openai = new OpenAI({
          apiKey: apiKey,
          baseURL: baseURL,
          dangerouslyAllowBrowser: true
        });
      
        const stream = await openai.chat.completions.create({
          messages: [...messages, userMessage],
          model: selectedModel,  
          stream: true,
        });

        let streamedContent = '';
        setMessages(prev => [...prev, { role: 'assistant', content: '', id: messageId }]);

        let totalTokens = 0;
        for await (const chunk of stream) {
          if (chunk.choices[0]?.delta?.content) {
            const content = chunk.choices[0].delta.content;
            
            if (selectedModel === 'deepseek-r1') {
              const trimmedContent = content.trim();
              if (trimmedContent === '<think>') {
                streamedContent += '<think>';
              } else if (trimmedContent === '</think>') {
                streamedContent += '</think>';
              } else {
                streamedContent += content;
              }
            } else if (selectedModel === 'qwq-32b') {
              const trimmedContent = content.trim();
              if (trimmedContent === '</think>') {
                streamedContent = '<think>' + streamedContent + '</think>';
              } else {
                streamedContent += content;
              }
            } else {
              streamedContent += content;
            }
            
            setMessages(prev => [
              ...prev.slice(0, -1),
              { 
                role: 'assistant', 
                content: streamedContent,
                id: messageId
              }
            ]);
          }
          if (chunk.usage?.total_tokens) {
            totalTokens = chunk.usage.total_tokens;
          }
        }
        
        setMessageTokens(prev => ({
          ...prev,
          [messageId]: totalTokens
        }));
      }

    } catch (error) {
      console.error('Error:', error);
      showAlert('Request Failed', 'Service request failed. Please try again later.');
      setInput(currentInput);
      setMessages(prev => prev.filter(msg => msg !== userMessage));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {alert && (
        <div className="alert-container">
          <div className="alert">
            <div className="alert-content">
              <div className="alert-title">{alert.title}</div>
              <div className="alert-message">{alert.message}</div>
            </div>
            <button 
              className="alert-close"
              onClick={() => setAlert(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}
      {toolResultModal.visible && (
        <div className="tool-result-modal-overlay" onClick={closeToolResultModal}>
          <div className="tool-result-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tool-result-header">
              <h3>工具调用结果: {toolResultModal.toolName}</h3>
              <button className="tool-result-close" onClick={closeToolResultModal}>×</button>
            </div>
            <div className="tool-result-content">
              <pre>{toolResultModal.result}</pre>
            </div>
            <div className="tool-result-actions">
              <button 
                onClick={() => handleCopy(toolResultModal.result)}
                className="tool-result-copy"
              >
                复制结果
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="header-container">
        <div className="header-left">
          <div className="home-link">
            <a href="/">Er Tech</a>
          </div>
        </div>
        <div className="header-center">
          <div className="model-selector">
            <ModelSelector 
              selectedModel={selectedModel}
              onModelSelect={setSelectedModel}
            />
            <button
              onClick={() => setUseToolCalling(!useToolCalling)}
              className={`tool-toggle ${useToolCalling ? 'active' : ''}`}
              title="Toggle tool calling"
            >
              🔧
            </button>
            <button
              onClick={toggleToolSidebar}
              className={`tool-manage-button ${toolSidebarOpen ? 'active' : ''}`}
              title="管理工具"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20h9"/>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            </button>
            <button
              onClick={handleClear} 
              disabled={isLoading || messages.length === 0}
              className="clear-button"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
        <div className="header-right">
          <UserProfile credits={tokens} />
        </div>
      </div>
      <div className="chat-container">
        <div className="messages-container">
          {messages.map((msg, index) => (
            <div key={index} className={`message ${msg.role}`}>
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={{
                  div: ({node, className, children, ...props}) => {
                    if (className === 'thinking-box') {
                      return (
                        <div className="thinking-box">
                          <div className="thinking-content">
                            <div className="thinking-header">Thinking Process</div>
                            {children}
                          </div>
                        </div>
                      );
                    }
                    return <div className={className} {...props}>{children}</div>;
                  },
                  table: ({node, ...props}) => (
                    <table className="markdown-table" {...props} />
                  ),
                  hr: ({node, ...props}) => (
                    <hr style={{margin: '1.5rem 0', border: 'none', height: '1px', background: 'var(--gray-alpha-200)'}} {...props} />
                  ),
                  strong: ({node, children, ...props}) => {
                    // Check if this is a tool call header
                    if (children && children[0] && typeof children[0] === 'string') {
                      if (children[0].includes('🤖 Processing response...')) {
                        return <div style={{color: '#3b82f6', fontWeight: 'bold', margin: '1rem 0'}} {...props}>{children}</div>;
                      }
                    }
                    return <strong {...props}>{children}</strong>;
                  },
                  ul: ({node, children, ...props}) => {
                    return <ul {...props}>{children}</ul>;
                  },
                  li: ({node, children, ...props}) => {
                    return <li {...props}>{children}</li>;
                  },
                  code: ({node, inline, className, children, ...props}) => {
                    const match = /language-(\w+)/.exec(className || '');
                    const code = String(children).replace(/\n$/, '');
                    
                    if (!inline && match) {
                      return (
                        <div className="code-block-wrapper">
                          <div className="copy-wrapper">
                          <button 
                            className={`copy-button ${copySuccess === code ? 'success' : ''}`}
                            onClick={() => handleCopy(code)}
                          >
                            {copySuccess === code ? (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            ) : (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                                <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
                              </svg>
                            )}
                          </button>
                          </div>
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            {...props}
                          >
                            {code}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    
                    // Handle inline code for parameters
                    if (inline && node.parent && node.parent.children) {
                      const parentText = node.parent.children
                        .filter(child => child.type === 'text')
                        .map(child => child.value)
                        .join('');
                      if (parentText.includes('Parameters:')) {
                        return <code className="tool-call-parameters" {...props}>{children}</code>;
                      }
                    }
                    
                    return <code className={className} {...props}>{children}</code>;
                  }
                }}
              >
                {msg.content.replace(/<think>/g, '<div class="thinking-box">').replace(/<\/think>/g, '</div>')}
              </ReactMarkdown>
              <div className="copy-message-container">
                <div className="message-actions">
                  {messageTokens[msg.id] && (
                    <span className="token-count">
                      {messageTokens[msg.id]} tokens
                    </span>
                  )}
                  <button 
                    className={`copy-message ${copySuccess === (msg.rawContent || msg.content) ? 'success' : ''}`}
                    onClick={() => handleCopy(msg.rawContent || msg.content.replace(/<div class="thinking-box">/g, '<think>').replace(/<\/div>/g, '</think>'))}
                  >
                    {copySuccess === (msg.rawContent || msg.content) ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {isLoading && <div className="message assistant">Thinking...</div>}
        </div>
        <form onSubmit={handleSubmit} className="input-form">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isEmailVerified ? "Type your message..." : "Please verify your email first"}
            disabled={isLoading || !isEmailVerified}
            rows="1"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
            }}
          />
          <button type="submit" disabled={isLoading || !isEmailVerified}>Send</button>
        </form>
        <ToolSidebar 
          isOpen={toolSidebarOpen}
          onToggle={() => setToolSidebarOpen(!toolSidebarOpen)}
          enabledTools={enabledTools}
          onToolToggle={handleToolToggle}
          setEnabledTools={setEnabledTools}
        />
      </div>
    </div>
  );
}

export default Agent;