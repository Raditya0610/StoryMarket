import 'regenerator-runtime/runtime';
import '../styles/styles.css';
import App from './pages/app.js';
import RecentNotification from './pages/recentNotification.js';

const app = new App({
  content: document.getElementById('app'),
});

console.log('StoryMarket App initialized');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(registration => {
    console.log('Service Worker registered:', registration);

    registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: 'BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk' 
    }).then(subscription => {
      console.log('Subscribed to push notifications:', subscription);
    }).catch(error => {
      console.error('Push subscription failed:', error);
    });
  }).catch(error => {
    console.error('Service Worker registration failed:', error);
  });
}
