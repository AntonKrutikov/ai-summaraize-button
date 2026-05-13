(function () {
  const script =
    document.currentScript ||
    document.querySelector('script[src*="summarize-button.js"]');

  let endpoint = null;
  if (script && script.src) {
    try {
      endpoint = new URL(script.src, location.href).searchParams.get('endpoint');
    } catch (_) {}
  }
  if (!endpoint) {
    console.error(
      '[summarize-button] No endpoint provided. Add ?endpoint=... to the script src.'
    );
  }

  const TEMPLATE = `
    <style>
      :host { display: inline-block; font-family: inherit; }
      .wrapper { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
      button {
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        font-family: inherit;
        transition: opacity 0.15s ease, transform 0.05s ease;
      }
      button:hover:not(:disabled) { opacity: 0.92; }
      button:active:not(:disabled) { transform: scale(0.98); }
      button:disabled { opacity: 0.5; cursor: not-allowed; }
      .summary {
        font-size: 14px;
        line-height: 1.45;
        color: #1f2937;
        background: #f3f4f6;
        padding: 8px 12px;
        border-radius: 6px;
        border-left: 3px solid #8b5cf6;
        max-width: 640px;
      }
      .summary.error {
        color: #b91c1c;
        background: #fee2e2;
        border-left-color: #ef4444;
      }
      .summary.loading {
        color: #6b7280;
        font-style: italic;
      }
      .summary.loading::after {
        content: '.';
        display: inline-block;
        width: 1em;
        text-align: left;
        animation: dots 1.2s steps(3, end) infinite;
      }
      @keyframes dots {
        0%   { content: '.'; }
        33%  { content: '..'; }
        66%  { content: '...'; }
        100% { content: '.'; }
      }
    </style>
    <div class="wrapper">
      <button type="button">✨ Summarize with AI</button>
    </div>
  `;

  class SummarizeButton extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = TEMPLATE;
      this._button = root.querySelector('button');
      this._wrapper = root.querySelector('.wrapper');
      this._button.addEventListener('click', () => this._summarize());

      if (!endpoint) {
        this._button.disabled = true;
        this._showSummary('Configuration error: endpoint not set.', { error: true });
      }
    }

    _resolveSourceText() {
      const selector = this.getAttribute('source');
      let el = null;
      if (selector) {
        el =
          (this.parentElement && this.parentElement.querySelector(selector)) ||
          document.querySelector(selector);
      } else {
        el = this.previousElementSibling;
      }
      return el ? el.textContent.trim() : '';
    }

    _showSummary(text, opts = {}) {
      const existing = this.shadowRoot.querySelector('.summary');
      if (existing) existing.remove();
      const div = document.createElement('div');
      let cls = 'summary';
      if (opts.error) cls += ' error';
      if (opts.loading) cls += ' loading';
      div.className = cls;
      div.textContent = text;
      this._wrapper.appendChild(div);
    }

    async _summarize() {
      const text = this._resolveSourceText();
      if (!text) {
        this._showSummary('No text found to summarize.', { error: true });
        return;
      }

      this._button.disabled = true;
      this._showSummary('Summarizing', { loading: true });

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || `Request failed (${response.status})`);
        }
        this._showSummary(data.summary || '(empty summary)');
      } catch (err) {
        this._showSummary(err.message || 'Failed to summarize', { error: true });
      } finally {
        this._button.disabled = false;
      }
    }
  }

  if (!customElements.get('summarize-button')) {
    customElements.define('summarize-button', SummarizeButton);
  }
})();
