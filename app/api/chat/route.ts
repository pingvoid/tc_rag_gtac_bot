import { graph } from "@/lib/graph";
import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import Negotiator from 'negotiator';

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const headerObj = Object.fromEntries(req.headers.entries());
  const negotiator = new Negotiator({ headers: headerObj });
  // Let the browser choose what of our defined preferred languages it should use
  const language = negotiator.language(["de", "en"]) ?? "en";
  try {
    const body  = await req.json();
    const messages = body.messages;
    const userId = body.userId ?? "anonymous"; // TODO implement
    const threadId = body.threadId ?? uuidv4(); 
    const graphStream = graph.stream({ messages: messages },
      { 
        streamMode: "messages",  
        metadata: { user_id: userId }, 
        configurable: {
          thread_id: threadId,
          language
        }, 
      });
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const [msg, meta] of await graphStream) {
            // Only stream tokens from agent-Node
            if (meta.langgraph_node !== "agent") continue;

            if (msg.content) {
              controller.enqueue(encoder.encode(msg.content.toString()));
            }
          }
          controller.close();
        } catch (err) {
          controller.enqueue(`event: error\ndata: ${JSON.stringify({ error: String(err) })}\n\n`);
          controller.close();
        }
      },
      cancel(reason) {
        console.log("stream canceled:", reason);
      }
    });
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      }
    });

  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error("Unknown error");
    console.log({ err: error, ip }, "Unexpected server error");
    return NextResponse.json(
      { error: "Unexpected internal server error" },
      { status: 500 }
    );
  }
}