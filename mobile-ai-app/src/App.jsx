import { useState, useRef, useEffect } from 'react';
import './App.css';

// Get backend URL from env variable (Vercel) or fallback to local IP
const BACKEND_URL = import.meta.env.PROD 
  ? 'https://voice-assistant-jpdd.onrender.com/api/chat'
  : `http://${window.location.hostname}:8000/api/chat`;

function App() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi! I am Hina, your AI assistant. Tap the microphone to speak, or type a message.' }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthesisRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  // Setup Web Speech API
  useEffect(() => {
    // Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'en-US'; // Basic fallback, though Tamil works if we use 'ta-IN' or auto
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleSendMessage(transcript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      console.warn("Speech Recognition API not supported in this browser.");
    }

    // Text to Speech
    if ('speechSynthesis' in window) {
      synthesisRef.current = window.speechSynthesis;
    }
  }, []);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      // cancel any ongoing speech
      synthesisRef.current?.cancel();
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error("Microphone start error:", e);
      }
    }
  };

  const speakText = (text, lang) => {
    if (!synthesisRef.current) return;
    synthesisRef.current.cancel(); // Stop talking before saying new thing
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Attempt to set Tamil voice if Tamil detected
    if (lang === 'tamil' || lang === 'tamil_detected') {
      utterance.lang = 'ta-IN';
    } else {
      utterance.lang = 'en-US';
    }
    
    // Find voices to make it sound better
    const voices = synthesisRef.current.getVoices();
    const preferredVoice = voices.find(v => v.lang.startsWith(utterance.lang) && v.name.includes("Google"));
    if (preferredVoice) utterance.voice = preferredVoice;

    synthesisRef.current.speak(utterance);
  };

  const handleSendMessage = async (text = inputVal) => {
    if (!text.trim()) return;
    
    // Add user message
    const newMessages = [...messages, { role: 'user', text }];
    setMessages(newMessages);
    setInputVal('');
    setIsProcessing(true);

    try {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) throw new Error("Network response was not ok");
      
      const data = await response.json();
      
      // Add AI response
      setMessages((prev) => [...prev, { role: 'ai', text: data.reply, lang: data.detected_language }]);
      
      // Speak AI response
      speakText(data.reply, data.detected_language);
      
    } catch (error) {
      console.error(error);
      setMessages((prev) => [...prev, { role: 'ai', text: "Sorry, I couldn't reach the backend server. Is it running?" }]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="app-container">
      <header className="glass-header">
        <div className="header-content">
          <div className="avatar glow"></div>
          <div className="header-info">
            <h1>Hina</h1>
            <p className="status">Online</p>
          </div>
        </div>
      </header>

      <main className="chat-area">
        <div className="messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message-wrapper ${msg.role}`}>
              <div className={`message-bubble fade-in ${msg.role}`}>
                <p>{msg.text}</p>
              </div>
            </div>
          ))}
          {isProcessing && (
            <div className="message-wrapper ai">
               <div className="message-bubble ai typing">
                 <span className="dot"></span>
                 <span className="dot"></span>
                 <span className="dot"></span>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="input-area glass-footer">
        <input 
          type="text" 
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Ask me anything..."
          className="text-input"
        />
        <button 
          className="send-button"
          onClick={() => handleSendMessage()}
          disabled={!inputVal.trim() && isProcessing}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        </button>
        <button 
          className={`mic-button ${isListening ? 'listening pulse' : ''}`}
          onClick={toggleListen}
        >
          {isListening ? (
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect></svg>
          ) : (
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
          )}
        </button>
      </footer>
    </div>
  );
}

export default App;
