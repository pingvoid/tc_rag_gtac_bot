import { tool } from "@langchain/core/tools";
import { retrieveRelevantDocs } from "../chromaClient";
import z from "zod/v3";

export const ragTool = tool(
  async ({ question }: { question: string }) => {
    const docs = await retrieveRelevantDocs(question, 3);

    if (!docs) {
      return "No matches found in RAG documents";
    }

    const context = docs.map((doc, idx) => {
      const url = doc.source ?? "unknown";
      const heading = doc.heading ?? `Section ${idx + 1}`;
      const text = typeof doc.content === "string" ? doc.content : JSON.stringify(doc.content);
      return `URL: ${url}\n HEADING: ${heading}\n TEXT/PARAGRAPH: ${text.trim()}`;
    })
    .join("\n\n");

    return context;
  },
  {
    name: "rag_lookup",
    description:
      "Search the terms and conditions documents for relevant passages on the question.",
    schema: z.object({
      question: z
        .string()
        .describe("The user question you should search for in the terms and conditions corpus."),
    }),
  }
);
