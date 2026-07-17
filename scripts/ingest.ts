import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";
import dotenv from "dotenv";
dotenv.config();

async function ingestAGBs() {
  console.log("process.env.AGB_COLLECTION_NAME: ", process.env.AGB_COLLECTION_NAME);
  const COLLECTION_NAME = process.env.CHROMA_COLLECTION_NAME ? process.env.CHROMA_COLLECTION_NAME : "COLLECTION_NAME_AGBS";
  console.log("COLLECTION_NAME: ", COLLECTION_NAME);
  const url = "https://www.vaillant.de/agb/";
  const html = await fetch(url)
    .then((response) => response.text());
  const $ = cheerio.load(html);
  const regex = /^(\d+)\.(\d+)\.?$/;

  type Section = {
    id: string;
    heading?: string;
    blocks: string[];
  };
  const agbSections: Section[] = [];

  console.log("1️⃣ Get text by sections from html");
  $("main section[id]").each((index: number, section: Element) => {
    const $section: cheerio.Cheerio<Element> = $(section);
    const id = $section.attr("id")!; // Non-Null Assertion Operator, because we know that we only selected sections with IDs
    let heading = $section.find("h1,h2,h3").first().text().replace(/\s+/g, " ").trim() || undefined;
    const blocks: string[] = [];

    // Skip the first 2 sections because they dont contain relevant AGB content
    if (index <= 1) return;
    
    let txt: string = "";
    $section.find("p, h2, h3").each((_: number, element: Element) => {
      const txtContent = $(element).text().replace(/\s+/g, " ");
      if (regex.test(txtContent)) {
        txt = txtContent;
      } else {
        txt = `${txt} ${txtContent}`.trim();
        blocks.push(txt);
        txt = "";
      }
    });
    
    if (heading === undefined) heading = blocks[0]; // Fallback because some headings are set incorrect in the markup as <p> elements
    if (blocks.length > 1) agbSections.push({ id, heading, blocks }); // Prevent sections that contains only a heading
  });

  console.log("2️⃣ Split sections into chunks and push into docs array");
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1200,
    chunkOverlap: 150,        // 10–15% Overlap
    separators: [
      "\n\n",                 // Paragraph
      "\n",                   // Line (e. g. Lists)
      ". ",                   // End of a sentence
      " ",                    // Word
      ""                      // Fallback
    ],
  });

  const docs: {
    id: string;
    document: string;
    metadata: {
      source: string,
      heading: string
    };
  }[] = [];

  for (const section of agbSections) {
    const chunks = await splitter.splitText(section.blocks.join("\n\n"));
    chunks.forEach((chunk: string, idx: number) => {
      docs.push({
        id: `${section.id}-part-${idx}`,
        document: chunk,
        metadata: {
          source: `${url}#${section.id}`,
          heading: `${section.heading}`,
        }
      });
    });
  }

  console.log("3️⃣ Setup Chroma + embeddings");
  const client = new ChromaClient();
  const embedder = new OpenAIEmbeddingFunction({
    apiKey: process.env.OPENAI_API_KEY,
    modelName: "text-embedding-3-small",
  });

  try {
    console.log(`Cleaning up existing collection "${COLLECTION_NAME}"`);
    await client.deleteCollection({ name: COLLECTION_NAME });
  } catch (error) {
    const err = error as Error;
    if (!err.message.includes("does not exist")) {
      console.warn("Unable to delete existing collection:", err.message);
    }
  }

  const collection = await client.getOrCreateCollection({
    name: COLLECTION_NAME,
    embeddingFunction: embedder,
  });

  console.log("4️⃣ Add documents", docs.length);
  await collection.add({
    ids: docs.map((d) => d.id),
    documents: docs.map((d) => d.document),
    metadatas: docs.map((d) => d.metadata),
  });

  const collections = await client.listCollections();
  console.log("Collections:", collections);
}

async function main() {
  await ingestAGBs();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});