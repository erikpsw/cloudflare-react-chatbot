/**
 * 工具配置文件
 * 这个文件定义了所有可用工具的配置信息
 * 可以轻松地启用/禁用工具或添加新工具
 */

export const toolConfig = {
  // 工具开关 - 可以用来启用/禁用特定工具
  enabled: {
    get_weather: true,
    get_coolest_cities: true,
    get_current_time: true,
    calculate: true,
    search_web: true,
    generate_random_number: true
  },

  // 工具分类
  categories: {
    weather: ['get_weather'],
    utility: ['get_current_time', 'calculate', 'generate_random_number'],
    information: ['get_coolest_cities', 'search_web']
  },

  // 工具优先级（用于排序）
  priority: {
    get_current_time: 1,
    calculate: 2,
    get_weather: 3,
    get_coolest_cities: 4,
    search_web: 5,
    generate_random_number: 6
  },

  // 工具使用限制（可以用于限制调用频率等）
  limits: {
    get_weather: { maxCallsPerMinute: 10 },
    search_web: { maxCallsPerMinute: 5 },
    calculate: { maxCallsPerMinute: 20 },
    get_current_time: { maxCallsPerMinute: 30 },
    get_coolest_cities: { maxCallsPerMinute: 10 },
    generate_random_number: { maxCallsPerMinute: 15 }
  },

  // 工具显示名称（用于UI显示）
  displayNames: {
    get_weather: '🌤️ 天气查询',
    get_coolest_cities: '🏙️ 热门城市',
    get_current_time: '⏰ 当前时间',
    calculate: '🧮 计算器',
    search_web: '🔍 网页搜索',
    generate_random_number: '🎲 随机数生成'
  },

  // 工具图标
  icons: {
    get_weather: '🌤️',
    get_coolest_cities: '🏙️',
    get_current_time: '⏰',
    calculate: '🧮',
    search_web: '🔍',
    generate_random_number: '🎲'
  }
};

/**
 * 获取启用的工具列表
 * 注意：这个函数现在主要用于初始化，实际的工具状态由 toolManager 管理
 */
export function getEnabledTools() {
  return Object.keys(toolConfig.enabled).filter(tool => toolConfig.enabled[tool]);
}

/**
 * 检查工具是否启用
 */
export function isToolEnabled(toolName) {
  return toolConfig.enabled[toolName] === true;
}

/**
 * 按优先级排序工具
 */
export function sortToolsByPriority(tools) {
  return tools.sort((a, b) => {
    const priorityA = toolConfig.priority[a] || 999;
    const priorityB = toolConfig.priority[b] || 999;
    return priorityA - priorityB;
  });
}

/**
 * 获取工具的显示信息
 */
export function getToolDisplayInfo(toolName) {
  return {
    name: toolName,
    displayName: toolConfig.displayNames[toolName] || toolName,
    icon: toolConfig.icons[toolName] || '🔧',
    enabled: isToolEnabled(toolName),
    category: Object.keys(toolConfig.categories).find(cat => 
      toolConfig.categories[cat].includes(toolName)
    ) || 'other'
  };
}
