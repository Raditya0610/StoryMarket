import LoginPage from '../pages/home/home-page.js';
import { HomePage } from '../pages/home/home-page.js';
import RegisterPage from '../pages/about/about-page.js';
import { AddStoryPage } from '../pages/about/about-page.js';
import FavoritesPage from '../pages/favorites.js';
import RecentNotification from '../pages/recentNotification.js';

const routes = {
  '/': LoginPage,
  '/login': LoginPage,
  '/register': RegisterPage,
  '/home': HomePage,
  '/add-story': AddStoryPage,
  '/favorites': FavoritesPage,
  '/notifications':RecentNotification,
};

export default routes;