import CONFIG from '../config.js';

class StoryAPI {
  static async register(name, email, password) {
    const response = await fetch(`${CONFIG.BASE_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });

    const responseJson = await response.json();
    
    if (!response.ok) {
      throw new Error(responseJson.message || 'Registration failed');
    }
    
    return responseJson;
  }

  static async login(email, password) {
    const response = await fetch(`${CONFIG.BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const responseJson = await response.json();
    
    if (!response.ok) {
      throw new Error(responseJson.message || 'Login failed');
    }
    
    return responseJson;
  }

  static async getStories(token) {
    const response = await fetch(`${CONFIG.BASE_URL}/stories`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const responseJson = await response.json();
    
    if (!response.ok) {
      throw new Error(responseJson.message || 'Failed to fetch stories');
    }
    
    return responseJson;
  }

  static async addStory(token, story) {
    const formData = new FormData();
    formData.append('description', story.description);
    formData.append('photo', story.photo);
    formData.append('lat', story.lat);
    formData.append('lon', story.lon);

    const response = await fetch(`${CONFIG.BASE_URL}/stories`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    const responseJson = await response.json();
    
    if (!response.ok) {
      throw new Error(responseJson.message || 'Failed to add story');
    }
    
    return responseJson;
  }
}

export default StoryAPI;