import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages';
import { toolManager } from './toolManager.js';

// Get tools from tool manager - 使用启用的工具
const getAvailableTools = () => toolManager.getEnabledTools();

// Tool instructions creation
function createToolsInstructions(toolsList) {
  let toolsInstructions = "";
  for (const tool of toolsList) {
    const schema = tool.schema || { properties: {}, required: [] };
    toolsInstructions += (
      `${tool.name}: Call this tool to interact with the ${tool.name} API. ` +
      `What is the ${tool.name} API useful for? ${tool.description}. ` +
      `Parameters: ${JSON.stringify(schema)}. ` +
      `Required parameters: ${schema.required || []}.\n`
    );
  }
  return toolsInstructions;
}

const TOOL_EXAMPLE = `You will receive a JSON string containing a list of callable tools. Please parse this JSON string and return a JSON object containing the tool name and tool parameters. Here is an example of the tool list:

{"tools": [{"name": "plus_one", "description": "Add one to a number", "parameters": {"type": "object","properties": {"number": {"type": "string","description": "The number that needs to be changed, for example: 1","default": "1"}},"required": ["number"]}},{"name": "minus_one", "description": "Minus one to a number", "parameters": {"type": "object","properties": {"number": {"type": "string","description": "The number that needs to be changed, for example: 1","default": "1"}},"required": ["number"]}}]}

Based on this tool list, generate a JSON object to call a tool. For example, if you need to add one to number 77, return:

{"tool": "plus_one", "parameters": {"number": "77"}}

Please note that the above is just an example and does not mean that the plus_one and minus_one tools are currently available.`;

const RETURN_FORMAT = '{"tool": "tool name", "parameters": {"parameter name": "parameter value"}}';

function createSystemPrompt(toolsList) {
  const toolsInstructions = createToolsInstructions(toolsList);
  
  const instruction = `
${TOOL_EXAMPLE}

Answer the following questions as best you can. You have access to the following APIs:
${toolsInstructions}

Use the following format:
\`\`\`tool_json
${RETURN_FORMAT}
\`\`\`

Please choose the appropriate tool according to the user's question. If you don't need to call it, please reply directly to the user's question. When the user communicates with you in a language other than English, you need to communicate with the user in the same language.

When you have enough information from the tool results, respond directly to the user with a text message without having to call the tool again.
`;
  return instruction;
}

// 3. Tool dispatch function
async function dispatchTool(toolName, parameters) {
  try {
    return await toolManager.executeTool(toolName, parameters);
  } catch (error) {
    return error.message;
  }
}

// 4. Model call with tools using prompt engineering
export async function callModelWithTools(messages, apiKey, baseURL, model = 'gemini-2.0-flash') {
  const availableTools = getAvailableTools(); // 使用启用的工具
  
  const llm = new ChatOpenAI({
    apiKey: apiKey,
    configuration: {
      baseURL: baseURL
    },
    model: model,
    streaming: false,
    dangerouslyAllowBrowser: true
  });

  // Add system prompt
  const systemPrompt = createSystemPrompt(availableTools);
  const fullMessages = [new SystemMessage({ content: systemPrompt }), ...messages];
  
  let response = await llm.invoke(fullMessages);
  let responseContent = response.content;
  
  // Tool result handling - parse tool calls
  const pattern = /```tool_json\s*\{\s*"tool":\s*"(.*?)",\s*"parameters":\s*\{(.*?)\}\s*\}\s*```/gs;
  
  let history = [...fullMessages];
  let hasToolCall = false;
  
  // 持续循环直到没有工具调用
  do {
    hasToolCall = false;
    pattern.lastIndex = 0; // 重置正则表达式索引
    let match;
    
    while ((match = pattern.exec(responseContent)) !== null) {
      hasToolCall = true;
      const toolName = match[1];
      const parametersStr = match[2];
      
      try {
        // Parse parameters
        const parameters = JSON.parse('{' + parametersStr + '}');
        
        // Call tool
        const results = await dispatchTool(toolName, parameters);
        
        // Convert results to string if it's an object
        const formattedResults = typeof results === 'object' && results !== null 
          ? JSON.stringify(results, null, 2) 
          : String(results);
        
        // console.log(`Tool ${toolName} called with`, parameters, 'result:', results);
        
        // Add to history
        history.push(new AIMessage({ content: responseContent }));
        history.push(new HumanMessage({ 
          content: `Call ${toolName} The result returned by the tool is: ${formattedResults}. Please continue to answer my previous question based on the result returned by the tool.`
        }));
        
        // Re-invoke model
        response = await llm.invoke(history);
        responseContent = response.content;
        
        // 只处理第一个工具调用，然后重新检查响应
        break;
        
      } catch (error) {
        console.error('Error parsing tool call:', error);
        hasToolCall = false;
        break;
      }
    }
  } while (hasToolCall); // 继续循环直到没有工具调用
  
  return responseContent;
}

// 5. Streaming version for real-time updates
export async function callModelWithToolsStreaming(messages, apiKey, baseURL, model = 'gemini-2.0-flash', onUpdate) {
  const availableTools = getAvailableTools(); // 使用启用的工具
  
  const llm = new ChatOpenAI({
    apiKey: apiKey,
    configuration: {
      baseURL: baseURL
    },
    model: model,
    streaming: true,
    dangerouslyAllowBrowser: true
  });

  // Add system prompt
  const systemPrompt = createSystemPrompt(availableTools);
  const fullMessages = [new SystemMessage({ content: systemPrompt }), ...messages];
  
  let history = [...fullMessages];
  let finalResponse = '';
  let hasToolCall = false;
  
  // 持续循环直到没有工具调用
  do {
    hasToolCall = false;
    let responseContent = '';
    
    const stream = await llm.stream(history);
    
    for await (const chunk of stream) {
      if (chunk.content) {
        responseContent += chunk.content;
        onUpdate(finalResponse + responseContent, false); // false indicates not final
      }
    }
    
    // Check for tool calls after streaming is complete
    const pattern = /```tool_json\s*\{\s*"tool":\s*"(.*?)",\s*"parameters":\s*\{(.*?)\}\s*\}\s*```/gs;
    let match;
    
    if ((match = pattern.exec(responseContent)) !== null) {
      hasToolCall = true;
      const toolName = match[1];
      const parametersStr = match[2];
      
      try {
        // Parse parameters
        const parameters = JSON.parse('{' + parametersStr + '}');
        
        // Call tool first to get results
        const results = await dispatchTool(toolName, parameters);
        
        // Convert results to string if it's an object
        const formattedResults = typeof results === 'object' && results !== null 
          ? JSON.stringify(results, null, 2) 
          : String(results);
        
        // Show tool calling process in UI with clickable card
        // Use a safer approach: store results in a global variable and pass an ID
        const resultId = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9);
        if (!window.toolResults) window.toolResults = {};
        window.toolResults[resultId] = formattedResults;
        
        const toolCallInfo = `\n\n<div class="tool-call-card clickable" data-tool-name="${toolName}" data-result-id="${resultId}"><div class="tool-call-icon">🔧</div><div class="tool-call-info"><span class="tool-call-name">${toolName}</span><span class="tool-call-hint">Click to view results</span></div></div>\n\n`;
        onUpdate(finalResponse + responseContent + toolCallInfo, false);
        
        // Show processing message
        const processingInfo = `**🤖 Processing response...**\n`;
        onUpdate(finalResponse + responseContent + toolCallInfo + processingInfo, false);
        
        // Update history for next iteration
        history.push(new AIMessage({ content: responseContent }));
        history.push(new HumanMessage({ 
          content: `Call ${toolName} The result returned by the tool is: ${formattedResults}. Please continue to answer my previous question based on the result returned by the tool.`
        }));
        
        // Update final response to include tool call info
        finalResponse += toolCallInfo;
        
      } catch (error) {
        console.error('Error parsing tool call:', error);
        hasToolCall = false;
        finalResponse = responseContent;
      }
    } else {
      // No tool call found, this is the final response
      finalResponse += responseContent;
    }
    
  } while (hasToolCall); // 继续循环直到没有工具调用
  
  onUpdate(finalResponse, true); // true indicates final
  return finalResponse;
}

export { toolManager };