import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, X, Send, RotateCcw } from "lucide-react";
import { API_URL } from "../config/api.js";

const STORAGE_KEY = "bookmarks_chat_messages";
const MAX_LENGTH = 1000;

const GREETING = {
  role: "assistant",
  text:
    "Hi! I'm the BookMarks assistant. Ask me about prices, stock, delivery or your orders, or tell me how you're feeling and I'll suggest a book.",
};

const SUGGESTIONS = [
  "Suggest a book for my mood",
  "How much is delivery?",
  "Where is my order?",
];

// ------------------------------------------
// Render the assistant's reply: plain text with "- " list lines,
// **bold**, *italics*, and Markdown links. Only links inside this
// site are turned into links; nothing is rendered as raw HTML.
// ------------------------------------------

const INLINE_PATTERN =
  /\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/g;

function renderInline(text, keyPrefix) {
  const parts = [];
  let lastIndex = 0;
  let match;

  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[1]) {
      parts.push(
        <Link key={`${keyPrefix}-${match.index}`} to={match[2]} className="chatbot-link">
          {match[1]}
        </Link>
      );
    } else if (match[3]) {
      parts.push(<strong key={`${keyPrefix}-${match.index}`}>{match[3]}</strong>);
    } else {
      parts.push(<em key={`${keyPrefix}-${match.index}`}>{match[4]}</em>);
    }

    lastIndex = INLINE_PATTERN.lastIndex;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));

  return parts;
}

function ReplyText({ text }) {
  const blocks = [];
  let list = [];

  const flushList = (key) => {
    if (list.length) {
      blocks.push(
        <ul key={`list-${key}`} className="chatbot-list">
          {list.map((item, index) => (
            <li key={index}>{renderInline(item, `li-${key}-${index}`)}</li>
          ))}
        </ul>
      );
      list = [];
    }
  };

  text.split("\n").forEach((line, index) => {
    const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);

    if (bullet) {
      list.push(bullet[1]);
      return;
    }

    flushList(index);

    if (line.trim()) {
      blocks.push(<p key={index}>{renderInline(line, `p-${index}`)}</p>);
    }
  });

  flushList("end");

  return <>{blocks}</>;
}

// ------------------------------------------
// Chat window
// ------------------------------------------

function loadMessages() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) && saved.length ? saved : [GREETING];
  } catch {
    return [GREETING];
  }
}

const Chatbot = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(loadMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending, isOpen]);

  // The assistant is for shoppers, not the admin pages.
  if (location.pathname.startsWith("/admin")) return null;

  const sendMessage = async (text) => {
    const message = text.trim();

    if (!message || sending) return;

    setMessages((previous) => [...previous, { role: "user", text: message }]);
    setInput("");
    setSending(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ message }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.reset) {
          setMessages([GREETING, { role: "assistant", text: data.message, error: true }]);
          return;
        }

        setMessages((previous) => [
          ...previous,
          {
            role: "assistant",
            text: data.message || "Something went wrong. Please try again.",
            error: true,
          },
        ]);
        return;
      }

      setMessages((previous) => [...previous, { role: "assistant", text: data.reply }]);
    } catch (error) {
      console.error("Chatbot error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: "Unable to connect to the assistant. Please try again.",
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const startNewChat = async () => {
    setMessages([GREETING]);

    try {
      await fetch(`${API_URL}/api/chat/reset`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Chat reset error:", error);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  const onlyGreeting = messages.length === 1;

  return (
    <div className="chatbot">
      {isOpen && (
        <section className="chatbot-panel" aria-label="BookMarks assistant">
          <header className="chatbot-header">
            <div>
              <h2>BookMarks Assistant</h2>
              <span>Books, orders and suggestions</span>
            </div>

            <div className="chatbot-header-actions">
              <button
                type="button"
                onClick={startNewChat}
                aria-label="Start a new chat"
                title="New chat"
              >
                <RotateCcw size={18} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close assistant"
                title="Close"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div className="chatbot-messages" ref={listRef} aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`chatbot-message chatbot-message-${message.role}${
                  message.error ? " chatbot-message-error" : ""
                }`}
              >
                {message.role === "assistant" ? (
                  <ReplyText text={message.text} />
                ) : (
                  <p>{message.text}</p>
                )}
              </div>
            ))}

            {sending && (
              <div className="chatbot-message chatbot-message-assistant chatbot-typing" aria-label="Assistant is typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}

            {onlyGreeting && !sending && (
              <div className="chatbot-suggestions">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="chatbot-form" onSubmit={handleSubmit}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about books or orders..."
              maxLength={MAX_LENGTH}
              rows={1}
              aria-label="Your message"
              disabled={sending}
            />

            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="chatbot-notice">
            Answers are generated by AI (Claude) and may contain mistakes.
            Please don't share personal details.
          </p>
        </section>
      )}

      <button
        type="button"
        className="chatbot-toggle"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? "Close assistant" : "Open assistant"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={26} /> : <MessageCircle size={26} />}
      </button>
    </div>
  );
};

export default Chatbot;
