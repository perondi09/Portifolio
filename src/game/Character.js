export class Character {
  constructor(element, screenWidth) {
    this.element = element;
    this.img = element.querySelector('img');
    this.screenWidth = screenWidth;
    this.maxBoundary = screenWidth - element.clientWidth;

    this.speed = 4;
    this.minBoundary = 10;

    this.currentScene = 0;
    this.relativeX = 50;
    this.isMovingLeft = false;
    this.isMovingRight = false;

    this.init();
  }

  init() {
    this.img.classList.add('flipped');
    this.updatePosition();
  }

  handleKeyDown(key) {
    if (key === 'ArrowLeft') this.isMovingLeft = true;
    if (key === 'ArrowRight') this.isMovingRight = true;
  }

  handleKeyUp(key) {
    if (key === 'ArrowLeft') this.isMovingLeft = false;
    if (key === 'ArrowRight') this.isMovingRight = false;
  }

  update(maxScenes) {
    let moved = false;

    if (this.isMovingLeft) {
      if (this.currentScene > 0 || this.relativeX > this.minBoundary) {
        this.relativeX -= this.speed;
        this.img.classList.remove('flipped');
        moved = true;
      }
    }

    if (this.isMovingRight) {
      if (this.currentScene < maxScenes - 1 || this.relativeX < this.maxBoundary) {
        this.relativeX += this.speed;
        this.img.classList.add('flipped');
        moved = true;
      }
    }

    if (moved) {
      this.updatePosition();
    }

    return moved;
  }

  updatePosition() {
    const absoluteX = (this.currentScene * this.screenWidth) + this.relativeX;
    this.element.style.left = `${absoluteX}px`;
  }

  changeScene(direction) {
    if (direction === 'next' && this.currentScene < 2) {
      this.currentScene++;
      this.relativeX = 5;
    } else if (direction === 'prev' && this.currentScene > 0) {
      this.currentScene--;
      this.relativeX = this.screenWidth - this.element.clientWidth - 5;
    }
    this.updatePosition();
  }

  checkBoundaries() {
    if (this.relativeX > this.screenWidth) {
      this.changeScene('next');
    } else if (this.relativeX < -this.element.clientWidth) {
      this.changeScene('prev');
    }
  }

  getCurrentScene() {
    return this.currentScene;
  }

  getRelativeX() {
    return this.relativeX;
  }
}