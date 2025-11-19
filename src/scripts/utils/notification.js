import StoryAPI from '../data/api.js';
import { AuthHelper } from './index.js';

const VAPID_PUBLIC_KEY = 'BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk';

class PushNotificationManager {
  constructor() {
    this.registration = null;
    this.subscription = null;
  }

  // Convert VAPID key from base64 to Uint8Array
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Check if push notifications are supported
  isSupported() {
    return 'serviceWorker' in navigator && 
           'PushManager' in window && 
           'Notification' in window;
  }

  // Request notification permission
  async requestPermission() {
    if (!this.isSupported()) {
      throw new Error('Push notifications are not supported in this browser');
    }

    const permission = await Notification.requestPermission();
    
    if (permission !== 'granted') {
      throw new Error('Notification permission denied');
    }

    console.log('Push Notification: Permission granted');
    return permission;
  }

  // Initialize push notifications
  async initialize() {
    try {
      if (!this.isSupported()) {
        console.warn('Push notifications not supported');
        return false;
      }

      // Register service worker
      this.registration = await navigator.serviceWorker.ready;
      console.log('Push Notification: Service worker ready');

      // Check current subscription
      this.subscription = await this.registration.pushManager.getSubscription();
      
      if (this.subscription) {
        console.log('Push Notification: Already subscribed');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Push Notification: Initialization failed', error);
      return false;
    }
  }

  // Subscribe to push notifications
  async subscribe() {
    try {
      // Request permission first
      await this.requestPermission();

      // Ensure service worker is ready
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      // Check if already subscribed
      let subscription = await this.registration.pushManager.getSubscription();
      
      if (subscription) {
        console.log('Push Notification: Already subscribed');
        this.subscription = subscription;
        return subscription;
      }

      // Subscribe to push notifications
      const convertedVapidKey = this.urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      
      subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });

      console.log('Push Notification: Subscribed successfully');
      this.subscription = subscription;

      // Send subscription to server
      await this.sendSubscriptionToServer(subscription);

      return subscription;
    } catch (error) {
      console.error('Push Notification: Subscription failed', error);
      throw error;
    }
  }

  // Unsubscribe from push notifications
  async unsubscribe() {
    try {
      if (!this.subscription) {
        console.log('Push Notification: Not subscribed');
        return true;
      }

      const successful = await this.subscription.unsubscribe();
      
      if (successful) {
        console.log('Push Notification: Unsubscribed successfully');
        this.subscription = null;
        
        // Optionally remove subscription from server
        // await this.removeSubscriptionFromServer();
      }

      return successful;
    } catch (error) {
      console.error('Push Notification: Unsubscribe failed', error);
      throw error;
    }
  }

  // Send subscription to server (if your API supports it)
  async sendSubscriptionToServer(subscription) {
    try {
      const token = AuthHelper.getToken();
      
      if (!token) {
        console.warn('Push Notification: No auth token, skipping server sync');
        return;
      }

      // Store subscription in localStorage as backup
      localStorage.setItem('push-subscription', JSON.stringify(subscription));

      // If your API has endpoint for storing push subscriptions, use it here
      // Example:
      // const response = await StoryAPI.savePushSubscription(token, subscription);
      
      console.log('Push Notification: Subscription saved');
    } catch (error) {
      console.error('Push Notification: Failed to send subscription to server', error);
    }
  }

  // Get current subscription status
  async getSubscriptionStatus() {
    try {
      if (!this.isSupported()) {
        return {
          supported: false,
          permission: 'denied',
          subscribed: false
        };
      }

      const permission = Notification.permission;
      
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      const subscription = await this.registration.pushManager.getSubscription();
      
      return {
        supported: true,
        permission: permission,
        subscribed: !!subscription,
        subscription: subscription
      };
    } catch (error) {
      console.error('Push Notification: Error getting status', error);
      return {
        supported: false,
        permission: 'denied',
        subscribed: false
      };
    }
  }

  // Show a test notification
  async showTestNotification() {
    try {
      if (Notification.permission !== 'granted') {
        await this.requestPermission();
      }

      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }

      await this.registration.showNotification('Test Notification', {
        body: 'This is a test notification from StoryMarket',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        tag: 'test-notification',
        vibrate: [200, 100, 200],
        data: {
          url: '/#/home'
        },
        actions: [
          {
            action: 'view',
            title: 'View',
            icon: '/icons/view-icon.png'
          },
          {
            action: 'close',
            title: 'Close',
            icon: '/icons/close-icon.png'
          }
        ]
      });

      console.log('Push Notification: Test notification shown');
    } catch (error) {
      console.error('Push Notification: Failed to show test notification', error);
      throw error;
    }
  }
    async showStoryCreatedNotification(storyDescription, storyId = null) {
    try {
      if (Notification.permission !== 'granted') {
        console.warn('Push Notification: Permission not granted');
        return false;
      }
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }
      const title = 'Story berhasil dibuat';
      const options = {
        body: `Anda telah membuat story baru dengan deskripsi: ${storyDescription}`,
        icon: '/images/icon-192x192.png',
        badge: '/images/icon-192x192.png',
        tag: 'story-created',
        vibrate: [200, 100, 200],
        data: {
          url: storyId ? `/#/detail/${storyId}` : '/#/home',
          storyId: storyId,
          timestamp: Date.now()
        },
        actions: [
          {
            action: 'open_detail',
            title: 'Lihat Story',
            icon: '/images/icon-192x192.png'
          },
          {
            action: 'close',
            title: 'Tutup'
          }
        ]
      };
      await this.registration.showNotification(title, options);
      console.log('✅ Story notification shown');
      return true;
    } catch (error) {
      console.error('❌ Failed to show story notification:', error);
      return false;
    }
  }
  /**
   * Show notification with custom data
   * @param {Object} notificationData - Notification data following the schema
   */
  async showCustomNotification(notificationData) {
    try {
      if (Notification.permission !== 'granted') {
        console.warn('Push Notification: Permission not granted');
        return false;
      }
      if (!this.registration) {
        this.registration = await navigator.serviceWorker.ready;
      }
      const { title, options } = notificationData;
      
      const notificationOptions = {
        ...options,
        icon: options.icon || '/images/icon-192x192.png',
        badge: options.badge || '/images/icon-192x192.png',
        tag: options.tag || 'story-notification',
        vibrate: options.vibrate || [200, 100, 200],
        data: options.data || { url: '/#/home' }
      };
      await this.registration.showNotification(title, notificationOptions);
      console.log('✅ Custom notification shown');
      return true;
    } catch (error) {
      console.error('❌ Failed to show custom notification:', error);
      return false;
    }
  }
}


const pushNotificationManager = new PushNotificationManager();
export default pushNotificationManager;