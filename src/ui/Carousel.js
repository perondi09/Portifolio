export class Carousel {
  constructor() {
    this.filmstrip = document.getElementById('projects-strip');
    this.btnPrev = document.getElementById('btn-prev');
    this.btnNext = document.getElementById('btn-next');

    this.projects = [];
    this.currentIndex = 0;

    this.setupEventListeners();
    this.loadProjects();
  }

  setupEventListeners() {
    this.btnNext.addEventListener('click', () => this.moveNext());
    this.btnPrev.addEventListener('click', () => this.movePrev());
  }

  async loadProjects() {
    const githubUrl = 'https://api.github.com/users/perondi09/repos?sort=created&direction=desc';

    try {
      const response = await fetch(githubUrl);
      this.projects = await response.json();
      this.render();
    } catch (error) {
      console.error('Erro ao buscar projetos:', error);
      this.filmstrip.innerHTML = '<p>Não foi possível carregar os projetos.</p>';
    }
  }

  render() {
    this.filmstrip.innerHTML = '';

    if (this.projects.length === 0) {
      this.filmstrip.innerHTML = '<p>Nenhum projeto encontrado.</p>';
      return;
    }

    this.projects.forEach(project => {
      const slide = document.createElement('div');
      slide.className = 'projeto-slide';
      slide.innerHTML = `
        <h3>${project.name}</h3>
        <p>${project.description || 'Este projeto não possui uma descrição.'}</p>
        <a href="${project.html_url}" target="_blank">Ver no GitHub</a>
      `;
      this.filmstrip.appendChild(slide);
    });
  }

  moveNext() {
    if (this.projects.length > 0) {
      this.currentIndex = (this.currentIndex + 1) % this.projects.length;
      this.updatePosition();
    }
  }

  movePrev() {
    if (this.projects.length > 0) {
      this.currentIndex = (this.currentIndex - 1 + this.projects.length) % this.projects.length;
      this.updatePosition();
    }
  }

  updatePosition() {
    const offset = this.currentIndex * -100;
    this.filmstrip.style.transform = `translateX(${offset}%)`;
  }
}