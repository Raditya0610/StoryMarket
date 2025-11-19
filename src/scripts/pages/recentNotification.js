class NotificationsView {
  constructor() {
    this.storageKey = 'recent-notifications';
    this._notifications = [];
  }

  getNotifications() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  saveNotifications(list) {
    localStorage.setItem(this.storageKey, JSON.stringify(list));
  }

  static saveFromServiceWorker(notification) {
    try {
      const key = 'recent-notifications';
      const data = localStorage.getItem(key);
      const arr = data ? JSON.parse(data) : [];
      arr.unshift({
        id: Date.now(),
        ...notification,
        time: new Date().toLocaleString()
      });
      localStorage.setItem(key, JSON.stringify(arr.slice(0, 30)));
    } catch {}
  }

  render() {
    const headerHTML = `
      <nav class="navbar" role="navigation" aria-label="Notifications navigation">
        <div class="nav-content">
          <button id="backToHome" class="btn-back" aria-label="Back to home">← Back to Home</button>
          <h1 class="nav-brand">Recent Notifications</h1>
          <button id="clearAllNotifications" class="btn btn-secondary btn-sm" aria-label="Clear all notifications">
            Clear All
          </button>
        </div>
      </nav>
    `;

    const mainHTML = `
      <div class="notifications-container">
        <div class="content-wrapper">
          <aside class="sidebar" role="complementary" aria-label="Notifications list">
            <div class="sidebar-header">
              <h2 tabindex="0">Notifications</h2>
              <span id="notificationCount" class="notification-count">0 notifications</span>
            </div>
            <div id="notificationsList" class="story-list" role="list" aria-live="polite">
              <div class="loader">Loading notifications...</div>
            </div>
          </aside>
        </div>
      </div>
    `;

    return { headerHTML, mainHTML };
  }

  async afterRender() {
    this._notifications = this.getNotifications();
    this._updateUI();
    this._setupEventListeners();
  }

  _setupEventListeners() {
    document.getElementById('backToHome')?.addEventListener('click', () => {
      window.location.hash = '#/home';
    });

    document.getElementById('clearAllNotifications')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to remove all notifications?')) {
        this.saveNotifications([]);
        this._notifications = [];
        this._updateUI();
      }
    });

    this._setupNotificationItemListeners();
  }

  _setupNotificationItemListeners() {
    const removeButtons = document.querySelectorAll('.btn-remove-notification');
    removeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        const notificationId = Number(button.dataset.notifId);
        this._notifications = this._notifications.filter(n => n.id !== notificationId);
        this.saveNotifications(this._notifications);
        this._updateUI();
      });
    });

    // Add "go to" detail if desired: (assuming notification.data.storyId)
    document.querySelectorAll('.notification-item').forEach(item => {
      item.addEventListener('click', () => {
        const storyId = item.dataset.storyId;
        if (storyId) window.location.hash = `#/detail/${storyId}`;
      });
    });
  }

  _updateUI() {
    this._renderNotificationsList();
    this._updateNotificationCount();
  }

  _renderNotificationsList() {
    const notificationsList = document.getElementById('notificationsList');
    if (!notificationsList) return;
    if (this._notifications.length === 0) {
      notificationsList.innerHTML = `
        <div class="empty-state">
          <p>No notifications yet</p>
          <a href="#/home" class="btn btn-primary btn-sm">Back to Home</a>
        </div>
      `;
      return;
    }
    notificationsList.innerHTML = this._notifications.map(notif => `
      <article class="notification-item" data-story-id="${notif.data?.storyId || ''}" data-notif-id="${notif.id}" role="listitem" tabindex="0">
        <div class="notification-content">
          <b>${notif.title || '(no title)'}</b>
          <span class="notif-time">${notif.time}</span>
          <p class="notif-body">${notif.body || ''}</p>
        </div>
        <button class="btn-remove-notification" data-notif-id="${notif.id}" aria-label="Remove this notification" title="Remove">
          ❌
        </button>
      </article>
    `).join('');
    this._setupNotificationItemListeners();
  }

  _updateNotificationCount() {
    const countElement = document.getElementById('notificationCount');
    if (countElement) countElement.textContent = `${this._notifications.length} notification${this._notifications.length !== 1 ? 's' : ''}`;
  }

  cleanup() {}
}

// Use single instance like FavoritesPage
let viewInstance = null;

const NotificationsPage = {
  async render() {
    viewInstance = new NotificationsView();
    const { headerHTML, mainHTML } = viewInstance.render();
    const header = document.getElementById('app-header');
    const main = document.getElementById('main-content');
    const footer = document.getElementById('app-footer');
    if (header) header.innerHTML = headerHTML;
    if (main) main.innerHTML = mainHTML;
    if (footer) footer.style.display = 'block';
    return mainHTML;
  },

  async afterRender() {
    if (viewInstance) {
      await viewInstance.afterRender();
      window.addEventListener('hashchange', () => {
        viewInstance.cleanup();
        viewInstance = null;
      }, { once: true });
    }
  }
};

export default NotificationsPage;