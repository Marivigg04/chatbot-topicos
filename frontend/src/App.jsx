import { useState, useEffect, useRef } from 'react';
import './App.css';

// Cambia esto a true si quieres probar el frontend sin levantar FastAPI
const USE_MOCK_BACKEND = false;
const API_URL = 'http://127.0.0.1:8000/chat';

const SUGGESTIONS = [
  {
    topic: 'Big Data',
    question: '¿Cómo ayudan las 5 V del Big Data en la toma de decisiones empresariales?',
  },
  {
    topic: 'Analítica Avanzada',
    question: '¿Cuál es la diferencia entre analítica predictiva y analítica prescriptiva?',
  },
  {
    topic: 'Inteligencia Artificial',
    question: '¿Qué casos de uso tiene la IA generativa en procesos de negocio?',
  },
  {
    topic: 'Blockchain',
    question: '¿Cómo aportan trazabilidad y seguridad los contratos inteligentes en una empresa?',
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [chats, setChats] = useState(() => {
    const saved = localStorage.getItem('chatbot_topicos_chats');
    return saved
      ? JSON.parse(saved)
      : [
          {
            id: 'chat-1',
            title: 'Big Data e IA en empresas',
            messages: [
              {
                id: 'm1',
                role: 'user',
                text: '¿Cómo se complementan el Big Data y la Inteligencia Artificial en entornos empresariales?',
              },
              {
                id: 'm2',
                role: 'bot',
                text: 'El Big Data aporta el volumen, variedad y velocidad de datos históricos y en tiempo real, mientras que la Inteligencia Artificial procesa esa información mediante modelos de aprendizaje automático para detectar patrones, predecir demanda y automatizar decisiones.',
              },
            ],
          },
        ];
  });

  const [activeChatId, setActiveChatId] = useState(chats[0]?.id || null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('chatbot_topicos_chats', JSON.stringify(chats));
  }, [chats]);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages, loading]);

  const handleNewChat = () => {
    setActiveChatId(null);
    setInput('');
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const sendMessage = async (customText) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: textToSend };
    let targetChatId = activeChatId;

    if (!targetChatId) {
      targetChatId = `chat-${Date.now()}`;
      const newChat = {
        id: targetChatId,
        title: textToSend.length > 32 ? `${textToSend.slice(0, 32)}...` : textToSend,
        messages: [userMsg],
      };
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(targetChatId);
    } else {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, userMsg] }
            : chat
        )
      );
    }

    setInput('');
    setLoading(true);

    try {
      let replyText = '';

      if (USE_MOCK_BACKEND) {
        await new Promise((res) => setTimeout(res, 700));
        replyText = `[Modo prueba frontend] Recibí tu consulta sobre: "${textToSend}".\n\nCuando el backend en FastAPI esté activo, aquí aparecerá la respuesta generada sobre Big Data, Analítica Avanzada, IA o Blockchain.`;
      } else {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mensaje: textToSend }),
        });

        if (!response.ok) {
          throw new Error(`Error del servidor (${response.status})`);
        }

        const data = await response.json();
        replyText = data.respuesta || data.response || data.reply || data.answer || JSON.stringify(data);
      }

      const botMsg = { id: `b-${Date.now()}`, role: 'bot', text: replyText };
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, botMsg] }
            : chat
        )
      );
    } catch (error) {
      const errorMsg = {
        id: `e-${Date.now()}`,
        role: 'bot',
        text: `No se pudo conectar con el servidor backend (${error.message}). Verifica que FastAPI esté encendido.`,
      };
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, errorMsg] }
            : chat
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className={`app-container ${darkMode ? 'dark' : ''}`}>
      {/* Barra lateral */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-badge"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? 'Ocultar barra lateral' : 'Mostrar barra lateral'}
            aria-label={sidebarOpen ? 'Ocultar barra lateral' : 'Mostrar barra lateral'}
          >
            🎓
          </button>
        </div>

        {sidebarOpen && (
          <>
            <button type="button" className="new-chat-btn" onClick={handleNewChat}>
              <span>✎</span> Nueva pregunta
            </button>

            <div className="sidebar-section-title">Recientes</div>
            <div className="chat-list">
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  className={`chat-item ${chat.id === activeChatId ? 'active' : ''}`}
                  onClick={() => setActiveChatId(chat.id)}
                  title={chat.title}
                >
                  <span>💬</span>
                  <span>{chat.title}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* Área principal */}
      <main className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="theme-btn"
            onClick={() => setDarkMode((prev) => !prev)}
          >
            <span>{darkMode ? '☀️' : '🌙'}</span>
            <span>{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
        </header>

        <section className="messages-wrapper">
          <div className="messages-container">
            {!activeChat || activeChat.messages.length === 0 ? (
              <div className="welcome-box">
                <h2>¿Qué tema quieres consultar hoy?</h2>
                <p>
                  Asistente sobre Big Data, Analítica Avanzada, Inteligencia Artificial y
                  Blockchain en Entornos Empresariales.
                </p>
                <div className="suggestions-grid">
                  {SUGGESTIONS.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="suggestion-card"
                      onClick={() => sendMessage(item.question)}
                    >
                      <span className="suggestion-tag">{item.topic}</span>
                      <p>{item.question}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeChat.messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="message-row user">
                    <div className="user-bubble">{msg.text}</div>
                  </div>
                ) : (
                  <div key={msg.id} className="message-row bot">
                    <div className="bot-avatar">🎓</div>
                    <div className="bot-content">
                      <span className="bot-name">Chatbot Tópicos</span>
                      <div className="bot-text">{msg.text}</div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() => handleCopy(msg.id, msg.text)}
                      >
                        {copiedId === msg.id ? '✓ Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>
                )
              )
            )}

            {loading && (
              <div className="message-row bot">
                <div className="bot-avatar">🎓</div>
                <div className="bot-content">
                  <span className="bot-name">Chatbot Tópicos</span>
                  <div className="bot-text">Analizando consulta...</div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </section>

        <footer className="input-area">
          <form className="input-box" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Escribe tu pregunta sobre Big Data, IA o Blockchain..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="send-btn"
              disabled={!input.trim() || loading}
            >
              <span>Enviar</span>
              <span>↑</span>
            </button>
          </form>
        </footer>
      </main>
    </div>
  );
}