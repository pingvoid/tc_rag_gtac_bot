import { MessagesAnnotation } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage } from "langchain";
import { ragTool } from "./ragTool";
import { systemPromptTemplate } from "@/prompts/systemprompt";
import { RunnableConfig } from "@langchain/core/runnables";
import { productSearchTool } from "./vaillantProductSearchTool";

const modelWithTools = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0,
}).bindTools([ragTool, productSearchTool]);

export async function llmNode(
  state: typeof MessagesAnnotation.State,
  config: RunnableConfig
) {
  const { messages } = state;
  // Get language from config (added in route.ts)
  const lang = (config.configurable?.language as string) ?? "en";
  const langInstruction =
    lang === "de"
      ? "Antworte auf Deutsch."
      : "Answer in English.";

  const response = await modelWithTools.invoke([
    new SystemMessage(
      `${systemPromptTemplate}\n\n${langInstruction}`
    ),
   ...messages,
  ]);
  return { messages: [response] };
}