import Chat from "./components/Chat";
import PageFooter from "./components/PageFooter";
import PageHeader from "./components/PageHeader";

export default function Home() {
  return (
     <div className="flex flex-col gap-4 mx-auto px-4 w-full max-w-342 h-full">
      <PageHeader heading="AGB Chatbot" claim="A example application of a RAG Chatbot"/>
      <main className="flex items-stretch bg-gray-200 h-full max-h-full overflow-auto">
        <Chat />
      </main>
      <PageFooter footerText="Footer"/>
    </div>
  );
}
