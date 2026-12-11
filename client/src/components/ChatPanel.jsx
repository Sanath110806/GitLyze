import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, FileCode2, Loader2, Send, Trash2, User } from 'lucide-react';
import { chatApi } from '../api/client';

const SUGGESTED_QUESTIONS = [
  'Explain how this project works at a high level.',
  'Where are the main entry points and how does data flow?',
  'Which files handle configuration, routing, or database connections?',
  'Identify potential security risks or code-quality improvements.',
];

export function ChatPanel({ analysisId, repoLabel, fullHeight = false }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setError('');
    chatApi
      .history(analysisId)
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load chat history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [analysisId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    setError('');
    setSending(true);
    if (!textToSend) setInput('');

    const optimisticUser = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      message: clean,
      referencedFiles: [],
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await chatApi.send(analysisId, clean);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUser._id),
        res.userMessage,
        res.assistantMessage,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUser._id));
      setError(err.message || 'Failed to get AI response.');
      if (!textToSend) setInput(clean);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (sending || messages.length === 0) return;
    try {
      await chatApi.clear(analysisId);
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Could not clear chat history.');
    }
  };

  return (
    <div
      className={`flex flex-col rounded-xl border border-white/[0.08] bg-[#0a0a0a] overflow-hidden ${
        fullHeight ? 'h-[calc(100vh-10.5rem)] min-h-[520px]' : 'h-[580px]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-neutral-300" />
          <h3 className="text-sm font-medium text-neutral-100">AI Assistant</h3>
          <span className="text-xs font-mono text-neutral-500 hidden sm:inline">· {repoLabel}</span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-neutral-500 hover:bg-white/[0.05] hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full text-xs text-neutral-500 font-mono gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto space-y-5">
            <div className="rounded-full border border-white/[0.1] bg-black p-3 text-neutral-200">
              <Bot className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-medium text-neutral-200">Ask about {repoLabel}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-lg border border-white/[0.08] bg-black p-3 text-left text-xs text-neutral-400 hover:border-white/25 hover:text-neutral-100 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-black text-neutral-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-white/[0.08] border border-white/[0.15] text-white'
                    : 'bg-black border border-white/[0.08] text-neutral-200'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-pre:bg-[#0a0a0a] prose-pre:border prose-pre:border-white/[0.08] prose-code:text-neutral-100 prose-code:font-mono prose-code:text-xs">
                    <ReactMarkdown>{msg.message}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{msg.message}</p>
                )}

                {Array.isArray(msg.referencedFiles) && msg.referencedFiles.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-2">
                    {msg.referencedFiles.map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 rounded bg-[#0a0a0a] border border-white/[0.08] px-1.5 py-0.5 text-[11px] font-mono text-neutral-400"
                      >
                        <FileCode2 className="h-3 w-3 text-neutral-500" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-black text-neutral-400">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.1] bg-black text-neutral-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </div>
            <div className="rounded-lg border border-white/[0.08] bg-black px-3.5 py-2 text-xs text-neutral-400 font-mono">
              Inspecting codebase...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="border-t border-red-500/20 bg-red-950/30 px-4 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t border-white/[0.08] bg-black p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about entry points, auth, dependencies, or files..."
          disabled={sending}
          className="flex-1 rounded-md border border-white/[0.08] bg-[#0a0a0a] px-3 py-2 text-sm text-neutral-100 placeholder-neutral-600 focus:border-white/30 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-sm font-medium text-black hover:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
