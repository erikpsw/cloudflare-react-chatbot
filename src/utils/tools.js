import { tool } from '@langchain/core/tools';
import Bing from './bing.js';

// Weather tool
export const getWeather = tool(
  async ({ location }) => {
    if (location.toLowerCase().includes('sf') || location.toLowerCase().includes('san francisco')) {
      return "It's currently 60 degrees and foggy.";
    } else {
      return "It's currently 90 degrees and sunny.";
    }
  },
  {
    name: 'get_weather',
    description: 'Get the current weather for a location.',
    schema: {
      type: 'object',
      properties: {
        location: {
          type: 'string',
          description: 'The location to get weather for'
        }
      },
      required: ['location']
    }
  }
);

// Coolest cities tool
export const getCoolestCities = tool(
  async () => {
    return "New York City, San Francisco";
  },
  {
    name: 'get_coolest_cities',
    description: 'Get a list of the coolest cities.',
    schema: {
      type: 'object',
      properties: {},
      required: []
    }
  }
);

// Current time tool
export const getCurrentTime = tool(
  async () => {
    return new Date().toLocaleString();
  },
  {
    name: 'get_current_time',
    description: 'Get the current time.',
    schema: {
      type: 'object',
      properties: {},
      required: []
    }
  }
);

// Calculator tool
export const calculate = tool(
  async ({ expression }) => {
    try {
      // Simple and safe calculation using Function constructor
      // Only allow basic math operations
      const sanitizedExpression = expression.replace(/[^0-9+\-*/().\s]/g, '');
      const result = Function('"use strict"; return (' + sanitizedExpression + ')')();
      return `The result of ${expression} is ${result}`;
    } catch (error) {
      return `Error calculating ${expression}: Invalid expression`;
    }
  },
  {
    name: 'calculate',
    description: 'Perform basic mathematical calculations.',
    schema: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'The mathematical expression to calculate (e.g., "2 + 3 * 4")'
        }
      },
      required: ['expression']
    }
  }
);

// Search tool using Bing
export const searchWeb = tool(
  async ({ query, maxResults = 5 }) => {
    try {
      console.log(`🔍 Searching for: ${query}`);
      
      // 创建Bing搜索实例，只搜索第一页 (0-0)
      const bingSearch = new Bing(query, 0, 0, true);
      
      // 执行搜索
      await bingSearch.search(1); // 1秒间隔
      
      // 获取结果
      const results = bingSearch.getResult();
      
      if (!results || results.length === 0) {
        return `No search results found for "${query}".`;
      }
      
      // 限制结果数量
      const limitedResults = results.slice(0, maxResults);
      
      // 格式化搜索结果
      let formattedResults = `Search results for "${query}" (${limitedResults.length} results):\n\n`;
      
      limitedResults.forEach((result, index) => {
        formattedResults += `${index + 1}. **${result.title}**\n`;
        formattedResults += `   URL: ${result.url}\n`;
        formattedResults += `   Source: ${result.source}\n`;
        formattedResults += `   Description: ${result.discription}\n\n`;
      });
      
      return formattedResults;
      
    } catch (error) {
      console.error('Search error:', error);
      return `Error searching for "${query}": ${error.message}`;
    }
  },
  {
    name: 'search_web',
    description: 'Search the web using Bing search engine for real-time information.',
    schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query to find information on the web'
        },
        maxResults: {
          type: 'number',
          description: 'Maximum number of search results to return (default: 5)',
          default: 5,
          minimum: 1,
          maximum: 10
        }
      },
      required: ['query']
    }
  }
);

// Generate random number tool
export const generateRandomNumber = tool(
  async ({ min = 1, max = 100 }) => {
    const randomNum = Math.floor(Math.random() * (max - min + 1)) + min;
    return `Random number between ${min} and ${max}: ${randomNum}`;
  },
  {
    name: 'generate_random_number',
    description: 'Generate a random number within a specified range.',
    schema: {
      type: 'object',
      properties: {
        min: {
          type: 'number',
          description: 'Minimum value (default: 1)',
          default: 1
        },
        max: {
          type: 'number',
          description: 'Maximum value (default: 100)',
          default: 100
        }
      },
      required: []
    }
  }
);

// Export all tools as an array
export const tools = [
  // getWeather,
  // getCoolestCities,
  getCurrentTime,
  calculate,
  // searchWeb,
  generateRandomNumber
];

// Export tools by category for easier organization
// export const weatherTools = [getWeather];
export const utilityTools = [getCurrentTime, calculate, generateRandomNumber];
// export const informationTools = [getCoolestCities, searchWeb];
