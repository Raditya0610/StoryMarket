import 'regenerator-runtime/runtime';
import '../styles/styles.css';
import App from './pages/app.js';
import RecentNotification from './pages/recentNotification.js';

const app = new App({
  content: document.getElementById('app'),
});

console.log('StoryMarket App initialized');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'PUSH_RECEIVED') {
      RecentNotification.saveFromServiceWorker(event.data.notification);
    }
  });
}