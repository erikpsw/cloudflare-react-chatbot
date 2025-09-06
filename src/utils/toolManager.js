import { tools, utilityTools } from './tools.js';
import { CookieManager, COOKIE_NAMES } from './cookieManager.js';
import { mcpToolManager } from './mcpToolManager.js';

/**
 * Tool Manager - 用于管理和组织所有工具（本地工具 + MCP 工具）
 */
export class ToolManager {
  constructor() {
    this.tools = tools;
    this.toolMap = Object.fromEntries(tools.map(tool => [tool.name, tool]));
    this.enabledTools = new Set(); // 存储启用的工具名称
    this.mcpEnabled = false; // MCP 功能是否启用
    
    // 从 cookie 加载工具状态，如果没有则默认启用所有工具
    this.loadToolStatesFromCookie();
    
    // 尝试加载 MCP 工具
    this.initializeMCPTools();
  }

  /**
   * 从 cookie 加载工具状态
   */
  loadToolStatesFromCookie() {
    try {
      const savedEnabledTools = CookieManager.getCookie(COOKIE_NAMES.ENABLED_TOOLS);
      
      if (savedEnabledTools && Array.isArray(savedEnabledTools)) {
        // 验证保存的工具名称是否仍然有效
        const validTools = savedEnabledTools.filter(toolName => this.toolMap[toolName]);
        this.enabledTools = new Set(validTools);
        console.log('Loaded tool states from cookie:', validTools);
      } else {
        // 如果没有保存的状态，默认启用所有工具
        this.tools.forEach(tool => this.enabledTools.add(tool.name));
        this.saveToolStatesToCookie();
        console.log('No saved tool states found, enabling all tools by default');
      }
    } catch (error) {
      console.error('Error loading tool states from cookie:', error);
      // 出错时默认启用所有工具
      this.tools.forEach(tool => this.enabledTools.add(tool.name));
    }
  }

  /**
   * 保存工具状态到 cookie
   */
  saveToolStatesToCookie() {
    try {
      const enabledToolsArray = Array.from(this.enabledTools);
      const success = CookieManager.setCookie(COOKIE_NAMES.ENABLED_TOOLS, enabledToolsArray, 90); // 保存 90 天
      
      if (success) {
        console.log('Tool states saved to cookie:', enabledToolsArray);
      } else {
        console.error('Failed to save tool states to cookie');
      }
      
      return success;
    } catch (error) {
      console.error('Error saving tool states to cookie:', error);
      return false;
    }
  }

  /**
   * 重置工具状态到默认值
   */
  resetToolStates() {
    try {
      // 启用所有工具
      this.enabledTools.clear();
      this.tools.forEach(tool => this.enabledTools.add(tool.name));
      
      // 保存到 cookie
      this.saveToolStatesToCookie();
      
      console.log('Tool states reset to default (all enabled)');
      return true;
    } catch (error) {
      console.error('Error resetting tool states:', error);
      return false;
    }
  }

  /**
   * 获取所有工具
   */
  getAllTools() {
    return this.tools;
  }

  /**
   * 获取已启用的工具
   */
  getEnabledTools() {
    return this.tools.filter(tool => this.enabledTools.has(tool.name));
  }

  /**
   * 获取已启用工具的名称列表
   */
  getEnabledToolNames() {
    return Array.from(this.enabledTools);
  }

  /**
   * 检查工具是否已启用
   */
  isToolEnabled(name) {
    return this.enabledTools.has(name);
  }

  /**
   * 获取本地工具
   */
  getLocalTools() {
    return this.tools.filter(tool => tool.source !== 'mcp');
  }

  /**
   * 获取 MCP 工具
   */
  getMCPTools() {
    return this.tools.filter(tool => tool.source === 'mcp');
  }

  /**
   * 获取工具统计信息
   */
  getToolStats() {
    const localTools = this.getLocalTools();
    const mcpTools = this.getMCPTools();
    const enabledLocal = localTools.filter(tool => this.enabledTools.has(tool.name));
    const enabledMCP = mcpTools.filter(tool => this.enabledTools.has(tool.name));
    
    // 安全获取 MCP 状态
    let mcpStatus;
    try {
      mcpStatus = mcpToolManager.getStatus();
    } catch (error) {
      mcpStatus = { isConnected: false, toolCount: 0, url: null, lastSyncTime: null };
    }
    
    return {
      total: this.tools.length,
      enabled: this.getEnabledTools().length,
      local: {
        total: localTools.length,
        enabled: enabledLocal.length
      },
      mcp: {
        total: mcpTools.length,
        enabled: enabledMCP.length,
        isEnabled: this.mcpEnabled || false,
        status: mcpStatus
      },
      categories: this.getToolsByCategory()
    };
  }

  /**
   * 根据名称获取工具
   */
  getTool(name) {
    return this.toolMap[name];
  }

  /**
   * 获取工具列表描述
   */
  getToolsDescription() {
    return this.tools.map(tool => ({
      name: tool.name,
      description: tool.description,
      schema: tool.schema
    }));
  }

  /**
   * 按类别获取工具
   */
  /**
   * 按类别获取工具
   */
  getToolsByCategory() {
    const categories = {};
    
    // 为所有工具分类计数
    this.tools.forEach(tool => {
      let category = 'other';
      
      // 如果是 MCP 工具，使用其自带的分类
      if (tool.source === 'mcp') {
        category = tool.category || 'mcp';
      } else {
        // 本地工具根据名称判断分类
        if (weatherTools.some(t => t.name === tool.name)) {
          category = 'weather';
        } else if (utilityTools.some(t => t.name === tool.name)) {
          category = 'utility';
        } else if (informationTools.some(t => t.name === tool.name)) {
          category = 'information';
        }
      }
      
      if (!categories[category]) {
        categories[category] = 0;
      }
      categories[category]++;
    });
    
    return categories;
  }

  /**
   * 检查工具是否存在
   */
  haseTool(name) {
    return name in this.toolMap;
  }

  /**
   * 执行工具
   */
  async executeTool(name, parameters) {
    const tool = this.getTool(name);
    if (!tool) {
      throw new Error(`Tool ${name} not found`);
    }
    
    try {
      // 检查是否是 MCP 工具
      if (tool.source === 'mcp') {
        return await mcpToolManager.callTool(name, parameters);
      } else {
        // 本地工具
        return await tool.invoke(parameters);
      }
    } catch (error) {
      throw new Error(`Error executing tool ${name}: ${error.message}`);
    }
  }

  /**
   * 启用工具
   */
  enableTool(name) {
    if (this.toolMap[name]) {
      this.enabledTools.add(name);
      this.saveToolStatesToCookie(); // 自动保存到 cookie
      console.log(`Tool ${name} enabled`);
      return true;
    }
    console.warn(`Tool ${name} not found`);
    return false;
  }

  /**
   * 禁用工具
   */
  disableTool(name) {
    if (this.toolMap[name]) {
      this.enabledTools.delete(name);
      this.saveToolStatesToCookie(); // 自动保存到 cookie
      console.log(`Tool ${name} disabled`);
      return true;
    }
    console.warn(`Tool ${name} not found`);
    return false;
  }

  /**
   * 设置工具启用状态
   */
  setToolEnabled(name, enabled) {
    if (enabled) {
      return this.enableTool(name);
    } else {
      return this.disableTool(name);
    }
  }

  /**
   * 批量启用工具
   */
  enableTools(toolNames) {
    let successCount = 0;
    for (const toolName of toolNames) {
      if (this.toolMap[toolName]) {
        this.enabledTools.add(toolName);
        successCount++;
      }
    }
    
    if (successCount > 0) {
      this.saveToolStatesToCookie();
      console.log(`Enabled ${successCount} tools:`, toolNames.filter(name => this.toolMap[name]));
    }
    
    return successCount;
  }

  /**
   * 批量禁用工具
   */
  disableTools(toolNames) {
    let successCount = 0;
    for (const toolName of toolNames) {
      if (this.toolMap[toolName] && this.enabledTools.has(toolName)) {
        this.enabledTools.delete(toolName);
        successCount++;
      }
    }
    
    if (successCount > 0) {
      this.saveToolStatesToCookie();
      console.log(`Disabled ${successCount} tools:`, toolNames.filter(name => this.toolMap[name]));
    }
    
    return successCount;
  }

  /**
   * 启用所有工具
   */
  enableAllTools() {
    const allToolNames = this.tools.map(tool => tool.name);
    return this.enableTools(allToolNames);
  }

  /**
   * 禁用所有工具
   */
  disableAllTools() {
    const enabledToolNames = Array.from(this.enabledTools);
    return this.disableTools(enabledToolNames);
  }

  /**
   * 获取工具使用统计（可以扩展用于监控）
   */
  getToolStats() {
    return {
      totalTools: this.tools.length,
      categories: {
        // weather: weatherTools.length,
        utility: utilityTools.length,
        // information: informationTools.length
      }
    };
  }

  /**
   * 初始化 MCP 工具
   */
  async initializeMCPTools() {
    try {
      // 检查是否启用了 MCP
      const mcpConfig = CookieManager.getCookie('er-tech-mcp-enabled', false);
      this.mcpEnabled = mcpConfig;
      
      if (this.mcpEnabled) {
        console.log('🔄 初始化 MCP 工具...');
        
        // 尝试从 cookie 加载已缓存的 MCP 工具
        const cachedTools = mcpToolManager.loadToolsFromCookie();
        if (cachedTools.length > 0) {
          this.mergeMCPTools(cachedTools);
          console.log(`📚 从缓存加载了 ${cachedTools.length} 个 MCP 工具`);
        }
        
        // 不在初始化时自动连接 - 等待用户手动连接
        console.log('ℹ️ MCP 工具已加载缓存，等待手动连接到服务器');
      }
    } catch (error) {
      console.error('初始化 MCP 工具失败:', error);
    }
  }

  /**
   * 异步同步 MCP 工具
   */
  async syncMCPToolsAsync() {
    try {
      // 只在已经连接的情况下同步，不自动连接
      if (mcpToolManager.isConnected) {
        const mcpTools = await mcpToolManager.syncTools();
        this.mergeMCPTools(mcpTools);
        console.log(`🔄 同步了 ${mcpTools.length} 个 MCP 工具`);
      } else {
        console.log('ℹ️ MCP 服务器未连接，跳过自动同步');
      }
    } catch (error) {
      console.log('ℹ️ MCP 工具同步失败，将使用缓存的工具:', error.message);
    }
  }

  /**
   * 合并 MCP 工具到本地工具列表
   */
  mergeMCPTools(mcpTools) {
    mcpTools.forEach(tool => {
      // 为 MCP 工具添加标识和适配本地工具格式
      const adaptedTool = {
        name: tool.name,
        description: tool.description || tool.displayName || tool.name,
        schema: tool.inputSchema || { properties: {}, required: [] },
        source: 'mcp',
        category: tool.category,
        displayName: tool.displayName,
        icon: tool.icon,
        // 适配调用接口
        invoke: async (parameters) => {
          return await mcpToolManager.callTool(tool.name, parameters);
        }
      };
      
      // 添加到工具映射
      this.toolMap[tool.name] = adaptedTool;
      
      // 如果是新工具且 MCP 启用，默认启用它
      if (this.mcpEnabled && !this.enabledTools.has(tool.name)) {
        this.enabledTools.add(tool.name);
      }
    });
    
    // 更新 tools 数组
    this.tools = Object.values(this.toolMap);
    
    // 保存状态
    this.saveToolStatesToCookie();
  }

  /**
   * 启用/禁用 MCP 功能
   * @param {boolean} enabled - 是否启用
   * @param {boolean} loadFromCache - 是否从缓存加载工具（默认 true）
   */
  async setMCPEnabled(enabled, loadFromCache = true) {
    this.mcpEnabled = enabled;
    CookieManager.setCookie('er-tech-mcp-enabled', enabled, 30);
    
    if (enabled) {
      console.log('🔌 启用 MCP 功能');
      // 只有在需要时才从缓存加载工具
      if (loadFromCache) {
        const cachedTools = mcpToolManager.loadToolsFromCookie();
        if (cachedTools.length > 0) {
          this.mergeMCPTools(cachedTools);
          console.log(`📚 从缓存加载了 ${cachedTools.length} 个 MCP 工具`);
        }
        console.log('ℹ️ 请手动连接到 MCP 服务器以获取最新工具');
      }
    } else {
      console.log('🔌 禁用 MCP 功能');
      // 从工具列表中移除 MCP 工具
      this.removeMCPTools();
    }
  }

  /**
   * 移除 MCP 工具
   */
  removeMCPTools() {
    const mcpToolNames = Object.keys(this.toolMap).filter(name => 
      this.toolMap[name].source === 'mcp'
    );
    
    mcpToolNames.forEach(name => {
      delete this.toolMap[name];
      this.enabledTools.delete(name);
    });
    
    this.tools = Object.values(this.toolMap);
    this.saveToolStatesToCookie();
    
    console.log(`🗑️ 移除了 ${mcpToolNames.length} 个 MCP 工具`);
  }

  /**
   * 手动同步 MCP 工具
   */
  async syncMCPTools() {
    if (!this.mcpEnabled) {
      throw new Error('MCP 功能未启用');
    }
    
    try {
      const mcpTools = await mcpToolManager.syncTools();
      this.mergeMCPTools(mcpTools);
      return mcpTools;
    } catch (error) {
      console.error('同步 MCP 工具失败:', error);
      throw error;
    }
  }

  /**
   * 手动连接并同步 MCP 工具
   */
  async connectAndSyncMCPTools() {
    try {
      if (await mcpToolManager.connect()) {
        const mcpTools = await mcpToolManager.syncTools();
        this.mergeMCPTools(mcpTools);
        console.log(`🔄 手动同步了 ${mcpTools.length} 个 MCP 工具`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('手动 MCP 工具同步失败:', error);
      return false;
    }
  }
}

// 创建默认实例
export const toolManager = new ToolManager();

// 导出工具相关的所有内容
export { tools, utilityTools };
