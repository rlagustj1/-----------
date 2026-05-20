"use client";

import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { useNexusStore } from "@/store/nexusStore";
import { askNexusPrototype } from "@/actions/nexus";
import {
  MessageSquare,
  Send,
  Loader2,
  BookOpen,
  Network,
  RotateCcw,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const KnowledgeGraph = dynamic(() => import("./KnowledgeGraph"), {
  ssr: false,
});

export default function NexusPrototypePage() {
  const {
    wiki,
    messages,
    addMessage,
    syncWithAI,
    resetStore,
  } = useNexusStore();
  const [inputVal, setInputVal] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() || isLoading) return;

    const userMsg = { role: "user", content: inputVal.trim() };
    addMessage(userMsg);
    setInputVal("");
    setIsLoading(true);

    try {
      const history = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const { data, error } = await askNexusPrototype(history, userMsg.content);

      if (data) {
        addMessage({ role: "assistant", content: data.chat_response });
        syncWithAI(data);
      } else if (error) {
        addMessage({
          role: "assistant",
          content: "❌ Error: " + error,
        });
      }
    } catch (err) {
      console.error(err);
      addMessage({
        role: "assistant",
        content: "❌ 서버와의 통신 중 오류가 발생했습니다.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#060610] text-white overflow-hidden p-4 gap-4 font-sans">
      {/* --- Left: Chat Panel --- */}
      <div className="flex-[4] flex flex-col bg-[#111122] rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
        <div className="p-4 border-bottom border-white/5 flex items-center justify-between bg-white/2">
          <h2 className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
            <MessageSquare size={16} /> Nexus Socratic Chat
          </h2>
          <button
            onClick={resetStore}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-white/40 hover:text-white"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-20">
              <MessageSquare size={48} className="mb-4" />
              <p>학습을 시작할 주제를 말씀해주세요.</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 rounded-2xl text-[0.92rem] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-white/5 text-white/90 border border-white/5"
                }`}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white/5 px-4 py-3 rounded-2xl border border-white/5">
                <Loader2 size={18} className="animate-spin text-indigo-400" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-4 bg-white/2 border-t border-white/5 flex gap-3">
          <input
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-indigo-500/50 transition-all text-sm"
            placeholder="무엇이든 물어보세요..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
          />
          <button
            type="submit"
            disabled={isLoading || !inputVal.trim()}
            className="bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white p-3 rounded-xl transition-all shadow-lg shadow-indigo-500/20"
          >
            <Send size={18} />
          </button>
        </form>
      </div>

      {/* --- Right: Knowledge Views --- */}
      <div className="flex-[6] flex flex-col gap-4">
        {/* Top Right: Dynamic Wiki */}
        <div className="flex-[5] bg-[#111122] rounded-2xl border border-white/5 overflow-hidden flex flex-col shadow-2xl">
          <div className="p-4 border-b border-white/5 bg-white/2">
            <h2 className="text-xs font-black uppercase tracking-widest text-emerald-400 flex items-center gap-2">
              <BookOpen size={16} /> Atomic Knowledge Wiki
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-6 prose prose-invert max-w-none scrollbar-hide">
            {!wiki.title && (
              <div className="h-full flex flex-col items-center justify-center opacity-20">
                <BookOpen size={48} className="mb-4" />
                <p>대화 내용이 위키로 자동 구조화됩니다.</p>
              </div>
            )}
            {wiki.title && <h1 className="text-2xl font-bold mb-4">{wiki.title}</h1>}
            {wiki.sections?.map((sec) => (
              <section key={sec.id} className="space-y-2">
                <h3 className="text-sm font-bold text-emerald-400 border-l-2 border-emerald-500 pl-3">
                  {sec.title}
                </h3>
                <div className="text-[0.95rem] text-white/70 leading-relaxed pl-4">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {sec.content}
                  </ReactMarkdown>
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* Bottom Right: Knowledge Graph */}
        <div className="flex-[5] bg-[#111122] rounded-2xl border border-white/5 overflow-hidden flex flex-col shadow-2xl">
          <div className="p-4 border-b border-white/5 bg-white/2">
            <h2 className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
              <Network size={16} /> Concept Nexus Graph
            </h2>
          </div>
          <div className="flex-1 relative">
            <KnowledgeGraph />
          </div>
        </div>
      </div>
    </div>
  );
}
