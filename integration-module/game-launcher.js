class GameLauncher extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._listeners = [];
        this._isOpen = false;
        this._iframe = null;
        this._spinner = null;
        this._overlay = null;
        this._scrollY = 0;
        this._originalStyles = {};
    }

    connectedCallback() {
        const src = this.getAttribute('src');
        if (!src) {
            console.error('GameLauncher: атрибут src не указан');
            return;
        }
        this.src = src;
        this.open();
    }

    disconnectedCallback() {
        this.close();
    }

    open() {
        if (this._isOpen) return;
        this._isOpen = true;
        this._scrollY = window.pageYOffset || document.documentElement.scrollTop;
        this._lockScroll();
        this._buildModal();
        this._loadIframe();
        this._startListening();
    }

    close() {
        if (!this._isOpen) return;
        this._isOpen = false;
        this._removeModal();
        this._unlockScroll();
        this._cleanup();
    }

    _lockScroll() {
        const html = document.documentElement;
        const body = document.body;
        this._originalStyles = {
            htmlOverflow: html.style.overflow,
            bodyOverflow: body.style.overflow,
            htmlPosition: html.style.position,
            bodyPosition: body.style.position,
            htmlHeight: html.style.height,
            bodyHeight: body.style.height,
            htmlWidth: html.style.width,
            bodyWidth: body.style.width,
            htmlTouchAction: html.style.touchAction,
            bodyTouchAction: body.style.touchAction,
            htmlOverscroll: html.style.overscrollBehavior,
            bodyOverscroll: body.style.overscrollBehavior,
        };
        html.style.overflow = 'hidden';
        body.style.overflow = 'hidden';
        html.style.position = 'fixed';
        body.style.position = 'fixed';
        html.style.height = '100%';
        body.style.height = '100%';
        html.style.width = '100%';
        body.style.width = '100%';
        html.style.touchAction = 'none';
        body.style.touchAction = 'none';
        html.style.overscrollBehavior = 'none';
        body.style.overscrollBehavior = 'none';
        window.scrollTo(0, this._scrollY);

        const prevent = (e) => {
            e.preventDefault();
            e.stopPropagation();
            return false;
        };
        const events = [
            { target: window, type: 'wheel' },
            { target: window, type: 'touchmove' },
            { target: window, type: 'scroll' },
            { target: window, type: 'mousewheel' },
            { target: window, type: 'DOMMouseScroll' },
            { target: document, type: 'keydown' },
            { target: document, type: 'keyup' },
            { target: document, type: 'touchstart' },
        ];
        events.forEach(({ target, type }) => {
            target.addEventListener(type, prevent, { passive: false, capture: true });
            this._listeners.push({ target, type, handler: prevent, options: { passive: false, capture: true } });
        });

        const style = document.createElement('style');
        style.id = 'game-launcher-lock-style';
        style.textContent = `
            * {
                user-select: none !important;
                -webkit-user-select: none !important;
                -webkit-touch-callout: none !important;
            }
        `;
        document.head.appendChild(style);
        this._listeners.push({ target: document.head, type: 'style', handler: style });
    }

    _unlockScroll() {
        const html = document.documentElement;
        const body = document.body;
        const styles = this._originalStyles;
        html.style.overflow = styles.htmlOverflow || '';
        body.style.overflow = styles.bodyOverflow || '';
        html.style.position = styles.htmlPosition || '';
        body.style.position = styles.bodyPosition || '';
        html.style.height = styles.htmlHeight || '';
        body.style.height = styles.bodyHeight || '';
        html.style.width = styles.htmlWidth || '';
        body.style.width = styles.bodyWidth || '';
        html.style.touchAction = styles.htmlTouchAction || '';
        body.style.touchAction = styles.bodyTouchAction || '';
        html.style.overscrollBehavior = styles.htmlOverscroll || '';
        body.style.overscrollBehavior = styles.bodyOverscroll || '';
        window.scrollTo(0, this._scrollY);
        const style = document.getElementById('game-launcher-lock-style');
        if (style) style.remove();
    }

    _buildModal() {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(200, 200, 200, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 999999;
            touch-action: none;
            user-select: none;
            -webkit-user-select: none;
        `;
        this._overlay = overlay;

        const container = document.createElement('div');
        container.style.cssText = `
            position: relative;
            width: 100%;
            height: 100%;
            max-width: 100%;
            max-height: 100%;
            background: #fff;
        `;

        const iframe = document.createElement('iframe');
        iframe.style.cssText = `
            width: 100%;
            height: 100%;
            border: none;
            display: none;
        `;
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals');
        this._iframe = iframe;

        const spinner = document.createElement('div');
        spinner.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 60px;
            height: 60px;
            border: 6px solid #ccc;
            border-top-color: #3498db;
            border-radius: 50%;
            animation: game-launcher-spin 1s linear infinite;
            z-index: 10;
        `;
        this._spinner = spinner;

        const style = document.createElement('style');
        style.textContent = `
            @keyframes game-launcher-spin {
                to { transform: translate(-50%, -50%) rotate(360deg); }
            }
        `;

        this.shadowRoot.appendChild(style);
        this.shadowRoot.appendChild(overlay);
        overlay.appendChild(container);
        container.appendChild(iframe);
        container.appendChild(spinner);
    }

    _removeModal() {
        this.shadowRoot.innerHTML = '';
        this._overlay = null;
        this._iframe = null;
        this._spinner = null;
    }

    _loadIframe() {
        if (this._iframe) {
            this._iframe.src = this.src;
        }
    }

    _startListening() {
        const handler = (event) => {
            const data = event.data;
            if (!data || typeof data !== 'object') return;
            if (data.type === 'ready') {
                if (this._iframe) this._iframe.style.display = 'block';
                if (this._spinner) this._spinner.style.display = 'none';
            } else if (data.type === 'close') {
                this.close();
                this.remove();
            }
        };
        window.addEventListener('message', handler);
        this._listeners.push({ target: window, type: 'message', handler });
    }

    _cleanup() {
        this._listeners.forEach(({ target, type, handler, options }) => {
            if (options) {
                target.removeEventListener(type, handler, options);
            } else {
                target.removeEventListener(type, handler);
            }
        });
        this._listeners = [];
    }
}

customElements.define('game-launcher', GameLauncher);