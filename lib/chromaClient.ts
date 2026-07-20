'use server'
import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";

const client = new ChromaClient();
const COLLECTION_NAME = process.env.AGB_COLLECTION_NAME ?? "VAILLANT_AGBS";

export async function retrieveRelevantDocs(query: string, k = 3){
   const embedder = new OpenAIEmbeddingFunction({
    apiKey: process.env.OPENAI_API_KEY,
    modelName: "text-embedding-3-small",
  });

  try {
    const collection = await client.getCollection({
      name: COLLECTION_NAME,
      embeddingFunction: embedder,
    });

    const results = await collection.query({
      queryTexts: [query],
      nResults: k,
    });
    const docs = results.documents?.[0] ?? [];
    const metadatas = results.metadatas?.[0] ?? [];

    return docs.map((doc, i) => ({
      content: doc ?? "",
      source: metadatas[i]?.source ?? "unknown",
      heading: metadatas[i]?.heading ?? "unknown",
    }));
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("Error while retrieving docs from chroma db: ", err.message, err.stack);
    } else {
      console.error("Unknown error while retrieving docs:", err);
    }
  }
}