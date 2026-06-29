// Composant custom <pwa-camera-modal> compatible Capacitor Camera 8.
// Respecte le contrat attendu : facingMode, componentOnReady(), present(),
// dismiss(), et l'evenement onPhoto (detail = Blob | null | Error).
// Utilise navigator.mediaDevices.getUserMedia pour acceder a la webcam.

export class PwaCameraModal extends HTMLElement {
  public facingMode: 'user' | 'environment' = 'environment';

  private stream: MediaStream | null = null;
  private videoEl!: HTMLVideoElement;
  private root: ShadowRoot;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
  }

  // Capacitor attend cette methode avant present().
  public componentOnReady(): Promise<void> {
    return Promise.resolve();
  }

  public async present(): Promise<void> {
    this.render();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.facingMode },
        audio: false,
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();
    } catch (err) {
      this.emitPhoto(err instanceof Error ? err : new Error('Camera error'));
    }
  }

  public dismiss(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
  }

  private emitPhoto(detail: Blob | null | Error): void {
    this.dispatchEvent(new CustomEvent('onPhoto', { detail }));
  }

  private capture(): void {
    const canvas = document.createElement('canvas');
    canvas.width = this.videoEl.videoWidth;
    canvas.height = this.videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.emitPhoto(new Error('Canvas context unavailable'));
      return;
    }
    ctx.drawImage(this.videoEl, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      this.emitPhoto(blob ?? new Error('Capture failed'));
    }, 'image/jpeg', 1.0);
  }

  private render(): void {
    this.root.innerHTML = `
      <style>
        .backdrop {
          position: fixed; inset: 0; z-index: 99999;
          background: #000; display: flex; flex-direction: column;
          align-items: center; justify-content: center;
        }
        video { max-width: 100%; max-height: 80%; }
        .controls {
          position: absolute; bottom: 24px; left: 0; right: 0;
          display: flex; justify-content: center; align-items: center; gap: 32px;
        }
        button {
          border: none; border-radius: 50%; width: 64px; height: 64px;
          background: #fff; cursor: pointer; font-size: 14px;
        }
        .close { background: rgba(255,255,255,0.3); color: #fff; }
      </style>
      <div class="backdrop">
        <video autoplay playsinline></video>
        <div class="controls">
          <button class="close" id="close">X</button>
          <button id="shoot"></button>
        </div>
      </div>
    `;
    this.videoEl = this.root.querySelector('video') as HTMLVideoElement;
    (this.root.querySelector('#shoot') as HTMLButtonElement).addEventListener('click', () => this.capture());
    (this.root.querySelector('#close') as HTMLButtonElement).addEventListener('click', () => this.emitPhoto(null));
  }
}

if (!customElements.get('pwa-camera-modal')) {
  customElements.define('pwa-camera-modal', PwaCameraModal);
}
