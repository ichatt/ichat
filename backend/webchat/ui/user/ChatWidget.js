export default class ChatWidget {
    constructor({wsUrl, title = "پشتیبانی آنلاین", subtitle = "پاسخگوی سوالات شما هستیم", primaryColor = "#2563eb" }) {
        this.apiUrl = "http://localhost:8000/api/v1/chat/sessions";
        this.wsUrl = wsUrl;
        this.title = title;
        this.subtitle = subtitle;
        this.primaryColor = primaryColor;
        this.socket = null;
        this.isOpen = false;
        this.elements = {};
        this.messageQueue = [];

        this._init();
    }

    _init() {
        this._injectStyles();
        this._createStructure();
        this._bindEvents();
    }

    _getVisitorToken() {
        return localStorage.getItem('chat_visitor_token');
    }

    _injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            :root {
                --cw-primary: ${this.primaryColor};
                --cw-bg: #ffffff;
                --cw-text: #1f2937;
                --cw-text-light: #6b7280;
            }
            .cw-hidden { display: none !important; }
            .cw-container {
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 9999;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Vazirmatn", "Tahoma", sans-serif;
                direction: rtl;
            }
            .cw-launcher {
                width: 60px;
                height: 60px;
                background: var(--cw-primary);
                border-radius: 50%;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            .cw-launcher:hover { transform: scale(1.05); }
            .cw-launcher svg { width: 30px; height: 30px; fill: white; }
            
            .cw-window {
                width: 350px;
                height: 500px;
                background: var(--cw-bg);
                border-radius: 16px;
                box-shadow: 0 5px 40px rgba(0,0,0,0.16);
                display: flex;
                flex-direction: column;
                position: absolute;
                bottom: 80px;
                right: 0;
                opacity: 0;
                transform: translateY(20px) scale(0.95);
                pointer-events: none;
                transition: all 0.3s ease;
                overflow: hidden;
            }
            .cw-window.cw-active {
                opacity: 1;
                transform: translateY(0) scale(1);
                pointer-events: all;
            }
            
            .cw-header {
                background: var(--cw-primary);
                padding: 20px;
                color: white;
            }
            .cw-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
            .cw-header p { margin: 4px 0 0; font-size: 13px; opacity: 0.9; }
            
            .cw-messages {
                flex: 1;
                padding: 15px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 10px;
                scroll-behavior: smooth;
            }
            
            .cw-msg {
                max-width: 80%;
                padding: 10px 14px;
                border-radius: 12px;
                font-size: 14px;
                line-height: 1.5;
                word-wrap: break-word;
                animation: cw-fade-in 0.3s ease;
            }
            .cw-msg.cw-sent {
                align-self: flex-start;
                background: var(--cw-primary);
                color: white;
                border-top-right-radius: 2px;
            }
            .cw-msg.cw-received {
                align-self: flex-end;
                background: #f3f4f6;
                color: var(--cw-text);
                border-top-left-radius: 2px;
            }
            
            .cw-input-area {
                padding: 15px;
                border-top: 1px solid #e5e7eb;
                display: flex;
                align-items: center;
                gap: 10px;
                background: white;
            }
            .cw-input {
                flex: 1;
                border: none;
                outline: none;
                font-size: 14px;
                font-family: inherit;
                background: transparent;
            }
            .cw-send-btn {
                background: none;
                border: none;
                cursor: pointer;
                color: var(--cw-primary);
                padding: 5px;
                display: flex;
                align-items: center;
                justify-content: center;
                transform: scaleX(-1);
            }
            .cw-send-btn svg { width: 22px; height: 22px; fill: currentColor; }
            
            @keyframes cw-fade-in {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            
            @media (max-width: 480px) {
                .cw-window {
                    width: calc(100vw - 40px);
                    height: calc(100vh - 120px);
                    bottom: 80px;
                    right: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    _createStructure() {
        const container = document.createElement('div');
        container.className = 'cw-container';
        
        container.innerHTML = `
            <div class="cw-window" id="cw-window">
                <div class="cw-header">
                    <h3>${this.title}</h3>
                    <p>${this.subtitle}</p>
                </div>
                <div class="cw-messages" id="cw-messages"></div>
                <div class="cw-input-area">
                    <input type="text" class="cw-input" id="cw-input" placeholder="پیام خود را بنویسید..." autocomplete="off" dir="auto">
                    <button class="cw-send-btn" id="cw-send-btn">
                        <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                    </button>
                </div>
            </div>
            <div class="cw-launcher" id="cw-launcher">
                <svg id="cw-icon-open" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                <svg id="cw-icon-close" class="cw-hidden" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </div>
        `;

        document.body.appendChild(container);
        
        this.elements = {
            window: container.querySelector('#cw-window'),
            launcher: container.querySelector('#cw-launcher'),
            messages: container.querySelector('#cw-messages'),
            input: container.querySelector('#cw-input'),
            sendBtn: container.querySelector('#cw-send-btn'),
            iconOpen: container.querySelector('#cw-icon-open'),
            iconClose: container.querySelector('#cw-icon-close')
        };
    }

    _bindEvents() {
        this.elements.launcher.addEventListener('click', () => this._toggle());
        this.elements.sendBtn.addEventListener('click', () => this._handleSend());
        this.elements.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this._handleSend();
        });
    }

    _toggle() {
        this.isOpen = !this.isOpen;
        this.elements.window.classList.toggle('cw-active', this.isOpen);
        this.elements.iconOpen.classList.toggle('cw-hidden', this.isOpen);
        this.elements.iconClose.classList.toggle('cw-hidden', !this.isOpen);
        if (this.isOpen) {
            this.elements.input.focus();
            this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
        }
    }

    _addMessage(text, type = 'visitor') {
        const msgDiv = document.createElement('div');
        msgDiv.className = `cw-msg ${type === 'visitor' ? 'cw-sent' : 'cw-received'}`;
        msgDiv.textContent = text;
        msgDiv.setAttribute('dir', 'auto'); 
        this.elements.messages.appendChild(msgDiv);
        this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
    }

    async _connect() {
        if (this.socket) return;
        
        try {
            const visitorToken = this._getVisitorToken();
            
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ visitor_token: visitorToken })
            });
            
            const data = await response.json();
            
            if (data.visitor_token) {
                localStorage.setItem('chat_visitor_token', data.visitor_token);
            }

            const fullUrl = `${this.wsUrl}/visitor/${data.access_token}/`;
            this.socket = new WebSocket(fullUrl);

            this.socket.onopen = () => {
                while (this.messageQueue.length > 0) {
                    const payload = this.messageQueue.shift();
                    this.socket.send(JSON.stringify(payload));
                }
            };

            this.socket.onmessage = (event) => {
                const data = JSON.parse(event.data);
                
                if (data.message && data.sender_type !== 'visitor') {
                    this._addMessage(data.message, 'admin');
                }
            };

            this.socket.onclose = () => {
                this.socket = null;
            };
            
        } catch (error) {
            console.error(error);
        }
    }

    _handleSend() {
        const text = this.elements.input.value.trim();
        if (!text) return;

        this._addMessage(text, 'visitor');
        this.elements.input.value = '';

        const payload = { 
            message: text
        };

        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
            this.messageQueue.push(payload);
            if (!this.socket) this._connect();
        } else {
            this.socket.send(JSON.stringify(payload));
        }
    }
}