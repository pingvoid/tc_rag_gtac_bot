import {
  MessagesAnnotation,
  StateGraph,
  START,
  MemorySaver,
} from "@langchain/langgraph";
import { AIMessageChunk } from "langchain";
import { ToolNode } from "@langchain/langgraph/prebuilt";

import { llmNode } from "./nodes/llm";
import { ragTool } from "./nodes/ragTool";
import { productSearchTool } from "./nodes/vaillantProductSearchTool";

function shouldContinue(state: typeof MessagesAnnotation.State): string {
  const { messages } = state;
  const last = messages[messages.length - 1];

  // nur AIMessages können Tool-Calls enthalten
  if (last instanceof AIMessageChunk) {
    const msg = last as AIMessageChunk;
    const toolCalls = msg.tool_calls;
    if (Array.isArray(toolCalls) && toolCalls.length > 0) {
      return "tools"; // go to "tools"-Node
    }
  }
  return "__end__"; 
}

const toolsNode = new ToolNode([ragTool, productSearchTool]);

const workflow = new StateGraph(MessagesAnnotation)
  .addNode("agent", llmNode)
  .addNode("tools", toolsNode)
  .addEdge(START, "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("tools", "agent");

const memory = new MemorySaver();
export const graph = workflow.compile({
  checkpointer: memory,
});