"use client"
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const messagesStorageKey = (threadId: string) => `vb_messages_${threadId}`;

function Chat() {
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const threadIdRef = useRef<string | null>(null);

  async function requestPreviousSessionFor(id: string) {
    const storedMessages = window.localStorage.getItem(messagesStorageKey(id));
    if (!storedMessages) return;

    try {
      const restoredMessages = JSON.parse(storedMessages);
      if (Array.isArray(restoredMessages)) {
        setMessages(restoredMessages);
      }
    } catch {
      window.localStorage.removeItem(messagesStorageKey(id));
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const newMessage:Message = { role: "user", content: input };
    const nextMessages = [...messages, newMessage];
    const threadId = threadIdRef.current;
    setMessages(nextMessages);
    if (threadId) {
      window.localStorage.setItem(messagesStorageKey(threadId), JSON.stringify(nextMessages));
    }
    setInput("");
    setIsLoading(true);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        messages: nextMessages,
        threadId
      }),
    });

    if (!res.ok || !res.body) {
      setIsLoading(false);
      throw new Error("No response body");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let done = false;

    let assistantMessage: Message = { role: "assistant", content: "" };
    let currentMessages = [...nextMessages, assistantMessage];
    setMessages(currentMessages);

    while (!done) {
      const { value, done: doneReading } = await reader.read();
      done = doneReading;
      const chunkValue = decoder.decode(value);

      assistantMessage = {
        role: "assistant",
        content: assistantMessage.content + chunkValue,
      };

      // replace the last assistant message while streaming
      currentMessages = [...nextMessages, assistantMessage];
      setMessages(currentMessages);
      if (threadId) {
        window.localStorage.setItem(messagesStorageKey(threadId), JSON.stringify(currentMessages));
      }
    }

    setIsLoading(false);
  }

  // Scroll automatic to the bottom of the chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Create and store threadId on first render
  useEffect(() => {
    let id = window.localStorage.getItem("vb_threadId");
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem("vb_threadId", id);
    } else {
      window.setTimeout(() => requestPreviousSessionFor(id), 0);
    }
    threadIdRef.current = id;
  }, []);

  return (
    <div className="flex flex-col flex-1 min-h-0">
        <div 
          ref={chatContainerRef}
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2 bg-gray-100 mb-2 border rounded"
        >
          {messages.map((msg, i) => (
            <div key={i}
              className={`mb-2 ${
                msg.role === "user" ? "text-blue-600" : "text-green-700"
              }`}
            >
              <b>{msg.role === "user" ? "You" : "AI"}:</b> 
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{msg.content}</ReactMarkdown>
              </div>
            </div>
          ))}
          {isLoading && <div className="text-gray-400">...</div>}

        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            className="flex-1 border rounded px-3 py-2 text-black"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
          />
          <button
            className={`${isLoading ? "bg-grey-500 cursor-not-allowed" : "bg-blue-500"} " border rounded px-4 py-2  text-black disabled:bg-gray-400"`}
            type="submit"
            disabled={isLoading}
          >
            Send
          </button>
        </form>
      </div>
  )
}

export default Chat
