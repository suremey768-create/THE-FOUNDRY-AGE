import './styles/main.css';
import { Game } from './game/Game';
import { resolveQualityLevel } from './game/config';

/**
 * Entry point: creates the game and starts the render loop.
 *
 * Query parameters (used by automated verification, documented in
 * docs/development/TEST_REPORTS.md):
 *   ?quality=low|medium|high  — shadow/antialias/DPR preset (default medium)
 *   ?debug=1                 — expose window.__TFA__ runtime hook
 */
function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) {
    console.error('The Foundry Age: #app container not found.');
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const quality = resolveQualityLevel(params.get('quality'));
  const debug = params.has('debug') || import.meta.env.DEV;

  try {
    const game = new Game(container, { quality, debug });
    game.start();

    // Clean up GPU resources and listeners when Vite hot-swaps this module.
    if (import.meta.hot) {
      import.meta.hot.dispose(() => game.dispose());
    }
  } catch (error) {
    console.error('The Foundry Age: failed to start.', error);
    const notice = document.createElement('div');
    notice.className = 'webgl-fallback';
    notice.textContent = 'This prototype requires a browser with WebGL support.';
    container.appendChild(notice);
  }
}

bootstrap();
