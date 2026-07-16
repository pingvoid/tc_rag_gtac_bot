import AGBBotChat from "./components/AGBBotChat";
import AGBBotFooter from "./components/AGBBotFooter";
import AGBBotHeader from "./components/AGBBotHeader";

export default function Home() {
  return (
     <div className="flex flex-col gap-4 mx-auto px-4 w-full max-w-342 h-full">
      <AGBBotHeader heading="AGB Chatbot" claim="A example application of a RAG Chatbot"/>
      <main className="flex items-stretch bg-gray-200 h-full max-h-full overflow-auto">
        <AGBBotChat />
      </main>
      <AGBBotFooter footerText="Footer"/>
    </div>
  );
}
