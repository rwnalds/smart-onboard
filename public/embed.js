(function (window) {
  const SmartOnboard = {
    init: function (options) {
      if (!options || !options.slug || !options.selector) {
        console.error(
          "SmartOnboard: Missing required options (slug or selector)"
        );
        return;
      }

      this.slug = options.slug;
      this.baseUrl = options.baseUrl || "https://smart-onboard.vercel.app"; // Default base URL, can be overridden

      const buttons = document.querySelectorAll(options.selector);
      buttons.forEach((button) => {
        button.addEventListener("click", (e) => {
          e.preventDefault();
          this.open();
        });
      });

      this.injectStyles();
      this.createModal();
    },

    injectStyles: function () {
      if (document.getElementById("smart-onboard-styles")) return;

      const style = document.createElement("style");
      style.id = "smart-onboard-styles";
      style.innerHTML = `
          .smart-onboard-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(4px);
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.3s ease, visibility 0.3s ease;
          }
          .smart-onboard-overlay.open {
            opacity: 1;
            visibility: visible;
          }
          .smart-onboard-modal {
            background: white;
            width: 90%;
            max-width: 800px;
            height: 85vh;
            border-radius: 16px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            position: relative;
            overflow: hidden;
            transform: scale(0.95);
            transition: transform 0.3s ease;
          }
          .smart-onboard-overlay.open .smart-onboard-modal {
            transform: scale(1);
          }
          .smart-onboard-close {
            position: absolute;
            top: 16px;
            right: 16px;
            width: 32px;
            height: 32px;
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            z-index: 10;
            transition: background 0.2s;
            font-family: sans-serif;
            font-size: 20px;
            line-height: 1;
            color: #6b7280;
          }
          .smart-onboard-close:hover {
            background: #f3f4f6;
            color: #111827;
          }
          .smart-onboard-iframe {
            width: 100%;
            height: 100%;
            border: none;
            border-radius: 16px;
          }
          @media (max-width: 640px) {
            .smart-onboard-modal {
              width: 100%;
              height: 100%;
              border-radius: 0;
            }
            .smart-onboard-iframe {
              border-radius: 0;
            }
            .smart-onboard-close {
                top: 12px;
                right: 12px;
            }
          }
        `;
      document.head.appendChild(style);
    },

    createModal: function () {
      if (document.getElementById("smart-onboard-overlay")) return;

      const overlay = document.createElement("div");
      overlay.id = "smart-onboard-overlay";
      overlay.className = "smart-onboard-overlay";

      const modal = document.createElement("div");
      modal.className = "smart-onboard-modal";

      const closeBtn = document.createElement("button");
      closeBtn.className = "smart-onboard-close";
      closeBtn.innerHTML = "&times;";
      closeBtn.setAttribute("aria-label", "Close modal");
      closeBtn.onclick = () => this.close();

      const iframe = document.createElement("iframe");
      iframe.className = "smart-onboard-iframe";
      iframe.setAttribute(
        "allow",
        "camera; microphone; fullscreen; clipboard-read; clipboard-write"
      );

      modal.appendChild(closeBtn);
      modal.appendChild(iframe);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      // Close on click outside
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          this.close();
        }
      });

      // Close on escape key
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && overlay.classList.contains("open")) {
          this.close();
        }
      });

      this.overlay = overlay;
      this.iframe = iframe;
    },

    open: function () {
      if (!this.iframe.src) {
        // Construct URL
        const scriptCurrentSrc = document.currentScript?.src;
        // If not explicit baseUrl, try to guess from script location or default
        let domain = this.baseUrl;
        if (
          !options.baseUrl &&
          scriptCurrentSrc &&
          scriptCurrentSrc.includes("/embed.js")
        ) {
          domain = new URL(scriptCurrentSrc).origin;
        }

        this.iframe.src = `${domain}/onboard/${this.slug}?mode=embed`;
      }

      this.overlay.classList.add("open");
      document.body.style.overflow = "hidden"; // Prevent scrolling
    },

    close: function () {
      this.overlay.classList.remove("open");
      document.body.style.overflow = ""; // Restore scrolling
    },
  };

  window.SmartOnboard = SmartOnboard;
})(window);
