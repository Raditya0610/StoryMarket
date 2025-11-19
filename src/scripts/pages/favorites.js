import indexedDBHelper from '../utils/indexeddb.js';
import { NotificationHelper } from '../utils/index.js';
import CONFIG from '../config.js';

class FavoritesView {
  constructor() {
    this._map = null;
    this._markers = [];
    this._favorites = [];
    this._filteredFavorites = [];
    this._activeMarkerId = null;
    this._currentSearch = '';
    this._currentSort = 'favoritedAt';
    this._currentOrder = 'desc';
  }

  render() {
    const headerHTML = `
      <nav class="navbar" role="navigation" aria-label="Favorites navigation">
        <div class="nav-content">
          <button id="backToHome" class="btn-back" aria-label="Back to home">
            ← Back to Home
          </button>
          <h1 class="nav-brand">My Favorites</h1>
          <button id="clearAllFavorites" class="btn btn-secondary btn-sm" aria-label="Clear all favorites">
            Clear All
          </button>
        </div>
      </nav>
    `;

    const mainHTML = `
      <div class="favorites-container">
        <div class="content-wrapper">
          <aside class="sidebar" role="complementary" aria-label="Favorites list and filters">
            <div class="sidebar-header">
              <h2 tabindex="0">Favorite Stories</h2>
              <span id="favoriteCount" class="favorite-count">0 favorites</span>
            </div>
            <div class="filter-section">
              <div class="search-box">
                <input 
                  type="search" 
                  id="searchInput" 
                  placeholder="Search favorites..." 
                  aria-label="Search favorites"
                  class="search-input"
                >
              </div>
              <div class="sort-controls">
                <label for="sortSelect" class="sort-label">Sort by:</label>
                <select id="sortSelect" class="sort-select" aria-label="Sort favorites">
                  <option value="favoritedAt-desc">Recently Added</option>
                  <option value="favoritedAt-asc">Oldest First</option>
                  <option value="name-asc">Name (A-Z)</option>
                  <option value="name-desc">Name (Z-A)</option>
                  <option value="createdAt-desc">Newest Stories</option>
                  <option value="createdAt-asc">Oldest Stories</option>
                </select>
              </div>
            </div>
            <div id="favoritesList" class="story-list" role="list" aria-live="polite">
              <div class="loader">Loading favorites...</div>
            </div>
          </aside>
          <div class="map-section">
            <div id="favoritesMap" aria-label="Map showing favorite story locations"></div>
          </div>
        </div>
      </div>
    `;

    return { headerHTML, mainHTML };
  }

  async afterRender() {
    await this._loadFavorites();
    this._initMap();
    this._setupEventListeners();
    this._updateUI();
  }

  async _loadFavorites() {
    try {
      this._favorites = await indexedDBHelper.getAllFavorites();
      this._filteredFavorites = [...this._favorites];
      console.log('Favorites loaded:', this._favorites.length);
    } catch (error) {
      console.error('Error loading favorites:', error);
      NotificationHelper.showError('Failed to load favorites');
    }
  }

  _initMap() {
    const { lat, lng, zoom } = CONFIG.DEFAULT_LOCATION;
    this._map = L.map('favoritesMap', {
      center: [lat, lng],
      zoom: zoom,
      zoomControl: true
    });

    L.tileLayer(CONFIG.MAP_TILES.openStreetMap.url, {
      attribution: CONFIG.MAP_TILES.openStreetMap.attribution,
      maxZoom: 19
    }).addTo(this._map);

    this._addMarkersToMap();
  }

  _setupEventListeners() {
    document.getElementById('backToHome').addEventListener('click', () => {
      window.location.hash = '#/home';
    });

    document.getElementById('clearAllFavorites').addEventListener('click', async () => {
      if (confirm('Are you sure you want to remove all favorites?')) {
        await this._clearAllFavorites();
      }
    });

    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', (e) => {
      this._currentSearch = e.target.value;
      this._applyFilters();
    });

    const sortSelect = document.getElementById('sortSelect');
    sortSelect.addEventListener('change', (e) => {
      const [sortBy, order] = e.target.value.split('-');
      this._currentSort = sortBy;
      this._currentOrder = order;
      this._applyFilters();
    });
  }

  async _applyFilters() {
    try {
      this._filteredFavorites = await indexedDBHelper.filterFavorites({
        searchTerm: this._currentSearch,
        sortBy: this._currentSort,
        order: this._currentOrder
      });
      this._updateUI();
    } catch (error) {
      console.error('Error applying filters:', error);
    }
  }

  _updateUI() {
    this._renderFavoritesList();
    this._updateFavoriteCount();
    this._addMarkersToMap();
  }

  _renderFavoritesList() {
    const favoritesList = document.getElementById('favoritesList');
    
    if (this._filteredFavorites.length === 0) {
      if (this._favorites.length === 0) {
        favoritesList.innerHTML = `
          <div class="empty-state">
            <p>No favorite stories yet</p>
            <a href="#/home" class="btn btn-primary btn-sm">Browse Stories</a>
          </div>
        `;
      } else {
        favoritesList.innerHTML = `
          <div class="empty-state">
            <p>No favorites match your search</p>
          </div>
        `;
      }
      return;
    }

    favoritesList.innerHTML = this._filteredFavorites.map(story => `
      <article class="story-item favorite-story-item" data-story-id="${story.id}" role="listitem" tabindex="0">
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
            📅 ${this._formatDate(story.createdAt)}
          </time>
          <small class="favorited-date">
            ⭐ Added ${this._formatDate(story.favoritedAt)}
          </small>
        </div>
        <button 
          class="btn-remove-favorite" 
          data-story-id="${story.id}"
          aria-label="Remove from favorites"
          title="Remove from favorites"
        >
          ❌
        </button>
      </article>
    `).join('');

    this._setupStoryItemListeners();
  }

  _setupStoryItemListeners() {
    const storyItems = document.querySelectorAll('.favorite-story-item');
    storyItems.forEach(item => {
      const storyId = item.dataset.storyId;
      const clickHandler = () => {
        this._highlightMarker(storyId);
        this._scrollToStory(storyId);
      };

      item.addEventListener('click', (e) => {
        if (!e.target.classList.contains('btn-remove-favorite')) {
          clickHandler();
        }
      });

      item.addEventListener('keypress', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && 
            !e.target.classList.contains('btn-remove-favorite')) {
          e.preventDefault();
          clickHandler();
        }
      });
    });

    const removeButtons = document.querySelectorAll('.btn-remove-favorite');
    removeButtons.forEach(button => {
      button.addEventListener('click', async (e) => {
        e.stopPropagation();
        const storyId = button.dataset.storyId;
        await this._removeFavorite(storyId);
      });
    });
  }

  _addMarkersToMap() {
    this._markers.forEach(marker => marker.remove());
    this._markers = [];

    if (this._filteredFavorites.length === 0) {
      return;
    }

    this._filteredFavorites.forEach(story => {
      const latitude = story.lat || story.latitude;
      const longitude = story.lon || story.lng || story.longitude;

      if (latitude && longitude) {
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
              ⭐ Favorited ${this._formatDate(story.favoritedAt)}
            </p>
          </div>
        `;

        marker.bindPopup(popupContent);
        marker.on('click', () => {
          this._highlightMarker(story.id);
          this._scrollToStory(story.id);
        });

        this._markers.push({ id: story.id, marker });
      }
    });

    if (this._markers.length > 0) {
      const group = new L.featureGroup(this._markers.map(m => m.marker));
      this._map.fitBounds(group.getBounds().pad(0.1));
    }
  }

  _createCustomIcon(storyId) {
    const isActive = this._activeMarkerId === storyId;
    const iconHtml = `
      <div class="custom-marker ${isActive ? 'active' : ''}">
        <svg width="30" height="40" viewBox="0 0 30 40" fill="${isActive ? '#ff4757' : '#ffa502'}">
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

  _updateFavoriteCount() {
    const count = this._filteredFavorites.length;
    const total = this._favorites.length;
    const countElement = document.getElementById('favoriteCount');
    
    if (this._currentSearch) {
      countElement.textContent = `${count} of ${total} favorites`;
    } else {
      countElement.textContent = `${count} favorite${count !== 1 ? 's' : ''}`;
    }
  }

  async _removeFavorite(storyId) {
    try {
      await indexedDBHelper.removeFavorite(storyId);
      NotificationHelper.showSuccess('Removed from favorites');
      
      await this._loadFavorites();
      this._applyFilters();
      
      window.dispatchEvent(new CustomEvent('favoriteRemoved', { 
        detail: { storyId } 
      }));
    } catch (error) {
      console.error('Error removing favorite:', error);
      NotificationHelper.showError('Failed to remove favorite');
    }
  }

  async _clearAllFavorites() {
    try {
      const deletePromises = this._favorites.map(story => 
        indexedDBHelper.removeFavorite(story.id)
      );
      await Promise.all(deletePromises);
      
      NotificationHelper.showSuccess('All favorites cleared');
      
      await this._loadFavorites();
      this._updateUI();
      
      window.dispatchEvent(new CustomEvent('favoritesCleared'));
    } catch (error) {
      console.error('Error clearing favorites:', error);
      NotificationHelper.showError('Failed to clear favorites');
    }
  }

  _formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  cleanup() {
    if (this._map) {
      this._map.remove();
      this._map = null;
    }
  }
}

// FIXED: Use single instance
let viewInstance = null;

const FavoritesPage = {
  async render() {
    viewInstance = new FavoritesView(); // Create instance once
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
      await viewInstance.afterRender(); // Use same instance
      
      window.addEventListener('hashchange', () => {
        viewInstance.cleanup();
        viewInstance = null;
      }, { once: true });
    }
  }
};

export default FavoritesPage;