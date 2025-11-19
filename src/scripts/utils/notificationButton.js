import pushNotificationManager from './notification.js';

class NotificationButton {
  async render() {
    const status = await pushNotificationManager.getSubscriptionStatus();
    
    if (!status.supported) {
      return '';
    }

    const isSubscribed = status.subscribed;
    
    return `
      <div class="notification-controls">
        <button id="notification-toggle" class="btn-notification ${isSubscribed ? 'active' : ''}">
          <span class="icon">${isSubscribed ? '🔔' : '🔕'}</span>
          <span class="text">${isSubscribed ? 'Notifications ON' : 'Enable Notifications'}</span>
        </button>
        ${isSubscribed ? `
          <button id="test-notification" class="btn-test" title="Test notification">
            🧪
          </button>
        ` : ''}
      </div>
    `;
  }

  async afterRender() {
    const toggleBtn = document.getElementById('notification-toggle');
    const testBtn = document.getElementById('test-notification');

    if (toggleBtn) {
      toggleBtn.addEventListener('click', async () => {
        const status = await pushNotificationManager.getSubscriptionStatus();
        
        if (status.subscribed) {
          if (confirm('Disable push notifications?')) {
            await pushNotificationManager.unsubscribe();
            location.reload();
          }
        } else {
          try {
            await pushNotificationManager.subscribe();
            
            // Show welcome notification
            setTimeout(async () => {
              const registration = await navigator.serviceWorker.ready;
              await registration.showNotification('Welcome! 🎉', {
                body: 'You will now receive story updates!',
                icon: './public/images/favicon.png',
                vibrate: [200, 100, 200],
                tag: 'welcome'
              });
            }, 500);
            
            location.reload();
          } catch (error) {
            alert('Failed to enable notifications: ' + error.message);
          }
        }
      });
    }

    if (testBtn) {
      testBtn.addEventListener('click', async () => {
        try {
          await pushNotificationManager.showTestNotification();
        } catch (error) {
          alert('Test failed: ' + error.message);
        }
      });
    }
  }
}

export default NotificationButton;