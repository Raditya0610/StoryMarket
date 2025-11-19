import { openDB } from 'idb';

const DB_NAME = 'StoryMarketDB';
const DB_VERSION = 1;
const FAVORITES_STORE = 'favorites';
const PENDING_SYNC_STORE = 'pendingSync';

class IndexedDBHelper {
  constructor() {
    this.db = null;
  }

  async openDatabase() {
    try {
      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          console.log('IndexedDB: Upgrading database...');
          
          // Create Favorites Object Store
          if (!db.objectStoreNames.contains(FAVORITES_STORE)) {
            const favoritesStore = db.createObjectStore(FAVORITES_STORE, { 
              keyPath: 'id' 
            });
            
            favoritesStore.createIndex('name', 'name', { unique: false });
            favoritesStore.createIndex('createdAt', 'createdAt', { unique: false });
            favoritesStore.createIndex('favoritedAt', 'favoritedAt', { unique: false });
            console.log('IndexedDB: Favorites store created');
          }

          if (!db.objectStoreNames.contains(PENDING_SYNC_STORE)) {
            const pendingSyncStore = db.createObjectStore(PENDING_SYNC_STORE, { 
              keyPath: 'id', 
              autoIncrement: true 
            });
            
            pendingSyncStore.createIndex('timestamp', 'timestamp', { unique: false });
            console.log('IndexedDB: Pending sync store created');
          }
        }
      });
      
      console.log('IndexedDB: Database opened successfully');
      return this.db;
    } catch (error) {
      console.error('IndexedDB: Error opening database', error);
      throw error;
    }
  }

  async ensureDB() {
    if (!this.db) {
      await this.openDatabase();
    }
    return this.db;
  }
  
  async addFavorite(story) {
    const db = await this.ensureDB();
    const favoriteData = {
      ...story,
      favoritedAt: new Date().toISOString()
    };
    
    await db.add(FAVORITES_STORE, favoriteData);
    console.log('IndexedDB: Story added to favorites', story.id);
    return favoriteData;
  }

  async getAllFavorites() {
    const db = await this.ensureDB();
    const favorites = await db.getAll(FAVORITES_STORE);
    console.log('IndexedDB: Retrieved all favorites', favorites.length);
    return favorites;
  }

  async getFavorite(storyId) {
    const db = await this.ensureDB();
    return await db.get(FAVORITES_STORE, storyId) || null;
  }

  async isFavorite(storyId) {
    const favorite = await this.getFavorite(storyId);
    return !!favorite;
  }

  async removeFavorite(storyId) {
    const db = await this.ensureDB();
    await db.delete(FAVORITES_STORE, storyId);
    console.log('IndexedDB: Story removed from favorites', storyId);
  }

  async searchFavorites(searchTerm) {
    const allFavorites = await this.getAllFavorites();
    
    if (!searchTerm) {
      return allFavorites;
    }

    const lowerSearchTerm = searchTerm.toLowerCase();
    return allFavorites.filter(story => 
      story.name.toLowerCase().includes(lowerSearchTerm) ||
      story.description.toLowerCase().includes(lowerSearchTerm)
    );
  }

  async sortFavorites(sortBy = 'favoritedAt', order = 'desc') {
    const favorites = await this.getAllFavorites();
    
    return favorites.sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'createdAt') {
        comparison = new Date(a.createdAt) - new Date(b.createdAt);
      } else if (sortBy === 'favoritedAt') {
        comparison = new Date(a.favoritedAt) - new Date(b.favoritedAt);
      }
      
      return order === 'desc' ? -comparison : comparison;
    });
  }

  async filterFavorites({ searchTerm = '', sortBy = 'favoritedAt', order = 'desc' }) {
    let favorites = await this.searchFavorites(searchTerm);
    
    favorites = favorites.sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'createdAt') {
        comparison = new Date(a.createdAt) - new Date(b.createdAt);
      } else if (sortBy === 'favoritedAt') {
        comparison = new Date(a.favoritedAt) - new Date(b.favoritedAt);
      }
      
      return order === 'desc' ? -comparison : comparison;
    });

    return favorites;
  }

  // ============= PENDING SYNC OPERATIONS =============
  
  async addPendingSync(data) {
    const db = await this.ensureDB();
    const syncData = {
      ...data,
      timestamp: new Date().toISOString(),
      synced: false
    };
    
    const id = await db.add(PENDING_SYNC_STORE, syncData);
    console.log('IndexedDB: Added to pending sync queue');
    return id;
  }

  async getAllPendingSync() {
    const db = await this.ensureDB();
    return await db.getAll(PENDING_SYNC_STORE);
  }

  async removePendingSync(id) {
    const db = await this.ensureDB();
    await db.delete(PENDING_SYNC_STORE, id);
    console.log('IndexedDB: Removed from pending sync');
  }

  async clearPendingSync() {
    const db = await this.ensureDB();
    await db.clear(PENDING_SYNC_STORE);
    console.log('IndexedDB: Cleared all pending sync');
  }

  // ============= UTILITY =============
  
  closeDatabase() {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('IndexedDB: Database closed');
    }
  }

  async deleteDatabase() {
    this.closeDatabase();
    await deleteDB(DB_NAME);
    console.log('IndexedDB: Database deleted');
  }
}

// Export singleton instance
const indexedDBHelper = new IndexedDBHelper();
export default indexedDBHelper;