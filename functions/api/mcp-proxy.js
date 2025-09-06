/**
 * Cloudflare Pages Functions MCP Proxy
 * Handles CORS and directly uses MCP SDK for communication
 */

// CORS headers for preflight and actual requests
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, mcp-protocol-version, x-api-key',
  'Access-Control-Max-Age': '86400',
};

// 动态导入 MCP SDK
let Client, StreamableHTTPClientTransport;

async function initializeMCP() {
  if (!Client || !StreamableHTTPClientTransport) {
    try {
      const { Client: ClientClass } = await import("@modelcontextprotocol/sdk/client/index.js");
      const { StreamableHTTPClientTransport: TransportClass } = await import("@modelcontextprotocol/sdk/client/streamableHttp.js");
      Client = ClientClass;
      StreamableHTTPClientTransport = TransportClass;
    } catch (error) {
      console.error('Failed to load MCP SDK:', error);
      throw new Error('MCP SDK 加载失败');
    }
  }
}

export async function onRequest(context) {
  const { request } = context;
  
  // Handle CORS preflight requests
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: CORS_HEADERS,
    });
  }

  try {
    const url = new URL(request.url);

    // Extract the target MCP server URL from the request
    let targetUrl = null;
    
    // Method 1: Get target URL from query parameter
    const targetParam = url.searchParams.get('target');
    if (targetParam) {
      try {
        targetUrl = decodeURIComponent(targetParam);
      } catch (e) {
        targetUrl = targetParam;
      }
    }
    
    // Method 2: Get target URL from custom header
    if (!targetUrl) {
      targetUrl = request.headers.get('X-MCP-Target-URL');
    }
    
    if (!targetUrl) {
      return new Response(JSON.stringify({ 
        error: 'No target MCP server specified',
        usage: 'Use ?target=<mcp_url> or X-MCP-Target-URL header'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...CORS_HEADERS,
        },
      });
    }

    // Handle different MCP operations
    const requestBody = request.method !== 'GET' ? await request.json() : {};
    const action = requestBody.action || url.searchParams.get('action') || 'listTools';

    try {
      // 初始化 MCP SDK
      await initializeMCP();
      
      // Create MCP client and connect
      const transport = new StreamableHTTPClientTransport(new URL(targetUrl));
      const client = new Client({ 
        name: "er-tech-mcp-proxy", 
        version: "1.0.0" 
      });
      
      await client.connect(transport);
      
      let result;
      
      switch (action) {
        case 'listTools':
          result = await client.listTools();
          break;
          
        case 'callTool':
          if (!requestBody.toolName) {
            throw new Error('toolName is required for callTool action');
          }
          result = await client.callTool({
            name: requestBody.toolName,
            arguments: requestBody.arguments || {}
          });
          break;
          
        default:
          throw new Error(`Unsupported action: ${action}`);
      }
      
      // Close the connection
      await transport.close();
      
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...CORS_HEADERS,
        },
      });
      
    } catch (mcpError) {
      console.error('MCP operation failed:', mcpError);
      return new Response(JSON.stringify({ 
        error: 'MCP operation failed',
        message: mcpError.message,
        details: mcpError.stack 
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...CORS_HEADERS,
        },
      });
    }

  } catch (error) {
    console.error('MCP Proxy Error:', error);
    
    return new Response(JSON.stringify({ 
      error: 'Proxy request failed',
      message: error.message,
      stack: error.stack 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  }
}
