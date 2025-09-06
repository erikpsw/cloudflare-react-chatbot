import React, { useState, useEffect } from 'react';
import { toolManager } from '../../utils/toolManager.js';
import { mcpToolManager } from '../../utils/mcpToolManager.js';
import { getToolDisplayInfo, isToolEnabled } from '../../utils/toolConfig.js';
import { CookieManager } from '../../utils/cookieManager.js';
import '../../styles/Agent/ToolSidebar.css';

const ToolSidebar = ({ isOpen, onToggle, enabledTools, onToolToggle, setEnabledTools }) => {
  const [tools, setTools] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [mcpEnabled, setMcpEnabled] = useState(false);
  const [mcpStatus, setMcpStatus] = useState({ isConnected: false, toolCount: 0 });
  const [isConnecting, setIsConnecting] = useState(false);
  const [mcpServerUrl, setMcpServerUrl] = useState('https://mcpstore.co/mcp/504bd4a45506320f89366b3a');
  const [mcpServerName, setMcpServerName] = useState('Web Search');
  const [savedMcpServers, setSavedMcpServers] = useState([]);
  const [alert, setAlert] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Function to show alert messages
  const showAlert = (type, message) => {
    setAlert({ type, message });
    // Auto close after 5 seconds
    setTimeout(() => setAlert(null), 5000);
  };

  // Function to show confirmation dialog
  const showConfirm = (message, onConfirm) => {
    setConfirmDialog({ message, onConfirm });
  };

  useEffect(() => {
    // Load saved MCP server configuration
    const loadMcpConfig = () => {
      try {
        // Get saved MCP server list
        const savedServers = CookieManager.getCookie('er-tech-mcp-servers', []);
        setSavedMcpServers(savedServers);
        
        // Get current connected server URL
        const currentServerUrl = CookieManager.getCookie('er-tech-current-mcp-url', '');
        if (currentServerUrl) {
          setMcpServerUrl(currentServerUrl);
          // Find corresponding server name
          const currentServer = savedServers.find(server => server.url === currentServerUrl);
          if (currentServer) {
            setMcpServerName(currentServer.name);
          }
        }
      } catch (error) {
        console.error('Failed to load MCP configuration:', error);
      }
    };
    
    loadMcpConfig();
    
    // Get all tool information, simplify categorization logic
    const allTools = toolManager.getAllTools().map(tool => {
      const toolDisplayInfo = getToolDisplayInfo(tool.name);
      
      return {
        ...tool,
        ...toolDisplayInfo,
        enabled: enabledTools ? enabledTools.includes(tool.name) : isToolEnabled(tool.name),
        displayName: tool.displayName || toolDisplayInfo.displayName || tool.name,
        icon: tool.icon || toolDisplayInfo.icon || '🔧'
      };
    });
    setTools(allTools);
    
    // Update MCP status
    const stats = toolManager.getToolStats();
    setMcpEnabled(stats.mcp?.isEnabled || false);
    setMcpStatus(stats.mcp?.status || { isConnected: false, toolCount: 0 });
  }, [enabledTools]);

  // Filter tools - simplify logic, keep only search function
  const filteredTools = tools.filter(tool => {
    const matchesSearch = tool.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tool.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tool.displayName.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  // Get tool statistics - simplify statistics
  const toolStats = {
    total: tools.length,
    enabled: tools.filter(tool => tool.enabled).length
  };

  const handleToolToggle = (toolName) => {
    if (onToolToggle) {
      onToolToggle(toolName);
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // MCP server address change handler
  const handleMcpUrlChange = (e) => {
    setMcpServerUrl(e.target.value);
  };

  // MCP server name change handler
  const handleMcpNameChange = (e) => {
    setMcpServerName(e.target.value);
  };

  // Save MCP server configuration
  const saveMcpServer = () => {
    if (!mcpServerName.trim() || !mcpServerUrl.trim()) {
      showAlert('error', 'Please enter server name and address');
      return false;
    }

    const newServer = {
      name: mcpServerName.trim(),
      url: mcpServerUrl.trim(),
      createdAt: new Date().toISOString()
    };

    // Get existing server list
    const existingServers = CookieManager.getCookie('er-tech-mcp-servers', []);
    
    // Check if server with same name or URL already exists
    const existingIndex = existingServers.findIndex(server => 
      server.name === newServer.name || server.url === newServer.url
    );

    if (existingIndex >= 0) {
      // Update existing server
      existingServers[existingIndex] = newServer;
    } else {
      // Add new server
      existingServers.push(newServer);
    }

    // Save to cookie
    CookieManager.setCookie('er-tech-mcp-servers', existingServers, 365); // Save for one year
    CookieManager.setCookie('er-tech-current-mcp-url', newServer.url, 365);
    
    setSavedMcpServers(existingServers);
    return true;
  };

  // Select saved MCP server
  const selectSavedServer = (server) => {
    setMcpServerName(server.name);
    setMcpServerUrl(server.url);
    CookieManager.setCookie('er-tech-current-mcp-url', server.url, 365);
  };

  // Delete saved MCP server
  const deleteSavedServer = (serverToDelete) => {
    showConfirm(`Are you sure you want to delete server "${serverToDelete.name}"?`, () => {
      const updatedServers = savedMcpServers.filter(server => 
        server.name !== serverToDelete.name && server.url !== serverToDelete.url
      );
      CookieManager.setCookie('er-tech-mcp-servers', updatedServers, 365);
      setSavedMcpServers(updatedServers);
      
      // If deleted server is currently selected, clear current configuration
      if (serverToDelete.url === mcpServerUrl) {
        setMcpServerName('');
        setMcpServerUrl('');
        CookieManager.setCookie('er-tech-current-mcp-url', '', 365);
      }
      
      setConfirmDialog(null);
    });
  };

  // Connect to new MCP server
  const handleMcpConnect = async () => {
    if (!mcpServerUrl.trim()) {
      showAlert('error', 'Please enter a valid MCP server address');
      return;
    }

    // Save server configuration first
    if (mcpServerName.trim() && !saveMcpServer()) {
      return;
    }

    setIsConnecting(true);
    try {
      // If already connected, disconnect first
      if (mcpStatus.isConnected) {
        await mcpToolManager.disconnect();
      }

      // Connect to new server
      const success = await mcpToolManager.connect(mcpServerUrl.trim());
      if (success) {
        // Enable MCP functionality (don't reload cache)
        toolManager.mcpEnabled = true;
        CookieManager.setCookie('er-tech-mcp-enabled', true, 30);
        setMcpEnabled(true);
        
        // Save currently connected server URL
        CookieManager.setCookie('er-tech-current-mcp-url', mcpServerUrl.trim(), 365);
        
        // Manually sync tools to toolManager
        await toolManager.syncMCPTools();
        
        // Refresh tool list
        await refreshToolsList();
        
        showAlert('success', 'MCP server connected successfully!');
      } else {
        showAlert('error', 'MCP server connection failed, please check if the address is correct');
      }
    } catch (error) {
      console.error('Failed to connect to MCP server:', error);
      showAlert('error', 'Connection failed: ' + error.message);
    } finally {
      setIsConnecting(false);
    }
  };

  // Helper function to refresh tool list
  const refreshToolsList = async () => {
    const allTools = toolManager.getAllTools().map(tool => {
      const toolDisplayInfo = getToolDisplayInfo(tool.name);
      
      return {
        ...tool,
        ...toolDisplayInfo,
        enabled: enabledTools ? enabledTools.includes(tool.name) : isToolEnabled(tool.name),
        displayName: tool.displayName || toolDisplayInfo.displayName || tool.name,
        icon: tool.icon || toolDisplayInfo.icon || '🔧'
      };
    });
    setTools(allTools);
    
    // Update enabled tools list
    if (setEnabledTools) {
      setEnabledTools(toolManager.getEnabledToolNames());
    }
    
    const stats = toolManager.getToolStats();
    setMcpStatus(stats.mcp?.status || { isConnected: false, toolCount: 0 });
  };

  // MCP functionality handler functions
  const handleMCPToggle = async () => {
    setIsConnecting(true);
    try {
      const newEnabled = !mcpEnabled;
      await toolManager.setMCPEnabled(newEnabled);
      setMcpEnabled(newEnabled);
      
      // Refresh tool list
      await refreshToolsList();
    } catch (error) {
      console.error('Failed to toggle MCP functionality:', error);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleMCPSync = async () => {
    if (!mcpEnabled) return;
    
    setIsConnecting(true);
    try {
      await toolManager.syncMCPTools();
      
      // Refresh tool list and status
      await refreshToolsList();
    } catch (error) {
      console.error('Failed to sync MCP tools:', error);
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className={`tool-sidebar ${isOpen ? 'open' : ''}`}>
      {/* Alert component */}
      {alert && (
        <div className={`alert alert-${alert.type}`}>
          <div className="alert-content">
            <span className="alert-icon">
              {alert.type === 'success' ? '✅' : alert.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <span className="alert-message">{alert.message}</span>
            <button 
              className="alert-close"
              onClick={() => setAlert(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Confirmation dialog */}
      {confirmDialog && (
        <div className="confirm-overlay">
          <div className="confirm-dialog">
            <div className="confirm-header">
              <span className="confirm-icon">⚠️</span>
              <h4>Confirm Action</h4>
            </div>
            <div className="confirm-message">
              {confirmDialog.message}
            </div>
            <div className="confirm-actions">
              <button 
                className="confirm-btn cancel"
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </button>
              <button 
                className="confirm-btn confirm"
                onClick={confirmDialog.onConfirm}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar header */}
      <div className="sidebar-header">
        <div className="header-title">
          <span className="title-icon">🔧</span>
          <h3>Tool Management</h3>
        </div>
        <button 
          className="close-button"
          onClick={onToggle}
          title="Close sidebar"
        >
          ×
        </button>
      </div>

      {/* Tool statistics */}
      <div className="tool-stats">
        <div className="stat-item">
          <span className="stat-number">{toolStats.enabled}</span>
          <span className="stat-label">Enabled</span>
        </div>
        <div className="stat-divider">/</div>
        <div className="stat-item">
          <span className="stat-number">{toolStats.total}</span>
          <span className="stat-label">Total Tools</span>
        </div>
      </div>

      {/* Tools container */}
      <div className="tools-container">
        {/* Search box - moved inside scroll container but kept fixed */}
        <div className="search-container">
          <div className="search-input-wrapper">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Search tools..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="search-input"
            />
            {searchTerm && (
              <button 
                className="clear-search"
                onClick={() => setSearchTerm('')}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Scrollable content area */}
        <div className="scrollable-content">
          {/* MCP control section */}
          <div className="mcp-control-section">
            {/* MCP server connection configuration */}
            <div className="mcp-server-config">
              {/* Saved servers list */}
              {savedMcpServers.length > 0 && (
                <div className="saved-servers">
                  <label className="server-label">Saved servers:</label>
                  <div className="saved-servers-list">
                    {savedMcpServers.map((server, index) => (
                      <div key={index} className={`saved-server-item ${server.url === mcpServerUrl ? 'active' : ''}`}>
                        <div className="server-info" onClick={() => selectSavedServer(server)}>
                          <span className="server-name">{server.name}</span>
                          <span className="server-url">{server.url}</span>
                        </div>
                        <button
                          className="delete-server-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSavedServer(server);
                          }}
                          title="Delete server"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Server configuration input */}
              <div className="server-input-group">
                <label className="server-label">Server name:</label>
                <input
                  type="text"
                  className="server-input"
                  placeholder="e.g.: Composio MCP Server"
                  value={mcpServerName}
                  onChange={handleMcpNameChange}
                  disabled={isConnecting}
                />
              </div>
              
              <div className="server-input-group">
                <label className="server-label">MCP server address:</label>
                <div className="server-input-wrapper">
                  <input
                    type="url"
                    className="server-input"
                    placeholder="https://mcp.example.com/server"
                    value={mcpServerUrl}
                    onChange={handleMcpUrlChange}
                    disabled={isConnecting}
                  />
                  <button
                    className="connect-btn"
                    onClick={handleMcpConnect}
                    disabled={isConnecting || !mcpServerUrl.trim()}
                    title="Connect to MCP server"
                  >
                    {isConnecting ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spinning">
                        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                        <path d="M21 3v5h-5"/>
                        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                        <path d="M3 21v-5h5"/>
                      </svg>
                    ) : (
                      'Connect'
                    )}
                  </button>
                </div>
              </div>
            </div>

            {mcpEnabled && mcpStatus.toolCount > 0 && (
              <div className="mcp-info">
                <span className="mcp-tool-count">{mcpStatus.toolCount} MCP tools available</span>
              </div>
            )}
          </div>

          {/* Tool list */}
          <div className="tools-list">            {filteredTools.length === 0 ? (
              <div className="no-tools">
                <span className="no-tools-icon">🔍</span>
                <p>No matching tools found</p>
              </div>
            ) : (
              filteredTools.map(tool => (
                <ToolItem
                  key={tool.name}
                  tool={tool}
                  onToggle={handleToolToggle}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom actions */}
      <div className="sidebar-footer">
        <div className="bulk-actions">
          <button 
            className="bulk-action-btn enable-all"
            onClick={() => {
              toolManager.enableAllTools();
              // Update local state
              const allToolNames = tools.map(tool => tool.name);
              setEnabledTools ? setEnabledTools(allToolNames) : allToolNames.forEach(tool => {
                if (!enabledTools.includes(tool)) handleToolToggle(tool);
              });
            }}
            title="Enable all tools"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 6L9 17L4 12"/>
            </svg>
            Enable All
          </button>
          <button 
            className="bulk-action-btn disable-all"
            onClick={() => {
              toolManager.disableAllTools();
              // Update local state
              setEnabledTools ? setEnabledTools([]) : enabledTools.forEach(tool => handleToolToggle(tool));
            }}
            title="Disable all tools"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            Disable All
          </button>
        </div>
        <div className="reset-actions">
          <button 
            className="reset-btn"
            onClick={() => {
              showConfirm('Are you sure you want to reset all tool settings? This will enable all tools.', () => {
                toolManager.resetToolStates();
                // Update local state
                const allToolNames = tools.map(tool => tool.name);
                if (setEnabledTools) {
                  setEnabledTools(allToolNames);
                } else {
                  // If no direct state setter, trigger page refresh
                  window.location.reload();
                }
                setConfirmDialog(null);
              });
            }}
            title="Reset tool settings"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
              <path d="M21 3v5h-5"/>
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
              <path d="M3 21v-5h5"/>
            </svg>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

// Tool item component
const ToolItem = ({ tool, onToggle }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`tool-item ${tool.enabled ? 'enabled' : 'disabled'} ${tool.source === 'mcp' ? 'mcp-tool' : ''}`}>
      <div className="tool-header" onClick={() => setExpanded(!expanded)}>
        <div className="tool-info">
          <span className="tool-icon">{tool.icon}</span>
          <div className="tool-details">
            <h4 className="tool-name">{tool.displayName}</h4>
            <p className="tool-description">{tool.description}</p>
          </div>
        </div>
        <div className="tool-controls">
          <button 
            className={`toggle-btn ${tool.enabled ? 'enabled' : 'disabled'}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(tool.name);
            }}
            title={tool.enabled ? 'Disable tool' : 'Enable tool'}
          >
            <div className="toggle-slider"></div>
          </button>
          <button 
            className={`expand-btn ${expanded ? 'expanded' : ''}`}
            title="View details"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6,9 12,15 18,9"/>
            </svg>
          </button>
        </div>
      </div>
      
      {expanded && (
        <div className="tool-details-expanded">
          <div className="tool-meta">
            <div className="meta-item">
              <span className="meta-label">Name:</span>
              <code className="meta-value">{tool.name}</code>
            </div>
            <div className="meta-item">
              <span className="meta-label">Source:</span>
              <span className={`meta-value source-tag ${tool.source || 'local'}`}>
                {tool.source === 'mcp' ? '🔗 MCP' : '📦 Local'}
              </span>
            </div>
          </div>
          
          {tool.schema && (
            <div className="tool-schema">
              <h5>Parameter Description:</h5>
              <div className="schema-content">
                {Object.entries(tool.schema.properties || {}).map(([key, prop]) => (
                  <div key={key} className="param-item">
                    <span className="param-name">{key}</span>
                    <span className="param-type">({prop.type})</span>
                    {tool.schema.required?.includes(key) && (
                      <span className="param-required">Required</span>
                    )}
                    <p className="param-description">{prop.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ToolSidebar;
