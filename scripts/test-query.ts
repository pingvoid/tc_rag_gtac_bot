import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";
import dotenv from "dotenv";
dotenv.config();

async function test() {
  console.log("process.env.AGB_COLLECTION_NAME: ", process.env.AGB_COLLECTION_NAME);
  const COLLECTION_NAME = process.env.AGB_COLLECTION_NAME ?? "COLLECTION_NAME_AGBS";
  console.log("COLLECTION_NAME: ", COLLECTION_NAME);
  const chroma = new ChromaClient();
  const embedder = new OpenAIEmbeddingFunction({
    apiKey: process.env.OPENAI_API_KEY,
    modelName: "text-embedding-3-small",
  });

  const collection = await chroma.getCollection({
    name: COLLECTION_NAME,
    embeddingFunction: embedder,
  });

  const query = "Sammelt Vaillant meine Daten?";

  const results = await collection.query({
    queryTexts: [query],
    nResults: 3,
  });

  console.log("Top matches:");
  results.documents?.[0]?.forEach((doc, i) => {
    console.log(`\n#${i + 1}: ${doc?.slice(0, 200)}...`);
    console.log("Metadata", results.metadatas?.[0]?.[i]);
  });
}

test().catch(console.error);
