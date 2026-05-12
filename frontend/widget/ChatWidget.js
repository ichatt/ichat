export default class ChatWidget {
  constructor({
    wsUrl,
    userType,
    title = "پشتیبانی آنلاین",
    subtitle = "پاسخگوی سوالات شما هستیم",
    primaryColor = "#7700ccff",
    apiUrl = "http://192.168.61.180:8000/api/v1/chat/sessions",
  }) {
    this.wsUrl = wsUrl;
    this.apiUrl = apiUrl;
    this.title = title;
    this.userType = userType;
    this.subtitle = subtitle;
    this.primaryColor = primaryColor;

    this.visitorToken = localStorage.getItem("chat_visitor_token");
    // this.elements.wrapper = container.querySelector(".message-wrapper");
    this.accessToken = null;

    this.socket = null;
    this.isOpen = false;
    this.isDark = false;
    this.elements = {};
    this.messageQueue = [];
    this.typingInterval = null;

    this.validators = {
      name: /^[\u0600-\u06FFa-zA-Z\s]{3,50}$/,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    };

    this._init();
  }

  async _init() {
    this._injectStyles();
    this._createStructure();
    this._bindEvents();
    await this._checkAuth();
  }

  _injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
            @font-face {
                font-family: "isans";
                src: url("assets/IRANsans/IRANSansWeb.ttf");
            }
            :root {
                --cw-primary: ${this.primaryColor};
                --cw-bg-glass: rgb(235 235 235 / 40%);
                --cw-header-glass: rgba(255, 255, 255, 0.4);
                --cw-border: rgba(255, 255, 255, 0.6);
                --cw-border-input: rgba(0, 0, 0, 0.1);
                --cw-text: #1f2937;
                --cw-text-muted: #6b7280;
                --cw-msg-received: rgba(243, 244, 246, 0.8);
                --cw-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.15);
                --cw-icon-color: #4b5563;
                --cw-wrapper-bg: #f1f1f1;
                --cw-input-text: #1f2937 ; 
            }
            
            .cw-dark-theme {
                --cw-bg-glass: rgba(17, 24, 39, 0.75);
                --cw-header-glass: rgba(17, 24, 39, 0.5);
                --cw-border: rgba(255, 255, 255, 0.1);
                --cw-border-input: rgba(255, 255, 255, 0.1);
                --cw-text: #f9fafb;
                --cw-text-muted: #9ca3af;
                --cw-msg-received: rgba(55, 65, 81, 0.8);
                --cw-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.4);
                --cw-icon-color: #d1d5db;
                --cw-wrapper-bg: rgb(5 10 22 / 82%);
            }

            .cw-hidden { display: none !important; }
            
            .cw-container {
                position: fixed;
                bottom: 25px;
                right: 25px;
                z-index: 9999;
                font-family: isans, sans-serif;
                direction: rtl;
                transition: all 0.3s ease;
            }
            
            .cw-launcher {
                width: 65px;
                height: 65px;
                background: var(--cw-primary);
                border-radius: 50%;
                cursor: pointer;
                box-shadow: 0 10px 25px rgba(0,0,0,0.2);
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.3s;
                position: fixed;
                z-index: 2;
                bottom: 1rem;
            }
            .cw-launcher:hover { transform: scale(1.08) translateY(-5px); box-shadow: 0 15px 30px rgba(0,0,0,0.25); }
            .cw-launcher svg { width: 32px; height: 32px; fill: white; transition: transform 0.3s ease; }
                .message-wrapper {
                min-height : 400px;
                background: var(--cw-wrapper-bg);
              }
            .cw-window {
               width: max-content;
               height: max-content;
               background: var(--cw-bg-glass);
               backdrop-filter: blur(16px) saturate(180%);
               -webkit-backdrop-filter: blur(16px) saturate(180%);
               border: 1px solid var(--cw-border);
               border-radius: 24px;
               box-shadow: var(--cw-shadow);
               display: flex;
               flex-direction: column;
               position: absolute;
               opacity: 0;
               transform: translateY(30px) scale(0.9);
               pointer-events: none;
               transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
               overflow: hidden;
               z-index: 100;
               right: 1rem;
               max-height: 90vh;
               bottom: 1rem;
            }
            .cw-window.cw-active {
                opacity: 1;
                transform: translateY(0) scale(1);
                pointer-events: all;
            }
            .header-btn-wrapper {
            display : flex;
            gap : 1rem;
            }
            .cw-header {
                background: var(--cw-header-glass);
                padding: 20px 24px;
                color: var(--cw-text);
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 1px solid var(--cw-border);
            }
            .cw-header-info { display: flex; flex-direction: column; }
            .cw-header h3 { margin: 0; font-size: 17px; font-weight: 700; color: var(--cw-text); }
            .cw-header p { margin: 4px 0 0; font-size: 13px; color: var(--cw-text-muted); font-weight: 400; }
            
            .cw-theme-btn {
                background: transparent;
                border: 1px solid var(--cw-border);
                border-radius: 50%;
                width: 36px;
                height: 36px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                color: var(--cw-icon-color);
                transition: all 0.3s ease;
            }
            .cw-theme-btn:hover { background: rgba(128, 128, 128, 0.1); }
            .cw-theme-btn svg { width: 20px; height: 20px; fill: currentColor; }
            
            .cw-auth-form {
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                padding: 30px 24px;
                gap: 15px;
            }
            .cw-auth-form p {
                color: var(--cw-text);
                font-size: 14px;
                text-align: center;
                margin-bottom: 10px;
                line-height: 1.6;
            }
            .cw-auth-input {
                border: 1px solid var(--cw-border-input);
                border-radius: 12px;
                padding: 12px 16px;
                outline: none;
                font-size: 14px;
                font-family: inherit;
                background: rgba(255, 255, 255, 0.5);
                color: var(--cw-text);
                transition: border-color 0.3s;
                width: 100%;
                box-sizing: border-box;
                text-align : right;
                direction : rtl
            }
            .cw-dark-theme .cw-auth-input { background: rgba(0, 0, 0, 0.2); }
            .cw-auth-input:focus { border-color: var(--cw-primary); }
            .cw-auth-btn {
                background: var(--cw-primary);
                color: white;
                border: none;
                padding: 12px;
                border-radius: 12px;
                font-family: inherit;
                font-size: 15px;
                cursor: pointer;
                transition: opacity 0.3s, transform 0.2s;
                margin-top: 10px;
            }
            .cw-auth-btn:disabled { opacity: 0.7; cursor: not-allowed; }
            .cw-auth-btn:active:not(:disabled) {
            transform: scale(0.98); 
            }

            .cw-messages {
                flex: 1;
                padding: 20px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 12px;
                scroll-behavior: smooth;
            }
                .wrapper {
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 12px;
                }
            .cw-messages::-webkit-scrollbar { width: 6px; }
            .cw-messages::-webkit-scrollbar-track { background: transparent; }
            .cw-messages::-webkit-scrollbar-thumb { background: rgba(156, 163, 175, 0.5); border-radius: 10px; }
            
            .cw-msg {
                max-width: 82%;
                padding: 12px 16px;
                border-radius: 18px;
                font-size: 14.5px;
                line-height: 1.6;
                word-wrap: break-word;
                animation: cw-fade-in 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
                color: var(--cw-text);
            }
            .cw-msg.cw-sent { 
              align-self: flex-start; 
              animation: cw-msg-in-sent 0.35s cubic-bezier(.22,1,.36,1);
              background: var(--cw-primary); color: white; border-bottom-right-radius: 4px; 
            }
            .cw-msg.cw-received { 
              align-self: flex-end;  
              background: var(--cw-msg-received); 
              border-bottom-left-radius: 4px; 
              border: 1px solid var(--cw-border);
              animation: cw-msg-in-received 0.35s cubic-bezier(.22,1,.36,1);
              }
            
            .cw-input-area {
                padding: 16px 20px;
                border-top: 1px solid var(--cw-border);
                display: flex;
                align-items: center;
                gap: 12px;
                background: var(--cw-header-glass);
            }
            .cw-tools { display: flex; gap: 8px; }
            .cw-tool-btn { background: transparent; border: none; cursor: pointer; color: var(--cw-icon-color); padding: 6px; border-radius: 50%; display: flex; transition: background 0.2s, color 0.2s; }
            .cw-tool-btn:hover { background: rgba(128, 128, 128, 0.1); color: var(--cw-primary); }
            .cw-tool-btn svg { width: 20px; height: 20px; fill: currentColor; }
            
            .cw-input {
                flex: 1;
                border: 1px solid var(--cw-border-input);
                border-radius: 20px;
                padding: 9px 16px;
                outline: none;
                font-size: 14px;
                font-family: inherit;
                background: whitesmoke;
                color: var(--cw-text);
            }
            .cw-input:focus { border-color: var(--cw-primary); }
            
            .cw-send-btn {
                background: var(--cw-primary);
                border: none;
                cursor: pointer;
                color: white;
                width: 42px;
                height: 42px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                transform: scaleX(-1);
            }

            .cw-close-btn{
              display:flex;
              align-items : center;
              justify-content : center;
              background:transparent;
              border:none;
              font-size:22px;
              width : 36px;
              height : 36px;
              cursor:pointer;
              color:var(--cw-text);
            }

            .admin-name{
              width : 100%;
              text-align : center;
              font-size : 13px;
              display: none;
              color : --cw-text;
              position: absolute;
              top: 13%;
              right: 0;
              background: wheat;
            }

            .admin-name span {
             color : #7700ccff;
            }
            .cw-typing {
              font-size:12px;
              color:var(--cw-text-muted);
              padding:0 20px 10px;
              display:flex;
              align-items:center;
              gap:4px;
            }

            .cw-dot {
              width:6px;
              height:6px;
              background:var(--cw-text-muted);
              border-radius:50%;
              animation:cw-bounce 1.4s infinite ease-in-out;
            }

            .cw-dot:nth-child(2) {
              animation-delay:0.2s;
            }

            .cw-dot:nth-child(3) {
              animation-delay:0.4s;
            }

            @keyframes cw-bounce {
              0%,80%,100% {
                transform:scale(0);
                opacity:0.4;
              }
              40% {
                transform:scale(1);
                opacity:1;
              }
            }
            .cw-send-btn svg { width: 20px; height: 20px; fill: currentColor; }
            .message-wrapper {
              max-height: 400px;
              overflow: auto;
             }
            @keyframes cw-fade-in { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
           
           @keyframes cw-msg-in-sent {
              0% {
                opacity: 0;
                transform: translateY(10px) translateX(-10px) scale(0.95);
              }
              60% {
                transform: translateY(0) translateX(0) scale(1.02);
              }
              100% {
                opacity: 1;
                transform: scale(1);
              }
            }

            @keyframes cw-msg-in-received {
              0% {
                opacity: 0;
                transform: translateY(10px) translateX(10px) scale(0.95);
              }
              60% {
                transform: translateY(0) translateX(0) scale(1.02);
              }
              100% {
                opacity: 1;
                transform: scale(1);
              }
            }

            .cw-send-btn:active {
              transform: scaleX(-1) scale(0.9);
            }
           
            @media (max-width: 480px) {
            .cw-container {
              right: 0;
              left: 0;
              bottom: 0;
              width: 100%;
              height: auto;
            }

            .cw-launcher {
              width: 55px;
              height: 55px;
              bottom: 1rem !important;
              right: 1rem !important;
            }
              
            .message-wrapper {
              min-height : 400px !important
            }

            .message-wrapper 
            {
                flex: 1;
                height: 100%;
                overflow-y: auto;
            }

            .cw-window {
              position: fixed !important;
              inset: 0 !important;

              width: 100vw !important;
              height: 100% !important;

              max-width: 100vw !important;
              max-height: 100dvh !important;

              border-radius: 0 !important;
              right: 0 !important;
              left: 0 !important;
              top: 0 !important;
              bottom: 0 !important;

              transform: none !important;

              display: flex;
              flex-direction: column;
              justify-content: end !important; 
            }

              
            .cw-window.cw-active {
                transform: none;
              }
            .cw-header {
              padding: 16px !important;
            }

            .cw-input-area {
              padding: 14px !important;
              direction : rtl;
              text-align : right
            }

            .cw-messages {
              padding: 16px !important;
            }

            .cw-msg {
              max-width: 90% !important;
              font-size: 14px !important;
            }
  
          }
            .disabled-box {
            pointer-events: none;
            opacity: 0.7; 
            }

            // custom alert
            .cw-form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .cw-input-error {
            border-color: #ef4444 !important;
            box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.12);
          }

          .cw-error-text {
            min-height: 18px;
            font-size: 12px;
            color: #ef4444;
            padding-right: 4px;
            line-height: 1.4;
          }

          .cw-alert {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            padding: 12px 14px;
            border-radius: 12px;
            font-size: 13px;
            line-height: 1.7;
            margin-bottom: 8px;
            animation: cw-fade-in 0.25s ease;
          }

          .cw-alert-error {
            background: rgba(239, 68, 68, 0.10);
            color: #b91c1c;
            border: 1px solid rgba(239, 68, 68, 0.25);
          }

          .cw-alert-success {
            background: rgba(34, 197, 94, 0.10);
            color: #166534;
            border: 1px solid rgba(34, 197, 94, 0.25);
          }

          .cw-alert-icon {
            font-size: 16px;
            line-height: 1.2;
            margin-top: 1px;
          }

          .cw-global-alert {
            margin-bottom: 12px;
          }

          .cw-dark-theme .cw-alert-error {
            background: rgba(239, 68, 68, 0.16);
            color: #fca5a5;
            border-color: rgba(239, 68, 68, 0.35);
          }

          .cw-dark-theme .cw-alert-success {
            background: rgba(34, 197, 94, 0.16);
            color: #86efac;
            border-color: rgba(34, 197, 94, 0.35);
          }

            `;
    document.head.appendChild(style);
  }

  _createStructure() {
    const container = document.createElement("div");
    container.className = "cw-container";

    container.innerHTML = `
            <div class="cw-window" id="cw-window">
                <div class="cw-header">

                    <div class="cw-header-info">
                        <h3>${this.title}</h3>
                        <p>${this.subtitle}</p>
                    </div>

                    <div class="header-btn-wrapper">
                  <button class="cw-close-btn" id="cw-close-btn">✕</button>    

                    <button class="cw-theme-btn" id="cw-theme-toggle">
                        <svg id="cw-icon-moon" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>
                        <svg id="cw-icon-sun" class="cw-hidden" viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>
                    </button>
                    </div>
                </div>

                    <p class="admin-name">
                      شما در حال گفت و گو با هستید
                    </p>

                <div class="cw-auth-form cw-hidden" id="cw-auth-form">
                    <div id="cw-global-alert"></div>

                    <p>جهت شروع گفتگو لطفا اطلاعات زیر را تکمیل نمایید:</p>

                    <div class="cw-form-group">
                        <input type="text" id="cw-auth-name" class="cw-auth-input" placeholder="نام و نام خانوادگی">
                        <div class="cw-error-text" id="cw-name-error"></div>
                    </div>

                    <div class="cw-form-group">
                        <input type="email" id="cw-auth-email" class="cw-auth-input" placeholder="ایمیل (اختیاری)" dir="ltr">
                        <div class="cw-error-text" id="cw-email-error"></div>
                    </div>

                    <button id="cw-auth-submit" class="cw-auth-btn">شروع گفتگو</button>
                </div>


                <div class="message-wrapper">
                  <div class="cw-messages cw-hidden" id="cw-messages"></div>
                 
                  <div class="cw-typing cw-hidden" id="cw-typing">
                    <span>ادمین</span>
                    <div class="cw-dot"></div>
                    <div class="cw-dot"></div>
                    <div class="cw-dot"></div>
                  </div>
                  </div>
                <div class="cw-input-area cw-hidden" id="cw-input-area">
                    <div class="cw-tools">
                        <button class="cw-tool-btn"><svg viewBox="0 0 24 24"><path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 0 1 5 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 0 0 5 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/></svg></button>
                        <button class="cw-tool-btn"><svg viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg></button>
                    </div>
                    <input type="text" class="cw-input" id="cw-input" placeholder="پیام خود را بنویسید..." autocomplete="off">
                    <button class="cw-send-btn" id="cw-send-btn"><svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>
                </div>
            </div>
            <div class="cw-launcher" id="cw-launcher">
                <svg id="cw-icon-open" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                <svg id="cw-icon-close" class="cw-hidden" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </div>
        `;

    document.body.appendChild(container);

    this.elements = {
      container: container,
      window: container.querySelector("#cw-window"),
      launcher: container.querySelector("#cw-launcher"),
      authForm: container.querySelector("#cw-auth-form"),
      authName: container.querySelector("#cw-auth-name"),
      authEmail: container.querySelector("#cw-auth-email"),
      authSubmitBtn: container.querySelector("#cw-auth-submit"),
      messages: container.querySelector("#cw-messages"),
      inputArea: container.querySelector("#cw-input-area"),
      input: container.querySelector("#cw-input"),
      sendBtn: container.querySelector("#cw-send-btn"),
      iconOpen: container.querySelector("#cw-icon-open"),
      iconClose: container.querySelector("#cw-icon-close"),
      themeToggleBtn: container.querySelector("#cw-theme-toggle"),
      iconMoon: container.querySelector("#cw-icon-moon"),
      iconSun: container.querySelector("#cw-icon-sun"),
      adminNameBox: container.querySelector(".admin-name"),
      typing: container.querySelector("#cw-typing"),
      wrapper: container.querySelector(".message-wrapper"),
      closeBtn: container.querySelector("#cw-close-btn"),
      globalAlert: container.querySelector("#cw-global-alert"),
      nameError: container.querySelector("#cw-name-error"),
      emailError: container.querySelector("#cw-email-error"),
    };
  }

  _bindEvents() {
    this.elements.launcher.addEventListener("click", () => this._toggle());

    this.elements.sendBtn.addEventListener("click", () => this._handleSend());
    this.elements.input.addEventListener("keypress", (e) => {
      if (e.key === "Enter") this._handleSend();
    });

    this.elements.input.addEventListener("input", () => this._handleTyping());

    this.elements.themeToggleBtn.addEventListener("click", () =>
      this._toggleTheme(),
    );

    this.elements.authSubmitBtn.addEventListener("click", () =>
      this._submitAuthForm(),
    );

    this.elements.closeBtn.addEventListener("click", () => {
      this._toggle();
    });

    this.elements.authName.addEventListener("input", () => {
      const value = this.elements.authName.value.trim();

      if (!value) {
        this._setFieldError(
          this.elements.authName,
          this.elements.nameError,
          "لطفاً نام و نام خانوادگی خود را وارد کنید.",
        );
        return;
      }

      if (value.length < 3) {
        this._setFieldError(
          this.elements.authName,
          this.elements.nameError,
          "نام باید حداقل ۳ کاراکتر باشد.",
        );
        return;
      }

      if (!this.validators.name.test(value)) {
        this._setFieldError(
          this.elements.authName,
          this.elements.nameError,
          "نام فقط می‌تواند شامل حروف فارسی، انگلیسی و فاصله باشد.",
        );
        return;
      }

      this._clearFieldError(this.elements.authName, this.elements.nameError);
    });

    this.elements.authEmail.addEventListener("input", () => {
      const value = this.elements.authEmail.value.trim();

      if (!value) {
        this._clearFieldError(
          this.elements.authEmail,
          this.elements.emailError,
        );
        return;
      }

      if (!this.validators.email.test(value)) {
        this._setFieldError(
          this.elements.authEmail,
          this.elements.emailError,
          "فرمت ایمیل صحیح نیست.",
        );
        return;
      }

      this._clearFieldError(this.elements.authEmail, this.elements.emailError);
    });
  }

  async _checkAuth() {
    if (this.visitorToken) {
      try {
        const response = await fetch(this.apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitor_token: this.visitorToken,
            site: window.location.hostname,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          this._handleAuthSuccess(data);
        } else {
          this._showAuthForm();
        }
      } catch (error) {
        console.error(error);
        this._showAuthForm();
      }
    } else {
      this._showAuthForm();
    }
  }

  async _submitAuthForm() {
    const name = this.elements.authName.value.trim();
    const email = this.elements.authEmail.value.trim();
    const site = window.location.hostname;

    const isValid = this._validateAuthForm();
    if (!isValid) {
      this._showCustomAlert("لطفاً خطاهای فرم را بررسی و اصلاح کنید.", "error");
      return;
    }

    this.elements.authSubmitBtn.disabled = true;
    this.elements.authSubmitBtn.textContent = "در حال اتصال...";

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, site }),
      });

      if (response.ok) {
        const data = await response.json();
        this._handleAuthSuccess(data);
        this._showCustomAlert("گفتگو با موفقیت آغاز شد.", "success");

        if (this.isOpen) this._connect();
      } else {
        this._showCustomAlert(
          "خطا در برقراری ارتباط با سرور. لطفاً مجدداً تلاش کنید.",
          "error",
        );
        this.elements.authSubmitBtn.disabled = false;
        this.elements.authSubmitBtn.textContent = "شروع گفتگو";
      }
    } catch (error) {
      console.error(error);
      this._showCustomAlert("ارتباط با سرور برقرار نشد.", "error");
      this.elements.authSubmitBtn.disabled = false;
      this.elements.authSubmitBtn.textContent = "شروع گفتگو";
    }
  }

  _handleAuthSuccess(data) {
    this.visitorToken = data.visitor_token;
    this.accessToken = data.access_token;
    localStorage.setItem("chat_visitor_token", this.visitorToken);
    this._showChatInterface();
  }

  _showAuthForm() {
    this.elements.authForm.classList.remove("cw-hidden");
    this.elements.messages.classList.add("cw-hidden");
    this.elements.inputArea.classList.add("cw-hidden");

    this.elements.wrapper.classList.add("cw-hidden");
  }

  _showAdminTyping(isTyping) {
    if (!this.elements.typing) return;

    if (isTyping) {
      this.elements.typing.classList.remove("cw-hidden");
      this._scrollToBottom();
    } else {
      this.elements.typing.classList.add("cw-hidden");
    }
  }

  _showChatInterface() {
    this.elements.authForm.classList.add("cw-hidden");
    this.elements.messages.classList.remove("cw-hidden");
    this.elements.inputArea.classList.remove("cw-hidden");

    this.elements.wrapper.classList.remove("cw-hidden");

    this._loadHistory();
  }

  _loadHistory() {
    this.elements.messages.innerHTML = "";
    const history = JSON.parse(localStorage.getItem("chat_messages") || "[]");

    history.forEach((msg) => {
      this._addMessage(msg.text, msg.sender, false);
    });

    setTimeout(() => this._scrollToBottom(), 50);
  }

  _saveMessageToStorage(text, sender) {
    const history = JSON.parse(localStorage.getItem("chat_messages") || "[]");
    history.push({ text, sender });
    localStorage.setItem("chat_messages", JSON.stringify(history));
  }

  _toggleTheme() {
    this.isDark = !this.isDark;
    this.elements.container.classList.toggle("cw-dark-theme", this.isDark);
    this.elements.iconMoon.classList.toggle("cw-hidden", this.isDark);
    this.elements.iconSun.classList.toggle("cw-hidden", !this.isDark);
  }

  _toggle() {
    this.isOpen = !this.isOpen;
    this.elements.window.classList.toggle("cw-active", this.isOpen);

    if (this.isOpen) {
      this.elements.iconOpen.style.transform = "rotate(90deg) scale(0)";
      this.elements.launcher.style.display = "none";
      setTimeout(() => {
        this.elements.iconOpen.classList.add("cw-hidden");
        this.elements.iconClose.classList.remove("cw-hidden");
        this.elements.iconClose.style.transform = "rotate(0) scale(1)";
      }, 150);

      if (this.accessToken) {
        this._connect();
        this.elements.input.focus();
        // this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
        this._scrollToBottom();
      }
    } else {
      this.elements.iconClose.style.transform = "rotate(-90deg) scale(0)";
      this.elements.launcher.style.display = "flex";
      setTimeout(() => {
        this.elements.iconClose.classList.add("cw-hidden");
        this.elements.iconOpen.classList.remove("cw-hidden");
        this.elements.iconOpen.style.transform = "rotate(0) scale(1)";
      }, 150);

      this._disconnect();
    }
  }

  _addMessage(text, sender = this.userType, saveToStorage = true) {
    const wrapper = document.createElement("div");
    wrapper.className = `wrapper`;

    const msgDiv = document.createElement("div");
    msgDiv.className = `cw-msg ${sender === this.userType ? "cw-sent" : "cw-received"}`;
    msgDiv.style.width = "max-content";
    msgDiv.textContent = text;
    msgDiv.setAttribute("dir", "auto");

    wrapper.appendChild(msgDiv);

    this.elements.messages.appendChild(wrapper);
    // this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
    this._scrollToBottom();

    if (saveToStorage) {
      this._saveMessageToStorage(text, sender);
    }
  }

  _connect() {
    if (this.socket || !this.accessToken) return;

    const fullUrl = `${this.wsUrl}${this.accessToken}/`;
    this.socket = new WebSocket(fullUrl);

    this.socket.onopen = () => {
      while (this.messageQueue.length > 0) {
        const payload = this.messageQueue.shift();
        this.socket.send(JSON.stringify(payload));
      }
    };

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log(data);

      if (data.type === "typing") {
        console.log("typing");

        if (data.sender_type === "admin") {
          this._showAdminTyping(data.is_typing);
        }
        return;
      }
      if (data.type === "closed") {
        console.log("closed");

        this.elements.input.value = "";
        this.elements.input.placeholder = "مکالمه بسته شد";

        this.elements.input.disabled = true;

        if (this.elements.sendBtn) {
          this.elements.sendBtn.disabled = true;
          this.elements.sendBtn.style.opacity = "0.5";
        }

        this.elements.inputArea &&
          this.elements.inputArea.classList.add("disabled-box");
      }

      if (data.message && data.sender_type !== this.userType) {
        if (data.sender_name) {
          this.adminName = data.sender_name;
          this.elements.adminNameBox.style.display = "block";
          // update top admin box
          this.elements.adminNameBox.innerHTML = `
        شما در حال گفت‌وگو با <span>${data.sender_name}</span> هستید
    `;
        }
        this._showAdminTyping(false);
        this._addMessage(data.message, "admin", true);
      }
    };

    this.socket.onclose = () => {
      this.socket = null;
    };
  }

  _disconnect() {
    this._stopTyping();
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  _sendTypingStatus(isTyping = true) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          type: "typing",
          sender_type: this.userType,
          is_typing: isTyping,
        }),
      );
    }
  }

  _stopTyping() {
    if (this.typingInterval) {
      clearInterval(this.typingInterval);
      this.typingInterval = null;
    }

    this._sendTypingStatus(false);
  }

  _handleTyping() {
    const text = this.elements.input.value.trim();
    if (text.length > 0) {
      if (!this.typingInterval) {
        this._sendTypingStatus();
        this.typingInterval = setInterval(() => {
          this._sendTypingStatus();
        }, 1500);
      }
    } else {
      this._stopTyping();
    }
  }

  // validation
  _showCustomAlert(message, type = "error") {
    if (!this.elements.globalAlert) return;

    const icon = type === "error" ? "⚠️" : "✅";

    this.elements.globalAlert.innerHTML = `
    <div class="cw-alert cw-alert-${type} cw-global-alert">
      <span class="cw-alert-icon">${icon}</span>
      <span>${message}</span>
    </div>
  `;

    clearTimeout(this._alertTimeout);
    this._alertTimeout = setTimeout(() => {
      if (this.elements.globalAlert) {
        this.elements.globalAlert.innerHTML = "";
      }
    }, 4000);
  }

  _clearFieldError(inputEl, errorEl) {
    if (inputEl) inputEl.classList.remove("cw-input-error");
    if (errorEl) errorEl.textContent = "";
  }

  _setFieldError(inputEl, errorEl, message) {
    if (inputEl) inputEl.classList.add("cw-input-error");
    if (errorEl) errorEl.textContent = message;
  }

  _clearAuthErrors() {
    this._clearFieldError(this.elements.authName, this.elements.nameError);
    this._clearFieldError(this.elements.authEmail, this.elements.emailError);

    if (this.elements.globalAlert) {
      this.elements.globalAlert.innerHTML = "";
    }
  }

  _validateAuthForm() {
    const name = this.elements.authName.value.trim();
    const email = this.elements.authEmail.value.trim();

    let isValid = true;
    this._clearAuthErrors();

    // name validation
    if (!name) {
      this._setFieldError(
        this.elements.authName,
        this.elements.nameError,
        "لطفاً نام و نام خانوادگی خود را وارد کنید.",
      );
      isValid = false;
    } else if (name.length < 3) {
      this._setFieldError(
        this.elements.authName,
        this.elements.nameError,
        "نام باید حداقل ۳ کاراکتر باشد.",
      );
      isValid = false;
    } else if (!this.validators.name.test(name)) {
      this._setFieldError(
        this.elements.authName,
        this.elements.nameError,
        "نام فقط می‌تواند شامل حروف فارسی، انگلیسی و فاصله باشد.",
      );
      isValid = false;
    }

    // email validation
    if (email && !this.validators.email.test(email)) {
      this._setFieldError(
        this.elements.authEmail,
        this.elements.emailError,
        "فرمت ایمیل صحیح نیست.",
      );
      isValid = false;
    }

    return isValid;
  }

  _handleSend() {
    const text = this.elements.input.value.trim();
    if (!text) return;

    this._stopTyping();

    this._addMessage(text, this.userType, true);
    this.elements.input.value = "";

    const payload = {
      message: text,
      sender_type: this.userType,
      type: "message",
    };

    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      this.messageQueue.push(payload);
      if (!this.socket) this._connect();
    } else {
      this.socket.send(JSON.stringify(payload));
    }
  }

  _scrollToBottom() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.elements.wrapper.scrollTop = this.elements.wrapper.scrollHeight;
      });
    });
  }
}
