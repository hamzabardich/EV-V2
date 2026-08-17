import { useState, useRef, useEffect } from 'react';

const ChatbotWidget = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { sender: 'bot', text: 'Bonjour ! Je suis l\'assistant IA de FinYourWay. Comment puis-je vous aider avec vos trajets électriques aujourd\'hui ? ⚡' }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    // Auto-scroll vers le bas quand un nouveau message arrive
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const textToProcess = inputText.trim();
        if (!textToProcess) return;

        // 1. Ajouter le message de l'utilisateur
        setMessages(prev => [...prev, { sender: 'user', text: textToProcess }]);
        setInputText('');
        setIsLoading(true);

        try {
            // 2. Appeler notre super backend Spring Boot
            const response = await fetch('http://localhost:8080/api/chat/message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: textToProcess })
            });

            if (!response.ok) throw new Error("Erreur réseau");

            const data = await response.json();

            // 3. Ajouter la réponse de l'IA
            setMessages(prev => [...prev, { sender: 'bot', text: data.reply }]);
        } catch (error) {
            setMessages(prev => [...prev, { sender: 'bot', text: "Désolé, j'ai eu un problème pour contacter le serveur. 😥" }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">

            {/* FENÊTRE DE CHAT (Visible uniquement si isOpen est true) */}
            {isOpen && (
                <div className="bg-white w-[350px] h-[500px] mb-4 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] border border-slate-200 flex flex-col overflow-hidden animate-fade-in-up transform transition-all duration-300 origin-bottom-right">

                    {/* Header du Chatbot */}
                    <div className="bg-gradient-to-r from-blue-600 to-emerald-500 p-4 flex justify-between items-center text-white shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-xl backdrop-blur-sm">🤖</div>
                            <div>
                                <h3 className="font-bold text-sm">Assistant FinYourWay</h3>
                                <p className="text-xs text-blue-100 flex items-center gap-1">
                                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span> En ligne
                                </p>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white transition-colors p-1">
                            ✖
                        </button>
                    </div>

                    {/* Zone des messages */}
                    <div className="flex-1 p-4 overflow-y-auto bg-slate-50 flex flex-col gap-3 custom-scrollbar">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                                    msg.sender === 'user'
                                        ? 'bg-blue-600 text-white rounded-br-none shadow-md shadow-blue-500/20'
                                        : 'bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm'
                                }`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}

                        {/* Indicateur de frappe (quand l'IA réfléchit) */}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1 items-center">
                                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Zone de saisie */}
                    <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100 flex gap-2 items-center">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Posez votre question..."
                            className="flex-1 p-2.5 bg-slate-100 border-none rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all text-slate-700"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !inputText.trim()}
                            className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                        </button>
                    </form>
                </div>
            )}

            {/* BOUTON FLOTTANT (La bulle) */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow-lg transition-all duration-300 transform hover:scale-110 ${
                    isOpen
                        ? 'bg-slate-800 text-white shadow-slate-900/20'
                        : 'bg-gradient-to-r from-blue-600 to-emerald-500 text-white shadow-blue-500/30 animate-bounce-slow'
                }`}
            >
                {isOpen ? '✖' : '💬'}
            </button>
        </div>
    );
};

export default ChatbotWidget;