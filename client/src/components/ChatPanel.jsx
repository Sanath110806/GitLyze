import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, FileCode2, Loader2, Send, Trash2, User } from 'lucide-react';
import { chatApi } from '../api/client';

const SUGGESTED_QUESTIONS = [
  'How is this project structured?',
  'Where are the main entry points?',
  'How are routing, auth, and data wired?',
  'What improvements could be made?',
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
      className={`liquid-glass flex flex-col rounded-2xl overflow-hidden ${
        fullHeight ? 'h-[calc(100vh-11.5rem)] min-h-[520px]' : 'h-[580px]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-zinc-300" />
          <h3 className="text-sm font-medium text-white tracking-[-0.01em]">Assistant</h3>
          <span className="text-xs font-mono text-zinc-400 hidden sm:inline">· {repoLabel}</span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full text-xs text-zinc-400 font-mono gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto space-y-6">
            <div className="rounded-full border border-white/[0.14] bg-white/[0.06] p-3 text-zinc-200">
              <Bot className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-medium text-zinc-200">Ask about {repoLabel}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="liquid-glass-btn-subtle rounded-xl p-4 text-left text-xs text-zinc-300 hover:text-white cursor-pointer"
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
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.06] text-zinc-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-white/[0.12] border border-white/[0.2] text-white'
                    : 'bg-white/[0.04] border border-white/[0.1] text-zinc-200'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-pre:bg-black/40 prose-pre:border prose-pre:border-white/[0.1] prose-code:text-zinc-100 prose-code:font-mono prose-code:text-xs">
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
                        className="inline-flex items-center gap-1 rounded-md bg-white/[0.05] border border-white/[0.1] px-1.5 py-0.5 text-[11px] font-mono text-zinc-300"
                      >
                        <FileCode2 className="h-3 w-3 text-zinc-400" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.06] text-zinc-300">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.06] text-zinc-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </div>
            <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs text-zinc-300 font-mono">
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
        className="border-t border-white/[0.08] bg-white/[0.02] p-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about entry points, auth, dependencies, or files..."
          disabled={sending}
          className="flex-1 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-white/30 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
