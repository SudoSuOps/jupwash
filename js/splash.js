/* Ask Splash: the site-wide chat assistant (talks to the jupwash worker's /api/chat).
 * Shared by the homepage and the town pages; injects its own markup. */
(() => {
  if (document.getElementById('chatbotToggle')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = '<button class="chatbot-toggle" id="chatbotToggle" aria-label="Ask Splash, our assistant">\n        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>\n        <span class="chatbot-toggle-label">Ask Splash</span>\n    </button>\n\n    <div class="chatbot-window" id="chatbotWindow">\n        <div class="chatbot-header">\n            <div class="chatbot-avatar"><img src="/images/brand/favicon.svg" width="40" height="40" alt=""></div>\n            <div class="chatbot-header-text">\n                <h4>Ask Splash</h4>\n                <p>Jupiter Power Wash &middot; Online</p>\n            </div>\n            <button class="chatbot-close" id="chatbotClose" aria-label="Close chat">\n                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>\n            </button>\n        </div>\n        <div class="chatbot-messages" id="chatMessages">\n            <div class="chat-message bot">Hi there! I\'m Splash, the Jupiter Power Wash assistant. Ask me about our services or pricing - or call/text 561.532.7120 for a free estimate.</div>\n        </div>\n        <div class="chat-quick-replies">\n            <button class="quick-reply" data-message="What services do you offer?">Services</button>\n            <button class="quick-reply" data-message="How does your pricing work?">Pricing</button>\n            <button class="quick-reply" data-message="I\'d like a free estimate">Free Estimate</button>\n            <button class="quick-reply" data-message="Do you clean solar panels?">Solar</button>\n            <button class="quick-reply" data-message="What areas do you serve?">Service Area</button>\n        </div>\n        <div class="chatbot-input">\n            <input type="text" id="chatInput" placeholder="Ask Splash anything..." maxlength="1000" aria-label="Chat message">\n            <button id="chatSend" aria-label="Send message">\n                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>\n            </button>\n        </div>\n    </div>';
  document.body.append(...wrap.childNodes);

        // AI Chatbot - Powered by Splash
        const chatbotToggle = document.getElementById('chatbotToggle');
        const chatbotWindow = document.getElementById('chatbotWindow');
        const chatbotClose = document.getElementById('chatbotClose');
        const chatMessages = document.getElementById('chatMessages');
        const chatInput = document.getElementById('chatInput');
        const chatSend = document.getElementById('chatSend');
        const CHAT_API = 'https://jupwash-api.dm-6ab.workers.dev/api/chat';

        // Conversation history lives in this tab only (no server-side storage) -
        // sent along with each message so Splash remembers the conversation so far.
        let chatHistory = [];

        chatbotToggle.addEventListener('click', () => {
            chatbotWindow.classList.toggle('open');
        });

        chatbotClose.addEventListener('click', () => {
            chatbotWindow.classList.remove('open');
        });

        function addMessage(text, isUser = false) {
            const messageDiv = document.createElement('div');
            messageDiv.className = `chat-message ${isUser ? 'user' : 'bot'}`;
            messageDiv.textContent = text;
            chatMessages.appendChild(messageDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            return messageDiv;
        }

        function showTyping() {
            const typingDiv = document.createElement('div');
            typingDiv.className = 'chat-message bot typing';
            typingDiv.innerHTML = '<span class="typing-dots">Splash is typing<span>.</span><span>.</span><span>.</span></span>';
            typingDiv.id = 'typing-indicator';
            chatMessages.appendChild(typingDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        function removeTyping() {
            const typing = document.getElementById('typing-indicator');
            if (typing) typing.remove();
        }

        async function sendToAI(message) {
            try {
                const response = await fetch(CHAT_API, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message, history: chatHistory })
                });
                const data = await response.json();
                if (!data || typeof data.response !== 'string' || !data.response) throw new Error('empty reply');
                chatHistory.push({ role: 'user', content: message });
                chatHistory.push({ role: 'assistant', content: data.response });
                return data.response;
            } catch (error) {
                console.error('Chat error:', error);
                return "I'm having trouble connecting right now. Give us a call at 561.532.7120 for a free estimate!";
            }
        }

        async function sendMessage() {
            const message = chatInput.value.trim();
            if (!message) return;

            addMessage(message, true);
            chatInput.value = '';
            chatInput.disabled = true;
            chatSend.disabled = true;
            showTyping();

            const response = await sendToAI(message);

            removeTyping();
            addMessage(response);
            chatInput.disabled = false;
            chatSend.disabled = false;
            chatInput.focus();
        }

        chatSend.addEventListener('click', sendMessage);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !chatInput.disabled) sendMessage();
        });

        document.querySelectorAll('.quick-reply').forEach(btn => {
            btn.addEventListener('click', async () => {
                const message = btn.dataset.message;
                addMessage(message, true);
                chatInput.disabled = true;
                chatSend.disabled = true;
                showTyping();

                const response = await sendToAI(message);

                removeTyping();
                addMessage(response);
                chatInput.disabled = false;
                chatSend.disabled = false;
            });
        });


})();
