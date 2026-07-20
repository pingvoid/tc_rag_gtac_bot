# RAG AGB Chatbot

> [!IMPORTANT]
> This project was created as a final educational project during the **AI Engineering programme at Turing College**.
>
> It is an independent, non-commercial demonstration project and is **not affiliated with, commissioned by, endorsed by, or officially approved by Vaillant**. Vaillant was selected because its publicly available terms and conditions were semantically structured in the HTML markup, making them suitable for extraction, chunking, and use in a RAG pipeline.
>
> Vaillant was contacted to request permission to publish this educational project on GitHub. At the time of publication, no response or explicit approval had been received.

## Project Overview

The RAG AGB Chatbot is a retrieval-augmented generation application built with Next.js, LangGraph, and ChromaDB.

It answers questions about Vaillant’s German terms and conditions (`Allgemeine Geschäftsbedingungen`, or AGB) and can retrieve publicly available product information from the official Vaillant Germany website.

The project demonstrates how an AI assistant can combine:

- Retrieval-augmented generation over external documents
- LLM tool calling
- Vector-based semantic search
- Live product-data retrieval
- Streaming responses
- Multilingual interaction

The application is intended exclusively as an **educational and portfolio demonstration**. It is not intended for production, commercial, legal, purchasing, or customer-service use.

## Disclaimer, Copyright, and Trademark Notice

The application uses or processes publicly accessible content originating from:

- `vaillant.de`
- Vaillant terms and conditions
- Vaillant product pages
- Vaillant product names, descriptions, claims, and URLs

All rights to Vaillant’s website content, texts, product information, product names, trademarks, logos, and other protected materials remain with **Vaillant GmbH**, its affiliated companies, or their respective rights holders.

**Vaillant** and related product names and trademarks are the property of their respective owners.

The project author does not claim ownership of any Vaillant content processed or displayed by the application. Such content is used solely to demonstrate the technical implementation of a RAG- and tool-based AI application in an educational context.

This repository does not represent an official source of Vaillant information. Information retrieved by the chatbot may be incomplete, outdated, incorrectly extracted, or incorrectly interpreted by the language model.

For authoritative and current information, users must consult the official Vaillant website and the original documents published by Vaillant.

The chatbot does not provide legal advice. Answers relating to terms and conditions must not be treated as a legally reliable interpretation of contractual documents.

## Features

- Streaming chat interface
- Conversation restoration using thread IDs stored in `localStorage`
- German and English responses based on browser language headers
- Retrieval-augmented generation over Vaillant AGB content stored in ChromaDB
- Tool-enforced retrieval for questions concerning terms and conditions
- Product search tool for publicly accessible product information on `vaillant.de`
- Source references for retrieved AGB passages
- Sanitized Markdown rendering
- LangGraph-based agent workflow with tool calling and conversation memory

## Architecture

### User Interface

`app/page.tsx` renders the `VBChat` client component, including:

- Chat input and message history
- Streaming assistant output
- Markdown rendering
- Application header and footer

### API

#### `POST /api/chat`

Runs the LangGraph state machine defined in `lib/graph.ts` and streams assistant tokens to the client using server-sent events.

#### `GET /api/chat/state`

Reloads the conversation history associated with a `thread_id`.

The state is stored using LangGraph’s `MemorySaver`.

### Agent Graph

The agent follows this execution flow:

```text
agent → tools → agent
```

The `agent` node determines whether a tool is required. When the model generates a tool call, execution is passed to the LangGraph `ToolNode`. The result is then returned to the agent until no further tool calls are required.

Available tools:

- `rag_lookup`: Retrieves relevant sections from the indexed Vaillant AGB content.
- `vaillant_product_search`: Retrieves publicly accessible product information from selected categories on `vaillant.de`.

The system prompt in `prompts/systemprompt.ts` instructs the model to:

- Use retrieved context for questions about terms and conditions
- Include source information for AGB answers
- Use the product-search tool for product-related questions
- Avoid adding unsupported product information from the model’s internal knowledge

## Tech Stack

- Next.js 16
- React
- TypeScript
- Tailwind CSS
- React Markdown
- LangChain
- LangGraph
- OpenAI Chat Completions and embeddings
- ChromaDB
- Cheerio

## Prerequisites

- Node.js 18.18 or later
- npm 9 or later
- An OpenAI API key
- Internet access for retrieving publicly accessible content from `vaillant.de`
- A locally running or externally accessible ChromaDB server

## Environment Variables

Create a `.env.local` file for the Next.js application and, where necessary, a `.env` file for standalone scripts.

```env
OPENAI_API_KEY=sk-...

# Optional collection-name override
AGB_COLLECTION_NAME=COLLECTION_NAME_AGBS

# Optional ChromaDB configuration
# CHROMA_API_IMPL=rest
# CHROMA_SERVER_HOST=localhost
# CHROMA_SERVER_HTTP_PORT=8000
```

Never commit API keys or other credentials to the repository.

## Installation and Local Development

Install the dependencies:

```bash
npm install
```

Start ChromaDB:

```bash
npm run chromadb
```

In a separate terminal, retrieve and ingest the AGB content:

```bash
npm run ingest
```

Start the Next.js development server:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

## Data Ingestion

The ingestion process is implemented in:

```text
scripts/ingest.ts
```

The script performs the following steps:

1. Retrieves the publicly accessible Vaillant AGB page.
2. Extracts relevant sections and paragraphs.
3. Splits the extracted text using `RecursiveCharacterTextSplitter`.
4. Creates embeddings using `text-embedding-3-small`.
5. Stores the resulting vectors and metadata in ChromaDB.

The default chunk configuration uses approximately:

- 1,200 characters per chunk
- 150 characters of overlap

Stored metadata includes information such as:

- Source URL
- Section heading
- Document context

The existing collection with the configured collection name is deleted before a new collection is created.

Run the ingestion script again when:

- The source content has changed
- ChromaDB has been reset
- A new local vector-store volume is being used

### Data Handling

The repository should not contain a permanent copy of Vaillant website content or a pre-populated ChromaDB database.

Source content should be retrieved by users locally through the ingestion script. Generated vector databases, scraped content, and cached source material should remain excluded from version control.

Users are responsible for ensuring that their retrieval and processing of external website content complies with applicable laws, website terms, and technical access restrictions.

## Product Search Tool

The product search implementation is located in:

```text
lib/nodes/vaillantProductSearchTool.ts
```

The tool retrieves selected publicly accessible product-category pages from `vaillant.de` and extracts product-card information using Cheerio.

Extracted information may include:

- Product name
- Product description or claim
- Product URL
- Product category

When a product query is ambiguous, the agent asks the user to select or clarify the relevant category.

Product answers are intended to be generated exclusively from the retrieved tool output. The model should not supplement them with unverified product information from its internal knowledge.

Because the structure and content of external websites can change without notice, the product search tool may stop working or return incomplete results.

## Agent Configuration

### Language Model

```text
gpt-4o-mini
```

The model is configured with:

```text
temperature: 0
```

### Memory

LangGraph’s `MemorySaver` stores conversation state using a `thread_id`.

The client stores the thread ID in the browser’s `localStorage`, allowing the application to request the corresponding server-side conversation state after a page reload.

This implementation is intended for demonstration purposes and should not be treated as persistent production-ready storage.

### Language Negotiation

The server selects German or English based on the incoming request headers using `negotiator`.

### Prompting

The system prompt requires the agent to:

- Use the retrieval tool for questions about the AGB
- Cite retrieved source information
- Use the product-search tool for product-related questions
- Avoid presenting unsupported information as fact
- Respond in the negotiated language

## Available Scripts

```bash
npm run dev
```

Starts the Next.js development server.

```bash
npm run build
npm start
```

Creates and runs a production build.

```bash
npm run chromadb
```

Starts a local ChromaDB server on `localhost:8000` and stores its data in `./chroma-data`.

```bash
npm run ingest
```

Retrieves the AGB content, creates embeddings, and stores them in ChromaDB.

This command requires:

- Network access
- A running ChromaDB instance
- A valid OpenAI API key

```bash
npm run test-query
```

Runs a basic retrieval test against the ChromaDB collection.

## Usage

A new browser session receives a UUID-based thread ID. The ID is stored in `localStorage` and used to restore the corresponding conversation state.

Users can ask questions in German or English.

Example questions:

```text
Welche Zahlungsbedingungen gelten laut den AGB?
```

```text
What do the terms and conditions say about delivery?
```

```text
Welche Wärmepumpen werden auf der Website aufgeführt?
```

For product-related questions, providing a product name or category improves retrieval accuracy.

## Limitations

- The chatbot may produce inaccurate or incomplete answers.
- Retrieved AGB content may be outdated.
- Product pages and HTML structures may change.
- The application depends on third-party services.
- `MemorySaver` is not intended as durable production storage.
- Browser-language negotiation does not necessarily reflect the language of an individual message.
- Retrieved text may be incorrectly parsed or chunked.
- Source references do not guarantee that the model’s interpretation is correct.
- The application has not been reviewed or approved by Vaillant.
- The application must not be used as a substitute for official product documentation, contractual documents, professional advice, or direct communication with Vaillant.

## Troubleshooting

### ChromaDB connection errors

Verify that ChromaDB is running:

```bash
npm run chromadb
```

Also confirm that the configured host and port match the application settings.

### Empty or missing RAG answers

Run the ingestion process again:

```bash
npm run ingest
```

Confirm that:

- `OPENAI_API_KEY` is configured
- ChromaDB is running
- The configured collection exists
- The source page is accessible
- The extraction selectors still match the external website structure

### Missing product results

The HTML structure of `vaillant.de` may have changed. Review the selectors used in:

```text
lib/nodes/vaillantProductSearchTool.ts
```

### OpenAI rate limits

Reduce the request frequency or use an OpenAI project with sufficient quota.

## Educational Context

This project was developed as the final project of an AI Engineering programme at **Turing College**.

Its purpose is to demonstrate practical experience with:

- LLM application development
- Retrieval-augmented generation
- Vector databases
- Embeddings
- LangGraph agents
- Tool calling
- Prompt engineering
- Web-content extraction
- Streaming chat interfaces
- TypeScript and Next.js

Turing College and Vaillant were not involved in the implementation or review of this repository unless explicitly stated otherwise.

## License

The license of this repository applies only to the original source code and documentation created by the project author.

It does **not** grant any rights to:

- Vaillant trademarks or logos
- Vaillant website content
- Vaillant terms and conditions
- Vaillant product information
- Third-party libraries or services
- Other third-party materials processed by the application

Third-party components remain subject to their respective licenses and terms.
