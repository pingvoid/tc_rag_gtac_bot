// /api/chat/state/route.ts (oder ähnliches)
import { NextRequest, NextResponse } from "next/server";
import { graph } from "@/lib/graph";

/*
* In Dev und v. a. in Production (Vercel, Serverless) kannst du nicht garantieren, 
* dass GET und POST dieselbe Node-Instanz und damit denselben MemorySaver sehen.
*/
export async function GET(req: NextRequest) {
  const threadId = req.nextUrl.searchParams.get("threadId");
  if (!threadId) {
    return NextResponse.json({ error: "threadId missing" }, { status: 400 });
  }

  try {
    const state = await graph.getState({
      configurable: { thread_id: threadId },
    });

    // state.values = dein eigentlicher State (bei MessagesAnnotation: { messages: [...] })
    return NextResponse.json(state.values ?? {});
  } catch (err) {
    console.error("Error loading state", err);
    return NextResponse.json({ error: "state load failed" }, { status: 500 });
  }
}
