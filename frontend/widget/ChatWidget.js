export default class ChatWidget {
  constructor({
    wsUrl,
    baseUrl,
    userType,
    title = "پشتیبانی آنلاین",
    subtitle = "پاسخگوی سوالات شما هستیم",
    primaryColor = "#7c3aed",
    apiUrl = "http://192.168.61.180:8000/api/v1/chat/sessions",
  }) {
    this.baseUrl = baseUrl;
    this.wsUrl = wsUrl || `ws://${baseUrl}/ws/chat/`;
    this.apiUrl = `http://${baseUrl}/api/v1/chat/sessions`;
    this.title = title;
    this.userType = userType;
    this.subtitle = subtitle;
    this.primaryColor = primaryColor;

    this.visitorToken = localStorage.getItem("chat_visitor_token");
    this.accessToken = null;

    this.socket = null;
    this.isOpen = false;
    this.isDark = false;
    this.elements = {};
    this.messageQueue = [];
    this.typingInterval = null;

    this.onlineAdmins = 0;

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

    await this._fetchOnlineAdmins();
    setInterval(() => {
      this._fetchOnlineAdmins();
    }, 10000);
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
        --cw-primary-rgb: 124, 58, 237;
        --cw-surface: rgba(255, 255, 255, 0.58);
        --cw-surface-strong: rgba(255, 255, 255, 0.72);
        --cw-surface-soft: rgb(226 222 222 / 32%);
        --cw-border: rgba(255, 255, 255, 0.42);
        --cw-border-soft: rgba(255, 255, 255, 0.22);
        --cw-text: #111827;
        --cw-text-muted: #6b7280;
        --cw-input-bg: rgba(255, 255, 255, 0.72);
        --cw-msg-received: rgba(255, 255, 255, 0.52);
        --cw-shadow: 0 30px 80px rgba(15, 23, 42, 0.18);
        --cw-shadow-soft: 0 16px 40px rgba(15, 23, 42, 0.12);
        --cw-icon-color: #374151;
        --cw-wrapper-bg: linear-gradient(180deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.08) 100%);
        --cw-success-bg: rgba(34, 197, 94, 0.10);
        --cw-success-text: #166534;
        --cw-success-border: rgba(34, 197, 94, 0.25);
        --cw-error-bg: rgba(239, 68, 68, 0.10);
        --cw-error-text: #b91c1c;
        --cw-error-border: rgba(239, 68, 68, 0.25);
      }

      .cw-dark-theme {
        --cw-surface: rgba(17, 25, 40, 0.66);
        --cw-surface-strong: rgba(17, 25, 40, 0.78);
        --cw-surface-soft: rgba(17, 25, 40, 0.46);
        --cw-border: rgba(255, 255, 255, 0.12);
        --cw-border-soft: rgba(255, 255, 255, 0.08);
        --cw-text: #f9fafb;
        --cw-text-muted: #ebebebff;
        --cw-input-bg: rgba(255, 255, 255, 0.06);
        --cw-msg-received: rgba(255, 255, 255, 0.08);
        --cw-shadow: 0 28px 90px rgba(0, 0, 0, 0.42);
        --cw-shadow-soft: 0 12px 36px rgba(0, 0, 0, 0.25);
        --cw-icon-color: #e5e7eb;
        --cw-wrapper-bg: linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%);
        --cw-success-bg: rgba(34, 197, 94, 0.16);
        --cw-success-text: #86efac;
        --cw-success-border: rgba(34, 197, 94, 0.35);
        --cw-error-bg: rgba(239, 68, 68, 0.16);
        --cw-error-text: #fca5a5;
        --cw-error-border: rgba(239, 68, 68, 0.35);
      }

      .cw-hidden {
        display: none !important;
      }

      .cw-container {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        font-family: isans, sans-serif;
        direction: rtl;
        color: var(--cw-text);
      }

      .cw-launcher {
        width: 66px;
        height: 66px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2;
        border: 1px solid rgba(255,255,255,0.32);
        background:
          radial-gradient(circle at 30% 20%, rgba(255,255,255,0.45), transparent 38%),
          linear-gradient(135deg, rgba(var(--cw-primary-rgb), 0.95), rgba(99, 102, 241, 0.95));
        box-shadow:
          0 18px 36px rgba(124, 58, 237, 0.28),
          inset 0 1px 0 rgba(255,255,255,0.35);
        backdrop-filter: blur(20px) saturate(180%);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        transition: transform 0.35s cubic-bezier(.22,1,.36,1), box-shadow 0.35s ease;
      }

      .cw-launcher:hover {
        transform: translateY(-4px) scale(1.04);
        box-shadow:
          0 24px 42px rgba(124, 58, 237, 0.34),
          inset 0 1px 0 rgba(255,255,255,0.4);
      }

      .cw-launcher svg {
        width: 30px;
        height: 30px;
        fill: #fff;
        transition: transform 0.28s ease, opacity 0.28s ease;
      }

      .cw-window {
        width: 390px;
        height: 640px;
        max-width: calc(100vw - 32px);
        max-height: calc(100vh - 140px);
        background: var(--cw-surface);
        backdrop-filter: blur(28px) saturate(180%);
        -webkit-backdrop-filter: blur(28px) saturate(180%);
        border: 1px solid var(--cw-border);
        border-radius: 30px;
        box-shadow: var(--cw-shadow);
        display: flex;
        flex-direction: column;
        position: absolute;
        opacity: 0;
        transform: translateY(20px) scale(0.96);
        pointer-events: none;
        transition: all 0.42s cubic-bezier(.22,1,.36,1);
        overflow: hidden;
        z-index: 100;
        right: 0;
        bottom: 84px;
      }


      .cw-window::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at top right, rgba(255,255,255,0.35), transparent 30%),
          radial-gradient(circle at bottom left, rgba(var(--cw-primary-rgb), 0.10), transparent 28%);
        pointer-events: none;
      }

      .cw-window.cw-active {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: all;
      }

      .cw-header {
        position: relative;
        z-index: 1;
        padding: 18px 18px 14px;
        background: var(--cw-surface-soft);
        border-bottom: 1px solid var(--cw-border-soft);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .cw-header-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .cw-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        color: var(--cw-text);
      }

      .cw-header p {
        margin: 0;
        font-size: 12.5px;
        color: var(--cw-text-muted);
        font-weight: 500;
      }

      .header-btn-wrapper {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .cw-theme-btn,
      .cw-close-btn {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 1px solid var(--cw-border);
        background: rgba(255,255,255,0.14);
        color: var(--cw-icon-color);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        transition: transform 0.25s ease, background 0.25s ease, border-color 0.25s ease;
      }

      .cw-theme-btn:hover,
      .cw-close-btn:hover {
        transform: scale(1.04);
        background: rgba(255,255,255,0.22);
      }

      .cw-theme-btn svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .cw-close-btn {
        font-size: 20px;
        line-height: 1;
      }

      .admin-name {
        position: relative;
        z-index: 1;
        display: none;
        margin: 10px 16px 0;
        padding: 10px 14px;
        border-radius: 16px;
        background: rgba(255,255,255,0.26);
        border: 1px solid var(--cw-border-soft);
        color: var(--cw-text-muted);
        font-size: 12.5px;
        text-align: center;
        box-shadow: var(--cw-shadow-soft);
      }

      .admin-name span {
        color: var(--cw-primary);
        font-weight: 800;
      }

      .cw-auth-form {
        position: relative;
        z-index: 1;
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 22px 20px 20px;
        gap: 14px;
      }

      .cw-auth-form p {
        color: var(--cw-text);
        font-size: 14px;
        text-align: center;
        margin: 0 0 6px;
        line-height: 1.9;
      }

      .cw-form-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .cw-auth-input,
      .cw-input {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid transparent;
        border-radius: 18px;
        padding: 13px 16px;
        outline: none;
        font-size: 14px;
        font-family: inherit;
        background: var(--cw-input-bg);
        color: var(--cw-text);
        text-align: right;
        direction: rtl;
        box-shadow:
          inset 0 1px 0 rgba(255,255,255,0.35),
          0 8px 20px rgba(15, 23, 42, 0.06);
        transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
      }

      .cw-auth-input:focus,
      .cw-input:focus {
        border-color: rgba(var(--cw-primary-rgb), 0.45);
        box-shadow:
          0 0 0 4px rgba(var(--cw-primary-rgb), 0.12),
          inset 0 1px 0 rgba(255,255,255,0.35);
      }
          .cw-auth-input::placeholder {
            color: var(--cw-text);
          }

      .cw-auth-btn {
        background:
          linear-gradient(135deg, rgba(var(--cw-primary-rgb), 1), rgba(99, 102, 241, 1));
        color: #fff;
        border: none;
        padding: 13px;
        border-radius: 18px;
        font-family: inherit;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.2s ease, opacity 0.25s ease, box-shadow 0.25s ease;
        margin-top: 6px;
        box-shadow: 0 14px 28px rgba(var(--cw-primary-rgb), 0.28);
      }

      .cw-auth-btn:hover:not(:disabled) {
        transform: translateY(-1px);
      }

      .cw-auth-btn:active:not(:disabled) {
        transform: scale(0.985);
      }

      .cw-auth-btn:disabled {
        opacity: 0.75;
        cursor: not-allowed;
      }

      .message-wrapper {
        position: relative;
        z-index: 1;
        flex: 1;
        min-height: 0;
        overflow: auto;
        background: var(--cw-wrapper-bg);
      }

      .cw-messages {
        min-height: 100%;
        padding: 18px 16px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
        scroll-behavior: smooth;
      }

      .cw-messages::-webkit-scrollbar,
      .message-wrapper::-webkit-scrollbar {
        width: 6px;
      }

      .cw-messages::-webkit-scrollbar-track,
      .message-wrapper::-webkit-scrollbar-track {
        background: transparent;
      }

      .cw-messages::-webkit-scrollbar-thumb,
      .message-wrapper::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.35);
        border-radius: 999px;
      }

      .wrapper {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .cw-msg {
        max-width: 84%;
        width: fit-content !important;
        padding: 12px 15px;
        border-radius: 20px;
        font-size: 14px;
        line-height: 1.9;
        word-wrap: break-word;
        white-space: pre-wrap;
        animation: cw-fade-in 0.34s cubic-bezier(.22,1,.36,1);
        box-shadow: var(--cw-shadow-soft);
      }

      .cw-msg.cw-sent {
        align-self: flex-start;
        color: #fff;
        background:
          linear-gradient(135deg, rgba(var(--cw-primary-rgb), 0.96), rgba(99, 102, 241, 0.96));
        border-bottom-right-radius: 7px;
        animation: cw-msg-in-sent 0.34s cubic-bezier(.22,1,.36,1);
      }

      .cw-msg.cw-received {
        align-self: flex-end;
        color: var(--cw-text);
        background: var(--cw-msg-received);
        border: 1px solid var(--cw-border);
        border-bottom-left-radius: 7px;
        animation: cw-msg-in-received 0.34s cubic-bezier(.22,1,.36,1);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }

      .cw-typing {
        position: sticky;
        bottom: 0;
        z-index: 2;
        margin: 0 14px 12px;
        width: fit-content;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 9px 12px;
        border-radius: 16px;
        background: rgba(255,255,255,0.34);
        border: 1px solid var(--cw-border);
        color: var(--cw-text-muted);
        font-size: 12px;
        box-shadow: var(--cw-shadow-soft);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
      }

      .cw-dot {
        width: 6px;
        height: 6px;
        background: var(--cw-text-muted);
        border-radius: 50%;
        animation: cw-bounce 1.4s infinite ease-in-out;
      }

      .cw-dot:nth-child(2) {
        animation-delay: 0.2s;
      }

      .cw-dot:nth-child(3) {
        animation-delay: 0.4s;
      }

      .cw-input-area {
        position: relative;
        z-index: 1;
        padding: 14px 14px 16px;
        border-top: 1px solid var(--cw-border-soft);
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--cw-surface-soft);
      }

      .cw-tools {
        display: flex;
        gap: 6px;
      }

      .cw-tool-btn {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: rgba(255,255,255,0.14);
        border: 1px solid var(--cw-border);
        cursor: pointer;
        color: var(--cw-icon-color);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
      }

      .cw-tool-btn:hover {
        transform: scale(1.03);
        background: rgba(255,255,255,0.22);
        color: var(--cw-primary);
      }

      .cw-tool-btn svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .cw-input {
        flex: 1;
        min-width: 0;
        border-radius: 999px;
        padding: 12px 16px;
      }

      .cw-send-btn {
        width: 44px;
        height: 44px;
        min-width: 44px;
        border-radius: 50%;
        border: 1px solid rgba(255,255,255,0.28);
        cursor: pointer;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: scaleX(-1);
        background:
          linear-gradient(135deg, rgba(var(--cw-primary-rgb), 1), rgba(99, 102, 241, 1));
        box-shadow: 0 14px 28px rgba(var(--cw-primary-rgb), 0.25);
        transition: transform 0.2s ease, box-shadow 0.25s ease, opacity 0.2s ease;
      }

      .cw-send-btn:hover {
        box-shadow: 0 18px 34px rgba(var(--cw-primary-rgb), 0.32);
      }

      .cw-send-btn:active {
        transform: scaleX(-1) scale(0.94);
      }

      .cw-send-btn svg {
        width: 19px;
        height: 19px;
        fill: currentColor;
      }

      .disabled-box {
        pointer-events: none;
        opacity: 0.72;
      }

      .cw-input-error {
        border-color: #ef4444 !important;
        box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.12) !important;
      }

      .cw-error-text {
        min-height: 18px;
        font-size: 12px;
        color: #ef4444;
        padding-right: 4px;
        line-height: 1.5;
      }

      .cw-alert {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 16px;
        font-size: 13px;
        line-height: 1.9;
        margin-bottom: 8px;
        animation: cw-fade-in 0.25s ease;
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
      }

      .cw-alert-error {
        background: var(--cw-error-bg);
        color: var(--cw-error-text);
        border: 1px solid var(--cw-error-border);
      }

      .cw-alert-success {
        background: var(--cw-success-bg);
        color: var(--cw-success-text);
        border: 1px solid var(--cw-success-border);
      }

      .cw-alert-icon {
        font-size: 16px;
        line-height: 1.2;
        margin-top: 1px;
      }

      .cw-global-alert {
        margin-bottom: 8px;
      }

      @keyframes cw-bounce {
        0%, 80%, 100% {
          transform: scale(0.25);
          opacity: 0.45;
        }
        40% {
          transform: scale(1);
          opacity: 1;
        }
      }

      @keyframes cw-fade-in {
        from {
          opacity: 0;
          transform: translateY(12px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes cw-msg-in-sent {
        0% {
          opacity: 0;
          transform: translateY(10px) translateX(-8px) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(0) translateX(0) scale(1);
        }
      }

      @keyframes cw-msg-in-received {
        0% {
          opacity: 0;
          transform: translateY(10px) translateX(8px) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(0) translateX(0) scale(1);
        }
      }

      @media (max-width: 480px) {
        .cw-container {
          inset: 0;
          width: 100%;
          height: 100%;
          right: 0;
          bottom: 0;
        }

        .cw-launcher {
          right: 16px;
          bottom: 16px;
          width: 58px;
          height: 58px;
        }

        .cw-window {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100dvh !important;
          max-width: 100vw !important;
          max-height: 100dvh !important;
          border-radius: 0 !important;
          right: 0 !important;
          left: 0 !important;
          top: 0 !important;
          bottom: 0 !important;
          transform: translateY(20px) scale(1) !important;
        }

        .cw-window.cw-active {
          transform: translateY(0) scale(1) !important;
        }

        .cw-header {
          padding: 16px;
        }

        .cw-auth-form {
          padding: 20px 16px 16px;
        }

        .message-wrapper {
          min-height: 0 !important;
          flex: 1;
          height: auto;
        }

        .cw-messages {
          padding: 16px 14px 12px;
        }

        .cw-msg {
          max-width: 90% !important;
          font-size: 14px;
        }

        .cw-input-area {
          padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
          direction: rtl;
          text-align: right;
        }
      }

    .cw-online-admins {
      margin-top: 4px;
      font-size: 12px;
      font-weight: 700;
      color: #22c55e;
      display: flex;
      align-items: center;
      gap: 4px;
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

          <div class="cw-online-admins" id="cw-online-admins">
            🟢 0 ادمین آنلاین
          </div>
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
          شما در حال گفت‌وگو با هستید
        </p>

        <div class="cw-auth-form cw-hidden" id="cw-auth-form">
          <div id="cw-global-alert"></div>

          <p>برای شروع گفتگو، لطفاً اطلاعات زیر را تکمیل کنید.</p>

          <div class="cw-form-group">
            <input type="text" id="cw-auth-name" class="cw-auth-input" placeholder="نام و نام خانوادگی">
            <div class="cw-error-text" id="cw-name-error"></div>
          </div>

          <div class="cw-form-group">
            <input type="email" id="cw-auth-email" class="cw-auth-input" placeholder="ایمیل " dir="ltr">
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
      onlineAdmins: container.querySelector("#cw-online-admins"),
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

      if (data.type === "typing") {

        if (data.sender_type === "admin") {
          this._showAdminTyping(data.is_typing);
        }
        return;
      }

      if (data.type === "closed") {
        this.elements.adminNameBox.style.display = "none";
      }

      if (data.message && data.sender_type !== this.userType) {
        if (data.sender_name) {
          this.adminName = data.sender_name;
          this.elements.adminNameBox.style.display = "block";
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

  // active admins
  async _fetchOnlineAdmins() {
    try {
      const response = await fetch(
        `http://${this.baseUrl}/api/v1/chat/get-online-users`,
      );

      if (!response.ok) return;

      const data = await response.json();
      console.log(data);

      const count = data.online_users || 0;

      this.onlineAdmins = count;

      if (this.elements.onlineAdmins) {
        this.elements.onlineAdmins.innerHTML = `🟢 ${count} ادمین آنلاین`;
      }
    } catch (error) {
      console.error("online admins error:", error);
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
