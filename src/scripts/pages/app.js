import routes from '../routes/routes.js';
import { getActiveRoute } from '../routes/url-parser.js';
import { AuthHelper } from '../utils/index.js';

class App {
  constructor({ content }) {
    this._content = content;
    this._routes = routes;

    this._initialRender();
  }

  _initialRender() {
    this._addSkipLink();
    this._checkInitialRoute();
    window.addEventListener('hashchange', () => {
      this._renderPage();
    });
    this._renderPage();
  }

  _addSkipLink() {
    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.className = 'skip-link';
    skipLink.textContent = 'Skip to main content';
    skipLink.setAttribute('aria-label', 'Skip to main content');
    
    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  _checkInitialRoute() {
    const url = getActiveRoute();
    const isAuthenticated = AuthHelper.isAuthenticated();

    const publicRoutes = ['/', '/login', '/register'];
    if (!isAuthenticated && !publicRoutes.includes(url)) {
      window.location.hash = '#/login';
      return;
    }
    if (isAuthenticated && publicRoutes.includes(url) && url !== '/') {
      window.location.hash = '#/home';
      return;
    }
    if (url === '/' && isAuthenticated) {
      window.location.hash = '#/home';
      return;
    }
    if (url === '/' && !isAuthenticated) {
      window.location.hash = '#/login';
      return;
    }
  }

  async _renderPage() {
    const url = getActiveRoute();
    const page = this._routes[url] || this._routes['/'];

    const isAuthenticated = AuthHelper.isAuthenticated();
    const publicRoutes = ['/', '/login', '/register'];

    if (!isAuthenticated && !publicRoutes.includes(url)) {
      window.location.hash = '#/login';
      return;
    }

    if (document.startViewTransition) {
      document.startViewTransition(async () => {
        await this._updatePage(page);
      });
    } else {
      await this._updatePage(page);
    }

    this._updatePageTitle(url);
  }

  async _updatePage(page) {

    this._content.innerHTML = '';
    this._content.id = 'main-content';
    this._content.setAttribute('tabindex', '-1');

    const html = await page.render();
    this._content.innerHTML = html;
    if (page.afterRender) {
      await page.afterRender();
    }

    this._content.focus();
  }

  _updatePageTitle(url) {
    const titles = {
      '/': 'Login - StoryMarket',
      '/login': 'Login - StoryMarket',
      '/register': 'Register - StoryMarket',
      '/home': 'Home - StoryMarket',
      '/add-story': 'Add Story - StoryMarket',
      '/favorites': 'Favorites - StoryMarket',
      '/notifications': 'Recent Notifications - StoryMarket',
    };

    document.title = titles[url] || 'StoryMarket';
  }
}

export default App;