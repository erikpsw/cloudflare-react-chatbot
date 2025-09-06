/**
 * MCP 工具管理器 - 通过代理与 Model Context Protocol 服务器通信
 */
import { CookieManager, COOKIE_NAMES } from './cookieManager.js';

export class MCPToolManager {
  constructor() {
    this.isConnected = false;
    this.mcpTools = new Map(); // 存储 MCP 工具
    this.targetMcpUrl = null; // 目标 MCP 服务器 URL
    this.lastSyncTime = null;
    
    // 从 cookie 加载配置
    this.loadConfigFromCookie();
  }

  /**
   * 从 cookie 加载 MCP 配置
   */
  loadConfigFromCookie() {
    try {
      const mcpConfig = CookieManager.getCookie('er-tech-mcp-config');
      if (mcpConfig) {
        this.targetMcpUrl = mcpConfig.url;
        console.log('🔗 MCP 服务器 URL 已从 cookie 加载:', this.targetMcpUrl);
      }
    } catch (error) {
      console.error('加载 MCP 配置失败:', error);
    }
  }

  /**
   * 保存 MCP 配置到 cookie
   */
  saveConfigToCookie() {
    try {
      const config = {
        url: this.targetMcpUrl,
        lastSyncTime: this.lastSyncTime
      };
      CookieManager.setCookie('er-tech-mcp-config', config, 30);
      console.log('📝 MCP 服务器 URL 已保存到 cookie');
    } catch (error) {
      console.error('保存 MCP 配置失败:', error);
    }
  }

  /**
   * 连接到 MCP 服务器
   * @param {string} url - MCP 服务器 URL (必需)
   * @returns {Promise<boolean>} 连接是否成功
   */
  async connect(url = null) {
    try {
      if (url) {
        this.targetMcpUrl = url;
      } else if (!this.targetMcpUrl) {
        throw new Error('必须提供 MCP 服务器 URL 或已保存连接配置');
      }
      
      // 测试连接通过代理调用 listTools
      const proxyUrl = this.buildProxyUrl();
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'listTools'
        })
      });
      
      if (!response.ok) {
        throw new Error(`连接失败: ${response.status} ${response.statusText}`);
      }
      
      this.isConnected = true;
      this.lastSyncTime = new Date().toISOString();
      
      // 保存配置
      this.saveConfigToCookie();
      
      console.log('✅ MCP 服务器连接成功!');
      
      // 清理旧的工具缓存，确保获取最新工具
      this.mcpTools.clear();
      
      // 自动同步工具
      await this.syncTools();
      
      return true;
    } catch (error) {
      console.error('❌ MCP 服务器连接失败:', error);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * 构建代理 URL
   * @returns {string} 代理 URL
   */
  buildProxyUrl() {
    const baseUrl = window.location.origin;
    const encodedTarget = encodeURIComponent(this.targetMcpUrl);
    return `${baseUrl}/api/mcp-proxy?target=${encodedTarget}`;
  }

  /**
   * 连接到自定义 MCP 服务器
   * @param {string} mcpServerUrl - 完整的 MCP 服务器 URL
   * @returns {Promise<boolean>} 连接是否成功
   */
  async connectToCustomServer(mcpServerUrl) {
    return await this.connect(mcpServerUrl);
  }

  /**
   * 断开 MCP 服务器连接
   */
  async disconnect() {
    try {
      this.isConnected = false;
      console.log('🔌 已断开 MCP 服务器连接');
    } catch (error) {
      console.error('断开连接时出错:', error);
    }
  }

  /**
   * 同步 MCP 工具列表
   * @returns {Promise<Array>} 工具列表
   */
  async syncTools() {
    if (!this.isConnected) {
      throw new Error('MCP 服务器未连接');
    }

    try {
      console.log('🔄 同步 MCP 工具列表...');
      
      // 清理旧的工具缓存
      this.mcpTools.clear();
      
      const proxyUrl = this.buildProxyUrl();
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'listTools'
        })
      });
      
      if (!response.ok) {
        throw new Error(`同步工具失败: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      const tools = result?.tools || result || [];
      
      console.log(`📊 发现 ${tools.length} 个 MCP 工具`);
      
      // 存储工具信息（每次都重新构建，不使用缓存）
      tools.forEach(tool => {
        this.mcpTools.set(tool.name, {
          ...tool,
          source: 'mcp',
          category: this.categorizeToolByName(tool.name),
          displayName: this.formatToolDisplayName(tool.name),
          icon: this.getToolIcon(tool.name)
        });
      });

      // 不再保存工具列表到 cookie，只保存服务器 URL
      // this.saveToolsToCookie();
      
      console.log('✅ MCP 工具同步完成');
      return Array.from(this.mcpTools.values());
    } catch (error) {
      console.error('❌ 同步 MCP 工具失败:', error);
      throw error;
    }
  }

  /**
   * 根据工具名称分类
   */
  categorizeToolByName(toolName) {
    const name = toolName.toLowerCase();
    if (name.includes('github')) return 'github';
    if (name.includes('composio')) return 'composio';
    if (name.includes('search')) return 'search';
    if (name.includes('file') || name.includes('read') || name.includes('write')) return 'file';
    return 'mcp';
  }

  /**
   * 格式化工具显示名称
   */
  formatToolDisplayName(toolName) {
    // 将 GITHUB_SEARCH_CODE 转换为 "GitHub Search Code"
    return toolName
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * 获取工具图标
   */
  getToolIcon(toolName) {
    const name = toolName.toLowerCase();
    if (name.includes('github')) return '🐙';
    if (name.includes('search')) return '🔍';
    if (name.includes('file')) return '📁';
    if (name.includes('composio')) return '🔗';
    if (name.includes('connection')) return '🔌';
    return '🛠️';
  }

  /**
   * 保存工具列表到 cookie
   */
  saveToolsToCookie() {
    // 不再保存工具到 cookie，只保存服务器 URL
    // try {
    //   const toolsData = Array.from(this.mcpTools.values());
    //   CookieManager.setCookie('er-tech-mcp-tools', toolsData, 7); // 保存 7 天
    // } catch (error) {
    //   console.error('保存 MCP 工具到 cookie 失败:', error);
    // }
  }

  /**
   * 从 cookie 加载工具列表
   */
  loadToolsFromCookie() {
    // 不再从 cookie 加载工具，每次都重新获取
    // try {
    //   const toolsData = CookieManager.getCookie('er-tech-mcp-tools', []);
    //   if (toolsData && Array.isArray(toolsData)) {
    //     this.mcpTools.clear();
    //     toolsData.forEach(tool => {
    //       this.mcpTools.set(tool.name, tool);
    //     });
    //     console.log(`📚 从 cookie 加载了 ${toolsData.length} 个 MCP 工具`);
    //     return toolsData;
    //   }
    //   return [];
    // } catch (error) {
    //   console.error('从 cookie 加载 MCP 工具失败:', error);
    //   return [];
    // }
    return [];
  }

  /**
   * 调用 MCP 工具
   * @param {string} toolName - 工具名称
   * @param {Object} arguments - 工具参数
   * @returns {Promise<any>} 工具执行结果
   */
  async callTool(toolName, toolArguments = {}) {
    if (!this.isConnected) {
      throw new Error('MCP 服务器未连接');
    }

    if (!this.mcpTools.has(toolName)) {
      throw new Error(`工具 ${toolName} 不存在`);
    }

    try {
      console.log(`🔧 调用 MCP 工具: ${toolName}`, toolArguments);
      
      const proxyUrl = this.buildProxyUrl();
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'callTool',
          toolName: toolName,
          arguments: toolArguments
        })
      });
      
      if (!response.ok) {
        throw new Error(`工具调用失败: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();

      console.log(`✅ 工具 ${toolName} 执行成功`);
      
      // 解析结果
      return this.parseToolResult(result);
    } catch (error) {
      console.error(`❌ 工具 ${toolName} 执行失败:`, error);
      throw error;
    }
  }

  /**
   * 解析工具执行结果
   */
  parseToolResult(result) {
    try {
      if (result.content && Array.isArray(result.content)) {
        const content = result.content[0];
        if (content.type === 'text') {
          try {
            // 尝试解析 JSON
            const parsed = JSON.parse(content.text);
            return parsed.successful ? parsed.data : parsed;
          } catch {
            // 如果不是 JSON，返回原始文本
            return content.text;
          }
        }
      }
      return result;
    } catch (error) {
      console.error('解析工具结果失败:', error);
      return result;
    }
  }

  /**
   * 获取所有 MCP 工具
   * @returns {Array} MCP 工具列表
   */
  getAllMCPTools() {
    return Array.from(this.mcpTools.values());
  }

  /**
   * 获取工具详情
   * @param {string} toolName - 工具名称
   * @returns {Object|null} 工具详情
   */
  getToolDetails(toolName) {
    return this.mcpTools.get(toolName) || null;
  }

  /**
   * 按分类获取工具
   * @returns {Object} 按分类分组的工具
   */
  getToolsByCategory() {
    const categories = {};
    for (const tool of this.mcpTools.values()) {
      const category = tool.category || 'other';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(tool);
    }
    return categories;
  }

  /**
   * 搜索工具
   * @param {string} query - 搜索关键词
   * @returns {Array} 匹配的工具列表
   */
  searchTools(query) {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.mcpTools.values()).filter(tool => 
      tool.name.toLowerCase().includes(lowerQuery) ||
      tool.displayName.toLowerCase().includes(lowerQuery) ||
      (tool.description && tool.description.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * 获取连接状态
   * @returns {Object} 连接状态信息
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      url: this.targetMcpUrl,
      toolCount: this.mcpTools.size,
      lastSyncTime: this.lastSyncTime
    };
  }

  /**
   * 测试连接和基本功能
   */
  async testConnection() {
    try {
      if (!this.isConnected) {
        throw new Error('MCP 服务器未连接，请先手动连接');
      }
      
      const tools = await this.syncTools();
      console.log('🧪 MCP 连接测试成功');
      console.log(`📊 可用工具: ${tools.length} 个`);
      
      // 测试一个简单的工具调用（如果有的话）
      const testTools = tools.filter(t => t.name.includes('CHECK') || t.name.includes('LIST'));
      if (testTools.length > 0) {
        const testTool = testTools[0];
        console.log(`🔧 测试工具: ${testTool.name}`);
        try {
          await this.callTool(testTool.name, {});
          console.log('✅ 工具调用测试成功');
        } catch (error) {
          console.log('ℹ️ 工具调用测试:', error.message);
        }
      }
      
      return true;
    } catch (error) {
      console.error('❌ MCP 连接测试失败:', error);
      return false;
    }
  }

  /**
   * 清理工具缓存
   */
  clearToolsCache() {
    this.mcpTools.clear();
    console.log('🧹 已清理 MCP 工具缓存');
  }

  /**
   * 清理所有缓存（包括服务器 URL）
   */
  clearAllCache() {
    this.mcpTools.clear();
    this.targetMcpUrl = null;
    this.isConnected = false;
    this.lastSyncTime = null;
    
    // 清理 cookie
    try {
      CookieManager.removeCookie('er-tech-mcp-config');
      console.log('🧹 已清理所有 MCP 缓存');
    } catch (error) {
      console.error('清理缓存失败:', error);
    }
  }
}

// 创建默认实例
export const mcpToolManager = new MCPToolManager();

// 工具类别映射
export const MCP_TOOL_CATEGORIES = {
  'github': '🐙 GitHub',
  'composio': '🔗 Composio',
  'search': '🔍 搜索',
  'file': '📁 文件',
  'mcp': '🛠️ MCP'
};

export default MCPToolManager;
