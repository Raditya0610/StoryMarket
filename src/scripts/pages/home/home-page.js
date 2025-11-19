import StoryAPI from '../../data/api.js';
import { AuthHelper, NotificationHelper } from '../../utils/index.js';
import CONFIG from '../../config.js';
import indexedDBHelper from '../../utils/indexeddb.js';
import pushNotificationManager from '../../utils/notification.js';
// LOGIN
class LoginView {
  constructor() {
    this._onLoginHandler = null;
  }

  set onLogin(handler) {
    this._onLoginHandler = handler;
  }

  render() {

    const header = document.getElementById('app-header');
    const footer = document.getElementById('app-footer');
    
    if (header) header.innerHTML = '';
    if (footer) footer.style.display = 'none';
    
    return `
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <h1 tabindex="0">Welcome to StoryMarket</h1>
            <p tabindex="0">Login to explore stories around you</p>
          </div>
          
          <form id="loginForm" class="auth-form" novalidate>
            <div class="form-group">
              <label for="email">Email Address</label>
              <input 
                type="email" 
                id="email" 
                name="email" 
                required
                aria-required="true"
                aria-describedby="email-error"
                placeholder="Enter your email"
              >
              <span id="email-error" class="error-message" role="alert"></span>
            </div>

            <div class="form-group">
              <label for="password">Password</label>
              <input 
                type="password" 
                id="password" 
                name="password" 
                required
                minlength="8"
                aria-required="true"
                aria-describedby="password-error"
                placeholder="Enter your password"
              >
              <span id="password-error" class="error-message" role="alert"></span>
            </div>

            <button 
              type="submit" 
              class="btn btn-primary"
              aria-label="Login to your account"
            >
              <span class="btn-text">Login</span>
              <span class="btn-loader" hidden aria-hidden="true"></span>
            </button>
          </form>

          <div class="auth-footer">
            <p>Don't have an account? <a href="#/register">Register here</a></p>
          </div>
        </div>
      </div>
    `;
  }

  afterRender() {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    emailInput.addEventListener('blur', () => this._validateEmail(emailInput));
    passwordInput.addEventListener('blur', () => this._validatePassword(passwordInput));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const isValid = this._validateForm(emailInput, passwordInput);
      if (!isValid) return;

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (this._onLoginHandler) {
        await this._onLoginHandler({ email, password });
      }
    });
  }

  _validateEmail(input) {
    const emailError = document.getElementById('email-error');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!input.value.trim()) {
      emailError.textContent = 'Email is required';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else if (!emailRegex.test(input.value)) {
      emailError.textContent = 'Please enter a valid email address';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else {
      emailError.textContent = '';
      input.setAttribute('aria-invalid', 'false');
      return true;
    }
  }

  _validatePassword(input) {
    const passwordError = document.getElementById('password-error');

    if (!input.value) {
      passwordError.textContent = 'Password is required';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else if (input.value.length < 8) {
      passwordError.textContent = 'Password must be at least 8 characters';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else {
      passwordError.textContent = '';
      input.setAttribute('aria-invalid', 'false');
      return true;
    }
  }

  _validateForm(emailInput, passwordInput) {
    const isEmailValid = this._validateEmail(emailInput);
    const isPasswordValid = this._validatePassword(passwordInput);
    return isEmailValid && isPasswordValid;
  }

  showLoading() {
    const button = document.querySelector('.btn-primary');
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');
    
    button.disabled = true;
    btnText.hidden = true;
    btnLoader.hidden = false;
  }

  hideLoading() {
    const button = document.querySelector('.btn-primary');
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');
    
    button.disabled = false;
    btnText.hidden = false;
    btnLoader.hidden = true;
  }
}

class LoginPresenter {
  constructor(view) {
    this._view = view;
    this._view.onLogin = this._handleLogin.bind(this);
  }

  async _handleLogin({ email, password }) {
    try {
      this._view.showLoading();
      
      const response = await StoryAPI.login(email, password);
      
      if (response.error === false && response.loginResult) {
        AuthHelper.saveToken(response.loginResult.token);
        AuthHelper.saveUser({
          userId: response.loginResult.userId,
          name: response.loginResult.name
        });
        await this._initializePushNotification();
        NotificationHelper.showSuccess('Login successful! Redirecting...');
        
        setTimeout(() => {
          window.location.hash = '#/home';
        }, 1000);
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      this._view.hideLoading();
      NotificationHelper.showError(error.message || 'Login failed. Please try again.');
    }
  }

   async _initializePushNotification() {
    try {
      if (!pushNotificationManager.isSupported()) {
        console.log('ℹ️ Push notifications not supported in this browser');
        return;
      }
      const isAlreadySubscribed = await pushNotificationManager.initialize();
      
      if (isAlreadySubscribed) {
        console.log('✅ Already subscribed to push notifications');
        return;
      }
      const status = await pushNotificationManager.getSubscriptionStatus();

      if (status.permission === 'denied') {
        console.log('ℹ️ Push notification permission denied by user');
        return;
      }
      if (!status.subscribed) {
        setTimeout(() => {
          this._showNotificationPrompt();
        }, 1500);
      }
    } catch (error) {
 
      console.error('⚠️ Push notification initialization failed:', error);
    }
  }

  _showNotificationPrompt() {
    const enableNotification = confirm(
      '🔔 Aktifkan notifikasi push?\n\n' +
      'Dapatkan notifikasi langsung ketika Anda membuat story baru.'
    );
    if (enableNotification) {
      this._subscribeToNotifications();
    } else {
      console.log('ℹ️ User declined push notification');
      // Simpan preference agar tidak ditanya lagi (optional)
      localStorage.setItem('notification-prompt-dismissed', 'true');
    }
  }
  async _subscribeToNotifications() {
    try {
      await pushNotificationManager.subscribe();
      console.log('✅ Successfully subscribed to push notifications');
      
      // Optional: Show test notification
      // await this._showWelcomeNotification();
      
      NotificationHelper.showSuccess('Notifikasi berhasil diaktifkan!');
    } catch (error) {
      console.error('❌ Failed to subscribe to push notifications:', error);
      NotificationHelper.showError('Gagal mengaktifkan notifikasi');
    }
  }
  async _showWelcomeNotification() {
    try {
      const user = AuthHelper.getUser();
      const userName = user?.name || 'User';
      
      const welcomeNotification = {
        title: "Notifikasi Diaktifkan! 🎉",
        options: {
          body: `Halo ${userName}! Anda akan mendapat notifikasi ketika membuat story baru.`,
          icon: '/images/icon-192x192.png',
          badge: '/images/icon-192x192.png',
          tag: 'welcome-notification',
          data: {
            url: '/#/home'
          }
        }
      };
      await pushNotificationManager.showCustomNotification(welcomeNotification);
    } catch (error) {
      console.error('Failed to show welcome notification:', error);
    }
  }
}

const LoginPage = {
  async render() {
    const view = new LoginView();
    return view.render();
  },

  async afterRender() {
    const view = new LoginView();
    new LoginPresenter(view);
    view.afterRender();
  },
};


// HOME VIEW - FIXED (hopefully)
class HomeView {
  constructor() {
    this._map = null;
    this._markers = [];
    this._stories = [];
    this._activeMarkerId = null;
    this._tileLayers = {};
    this._currentFilter = 'all';
  }

  render() {
    const user = AuthHelper.getUser();

    const notificationButtonHTML = `
      <button id="push-toggle-btn" class="btn btn-primary" aria-pressed="false">
        Enable Notifications
      </button>
    `;

    const headerHTML = `
      <nav class="navbar" role="navigation" aria-label="Main navigation">
        <div class="nav-content">
          <h1 class="nav-brand">StoryMarket</h1>
          <button id="viewNotifications" class="btn btn-primary">
            🔔 Recent Notifications
          </button>
          <div class="nav-user">
          ${notificationButtonHTML}
            <span class="user-greeting" tabindex="0">Hello, ${user?.name || 'User'}!</span>
            <button id="logoutBtn" class="btn btn-secondary" aria-label="Logout from your account">
              Logout
            </button>
          </div>
        </div>
      </nav>
    `;

    const mainHTML = `
      <div class="home-container">
        <div class="content-wrapper">
          <aside class="sidebar" role="complementary" aria-label="Story filters and list">
            <div class="sidebar-header">

              <button id="viewFavorites" class="btn btn-primary">
                ⭐ View Favorites
              </button>
              <h2 tabindex="0">Stories</h2>
              <button id="addStoryBtn" class="btn btn-primary btn-sm" aria-label="Add new story">
                + Add Story
              </button>
            </div>

            <div id="storyList" class="story-list" role="list" aria-live="polite" aria-atomic="false">
              <div class="loader">Loading stories...</div>
            </div>
          </aside>

          <div class="map-section">
            <div id="map" aria-label="Interactive map showing story locations"></div>
          </div>
        </div>
      </div>
    `;
    
    return { headerHTML, mainHTML };
  }

  afterRender(stories, onLogout, onAddStory, onStoryClick) {
    this._stories = stories;
    this._initMap();
    this._renderStoryList(stories);
    this._addMarkersToMap(stories);
    
    document.getElementById('logoutBtn').addEventListener('click', onLogout);
    document.getElementById('addStoryBtn').addEventListener('click', onAddStory);
    document.getElementById('viewFavorites').addEventListener('click',() => {
      window.location.hash = '#/favorites';
    });
    document.getElementById('viewNotifications').onclick = () => {
      window.location.hash = '#/notifications';
    };
    

    async function setupPushNotificationToggle() {
      const btn = document.getElementById('push-toggle-btn');
      if (!btn) return;
      const updateButton = async () => {
        const status = await pushNotificationManager.getSubscriptionStatus();
        if (status.subscribed) {
          btn.textContent = 'Disable Notifications';
          btn.classList.remove('btn-primary');
          btn.classList.add('btn-danger');
          btn.setAttribute('aria-pressed', 'true');
        } else {
          btn.textContent = 'Enable Notifications';
          btn.classList.add('btn-primary');
          btn.classList.remove('btn-danger');
          btn.setAttribute('aria-pressed', 'false');
        }
      };
      await updateButton();
      btn.onclick = async () => {
        const status = await pushNotificationManager.getSubscriptionStatus();
        try {
          if (status.subscribed) {
            await pushNotificationManager.unsubscribe();
            alert('Notifications disabled');
          } else {
            await pushNotificationManager.subscribe();
            alert('Notifications enabled!');
          }
          await updateButton();
        } catch (err) {
          alert('Failed: ' + err.message);
        }
      };
    }
    // panggil function ini di afterRender
    setupPushNotificationToggle();

    this._setupStoryClickHandlers(onStoryClick);
  }

  _initMap() {
    const { lat, lng, zoom } = CONFIG.DEFAULT_LOCATION;
    
    this._map = L.map('map', {
      center: [lat, lng],
      zoom: zoom,
      zoomControl: true
    });

    Object.keys(CONFIG.MAP_TILES).forEach(key => {
      const tile = CONFIG.MAP_TILES[key];
      this._tileLayers[key] = L.tileLayer(tile.url, {
        attribution: tile.attribution,
        maxZoom: 19
      });
    });

    this._tileLayers.openStreetMap.addTo(this._map);

    const baseMaps = {};
    Object.keys(CONFIG.MAP_TILES).forEach(key => {
      baseMaps[CONFIG.MAP_TILES[key].name] = this._tileLayers[key];
    });

    L.control.layers(baseMaps, null, {
      position: 'topright'
    }).addTo(this._map);
  }

  _addMarkersToMap(stories) {

    this._markers.forEach(marker => marker.remove());
    this._markers = [];

    console.log('Total stories:', stories.length);
    console.log('Stories with valid coordinates:', stories.filter(s => s.lat && s.lon).length);

    stories.forEach(story => {

      const latitude = story.lat || story.latitude;
      const longitude = story.lon || story.lng || story.longitude;
      
      console.log(`Story "${story.name}": lat=${latitude}, lon=${longitude}`);
      
      if (latitude && longitude) {
        try {
          const marker = L.marker([latitude, longitude], {
            icon: this._createCustomIcon(story.id),
            title: story.name 
          }).addTo(this._map);

          const popupContent = `
            <div class="map-popup">
              <img src="${story.photoUrl}" alt="Photo by ${story.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
              <p><strong>${story.name}</strong></p>
              <p>${story.description.substring(0, 100)}${story.description.length > 100 ? '...' : ''}</p>
              <p style="font-size: 12px; color: #57606f; margin-top: 8px;">
                📅 Created ${this._formatDate(story.createdAt)}
              </p>
            </div>
          `;

          marker.bindPopup(popupContent);
          
          marker.on('click', () => {
            this._highlightMarker(story.id);
            this._scrollToStory(story.id);
          });

          this._markers.push({ id: story.id, marker });
          
          console.log(`✓ Marker added for story: ${story.name}`);
        } catch (error) {
          console.error(`Failed to add marker for story "${story.name}":`, error);
        }
      } else {
        console.warn(`⚠ Story "${story.name}" has no valid coordinates:`, {
          lat: latitude,
          lon: longitude
        });
      }
    });

    if (this._markers.length > 0) {
      const group = new L.featureGroup(this._markers.map(m => m.marker));
      this._map.fitBounds(group.getBounds().pad(0.1));
    }

    console.log(`Total markers added: ${this._markers.length}`);
  }

  _createCustomIcon(storyId) {
    const isActive = this._activeMarkerId === storyId;
    const iconHtml = `
      <div class="custom-marker ${isActive ? 'active' : ''}">
        <svg width="30" height="40" viewBox="0 0 30 40" fill="${isActive ? '#ff4757' : '#3742fa'}">
          <path d="M15 0C6.716 0 0 6.716 0 15c0 11.25 15 25 15 25s15-13.75 15-25c0-8.284-6.716-15-15-15zm0 20.625c-3.107 0-5.625-2.518-5.625-5.625S11.893 9.375 15 9.375s5.625 2.518 5.625 5.625-2.518 5.625-5.625 5.625z"/>
        </svg>
      </div>
    `;

    return L.divIcon({
      html: iconHtml,
      className: 'custom-marker-icon',
      iconSize: [30, 40],
      iconAnchor: [15, 40],
      popupAnchor: [0, -40]
    });
  }

  _setupFavoriteButtonHandlers() {
    const favoriteButtons = document.querySelectorAll('.btn-favorite');
    favoriteButtons.forEach(button => {
      button.addEventListener('click', async (e) => {
        const storyId = e.target.dataset.storyId;
        const story = this._stories.find(story => story.id === storyId);
        
        if (story) {
          try {
            // Trigger the add to favorites in IndexedDB
            await indexedDBHelper.addFavorite(story);
            NotificationHelper.showSuccess('Story added to favorites!');
          } catch (error) {
            NotificationHelper.showError('Failed to add to favorites');
          }
        }
      });
    });
  }

  _renderStoryList(stories) {
    const storyList = document.getElementById('storyList');
    
    if (stories.length === 0) {
      storyList.innerHTML = '<p class="empty-state">No stories found</p>';
      return;
    }

    storyList.innerHTML = stories.map(story => `
      <article class="story-item" data-story-id="${story.id}" role="listitem" tabindex="0">
        <img 
          src="${story.photoUrl}" 
          alt="Photo by ${story.name}" 
          loading="lazy" 
          class="story-thumbnail"
          onerror="this.src='https://via.placeholder.com/80?text=No+Image'"
        >
        <div class="story-content">
          <h3 class="story-author">${story.name}</h3>
          <p class="story-description">${story.description}</p>
          <time class="story-date" datetime="${story.createdAt}">
            📅 Created ${this._formatDate(story.createdAt)}
          </time>
          <button class="btn-favorite" data-story-id="${story.id}" aria-label="Add to favorites">⭐</button>
        </div>
      </article>
    `).join('');

    this._setupFavoriteButtonHandlers(); // Call to set up the button click listeners
  }

  _setupStoryClickHandlers(onStoryClick) {
    const storyItems = document.querySelectorAll('.story-item');
    storyItems.forEach(item => {
      const clickHandler = () => {
        const storyId = item.dataset.storyId;
        onStoryClick(storyId);
      };
      
      item.addEventListener('click', clickHandler);
      item.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          clickHandler();
        }
      });
    });
  }

  _setupFavoriteButtonHandlers() {
    const favoriteButtons = document.querySelectorAll('.btn-favorite');
    favoriteButtons.forEach(button => {
      button.addEventListener('click', async (e) => {
        const storyId = e.target.dataset.storyId;
        const story = this._stories.find(story => story.id === storyId);
        
        if (story) {
          try {
            await indexedDBHelper.addFavorite(story);
            NotificationHelper.showSuccess('Story added to favorites!');
          } catch (error) {
            NotificationHelper.showError('Failed to add to favorites');
          }
        }
      });
    });
  }

  _highlightMarker(storyId) {
    this._activeMarkerId = storyId;
    
    this._markers.forEach(({ id, marker }) => {
      marker.setIcon(this._createCustomIcon(id));
    });

    const markerObj = this._markers.find(m => m.id === storyId);
    if (markerObj) {
      const latlng = markerObj.marker.getLatLng();
      this._map.setView(latlng, 15, { animate: true });
      markerObj.marker.openPopup();
    }
  }

  _scrollToStory(storyId) {
    const storyItem = document.querySelector(`[data-story-id="${storyId}"]`);
    if (storyItem) {
      storyItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      storyItem.classList.add('highlighted');
      storyItem.focus(); 
      setTimeout(() => storyItem.classList.remove('highlighted'), 2000);
    }
  }

  _calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  _formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  }

  showLoading() {
    document.getElementById('storyList').innerHTML = '<div class="loader">Loading stories...</div>';
  }
}

class HomePresenter {
  constructor(view) {
    this._view = view;
  }

  async init() {
    try {
      this._view.showLoading();
      const token = AuthHelper.getToken();
      
      if (!token) {
        window.location.hash = '#/login';
        return;
      }

      const response = await StoryAPI.getStories(token);
      
      if (response.error === false && response.listStory) {
        this._view.afterRender(
          response.listStory,
          this._handleLogout.bind(this),
          this._handleAddStory.bind(this),
          this._handleStoryClick.bind(this)
        );
      } else {
        throw new Error('Failed to load stories');
      }
    } catch (error) {
      if (error.message.includes('token') || error.message.includes('auth')) {
        AuthHelper.clearAuth();
        window.location.hash = '#/login';
      } else {
        NotificationHelper.showError('Failed to load stories. Please refresh the page.');
      }
    }
  }

  _handleLogout() {
    AuthHelper.clearAuth();
    NotificationHelper.showSuccess('Logged out successfully');
    setTimeout(() => {
      window.location.hash = '#/login';
    }, 500);
  }

  _handleAddStory() {
    window.location.hash = '#/add-story';
  }

  _handleStoryClick(storyId) {
  }
}

const HomePage = {
  async render() {
    const view = new HomeView();
    const { headerHTML, mainHTML } = view.render();
    const header = document.getElementById('app-header');
    const main = document.getElementById('main-content');
    
    if (header) header.innerHTML = headerHTML;
    if (main) main.innerHTML = mainHTML;
    
    return mainHTML;
  },

  async afterRender() {
    const view = new HomeView();
    const presenter = new HomePresenter(view);
    await presenter.init();
  },
};

export default LoginPage;
export { HomePage };