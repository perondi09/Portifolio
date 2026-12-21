import { Character } from './Character.js';
import { Carousel } from '../ui/Carousel.js';

export class Game {
  constructor() {
    this.worldElement = document.getElementById('game-world');
    this.character = new Character(
      document.getElementById('character'),
      window.innerWidth
    );
    this.carousel = new Carousel();

    this.maxScenes = 3;
    this.setupControls();
    this.startGameLoop();
  }

  setupControls() {
    window.addEventListener('keydown', (event) => {
      this.character.handleKeyDown(event.key);
    });

    window.addEventListener('keyup', (event) => {
      this.character.handleKeyUp(event.key);
    });
  }

  updateScene() {
    const sceneOffset = this.character.getCurrentScene() * window.innerWidth;
    this.worldElement.style.transform = `translateX(-${sceneOffset}px)`;
  }

  startGameLoop() {
    const loop = () => {
      this.character.update(this.maxScenes);
      this.character.checkBoundaries();
      this.updateScene();
      requestAnimationFrame(loop);
    };
    loop();
  }
}

