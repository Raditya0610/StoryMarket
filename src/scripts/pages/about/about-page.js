import StoryAPI from '../../data/api.js';
import { AuthHelper, NotificationHelper } from '../../utils/index.js';
import CONFIG from '../../config.js';
import pushNotificationManager from '../../utils/notification.js';

class RegisterView {
  constructor() {
    this._onRegisterHandler = null;
  }

  set onRegister(handler) {
    this._onRegisterHandler = handler;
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
            <h1 tabindex="0">Create Account</h1>
            <p tabindex="0">Join StoryMarket community today</p>
          </div>
          
          <form id="registerForm" class="auth-form" novalidate>
            <div class="form-group">
              <label for="name">Full Name</label>
              <input 
                type="text" 
                id="name" 
                name="name" 
                required
                aria-required="true"
                aria-describedby="name-error"
                placeholder="Enter your full name"
              >
              <span id="name-error" class="error-message" role="alert"></span>
            </div>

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
                placeholder="Minimum 8 characters"
              >
              <span id="password-error" class="error-message" role="alert"></span>
            </div>

            <div class="form-group">
              <label for="confirmPassword">Confirm Password</label>
              <input 
                type="password" 
                id="confirmPassword" 
                name="confirmPassword" 
                required
                aria-required="true"
                aria-describedby="confirm-error"
                placeholder="Re-enter your password"
              >
              <span id="confirm-error" class="error-message" role="alert"></span>
            </div>

            <button 
              type="submit" 
              class="btn btn-primary"
              aria-label="Create your account"
            >
              <span class="btn-text">Register</span>
              <span class="btn-loader" hidden aria-hidden="true"></span>
            </button>
          </form>

          <div class="auth-footer">
            <p>Already have an account? <a href="#/login">Login here</a></p>
          </div>
        </div>
      </div>
    `;
  }

  afterRender() {
    const form = document.getElementById('registerForm');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirmPassword');
    
    nameInput.addEventListener('blur', () => this._validateName(nameInput));
    emailInput.addEventListener('blur', () => this._validateEmail(emailInput));
    passwordInput.addEventListener('blur', () => this._validatePassword(passwordInput));
    confirmInput.addEventListener('blur', () => this._validateConfirmPassword(passwordInput, confirmInput));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const isValid = this._validateForm(nameInput, emailInput, passwordInput, confirmInput);
      if (!isValid) return;

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (this._onRegisterHandler) {
        await this._onRegisterHandler({ name, email, password });
      }
    });
  }

  _validateName(input) {
    const nameError = document.getElementById('name-error');

    if (!input.value.trim()) {
      nameError.textContent = 'Name is required';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else if (input.value.trim().length < 3) {
      nameError.textContent = 'Name must be at least 3 characters';
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else {
      nameError.textContent = '';
      input.setAttribute('aria-invalid', 'false');
      return true;
    }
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

  _validateConfirmPassword(passwordInput, confirmInput) {
    const confirmError = document.getElementById('confirm-error');

    if (!confirmInput.value) {
      confirmError.textContent = 'Please confirm your password';
      confirmInput.setAttribute('aria-invalid', 'true');
      return false;
    } else if (confirmInput.value !== passwordInput.value) {
      confirmError.textContent = 'Passwords do not match';
      confirmInput.setAttribute('aria-invalid', 'true');
      return false;
    } else {
      confirmError.textContent = '';
      confirmInput.setAttribute('aria-invalid', 'false');
      return true;
    }
  }

  _validateForm(nameInput, emailInput, passwordInput, confirmInput) {
    const isNameValid = this._validateName(nameInput);
    const isEmailValid = this._validateEmail(emailInput);
    const isPasswordValid = this._validatePassword(passwordInput);
    const isConfirmValid = this._validateConfirmPassword(passwordInput, confirmInput);
    return isNameValid && isEmailValid && isPasswordValid && isConfirmValid;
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

class RegisterPresenter {
  constructor(view) {
    this._view = view;
    this._view.onRegister = this._handleRegister.bind(this);
  }

  async _handleRegister({ name, email, password }) {
    try {
      this._view.showLoading();
      
      const response = await StoryAPI.register(name, email, password);
      
      if (response.error === false) {
        NotificationHelper.showSuccess('Registration successful! Please login.');
        
        setTimeout(() => {
          window.location.hash = '#/login';
        }, 1500);
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      this._view.hideLoading();
      NotificationHelper.showError(error.message || 'Registration failed. Please try again.');
    }
  }
}

const RegisterPage = {
  async render() {
    const view = new RegisterView();
    return view.render();
  },

  async afterRender() {
    const view = new RegisterView();
    new RegisterPresenter(view);
    view.afterRender();
  },
};

class AddStoryView {
  constructor() {
    this._map = null;
    this._marker = null;
    this._selectedLocation = null;
    this._photoFile = null;
    this._stream = null;
    this._onSubmitHandler = null;
  }

  set onSubmit(handler) {
    this._onSubmitHandler = handler;
  }

  render() {
    const footer = document.getElementById('app-footer');
    if (footer) footer.style.display = 'block';
    const headerHTML = `
      <nav class="navbar" role="navigation" aria-label="Add story navigation">
        <div class="nav-content">
          <button id="backBtn" class="btn-back" aria-label="Back to home">
            ← Back
          </button>
          <h1 class="nav-brand">Add New Story</h1>
        </div>
      </nav>
    `;

    const mainHTML = `
      <div class="add-story-content">
        <form id="addStoryForm" class="story-form" novalidate>
          <div class="form-section">
            <h2 tabindex="0">Story Details</h2>
            
            <div class="form-group">
              <label for="description">Description *</label>
              <textarea 
                id="description" 
                name="description" 
                rows="4"
                required
                aria-required="true"
                aria-describedby="description-error"
                placeholder="Share your story..."
              ></textarea>
              <span id="description-error" class="error-message" role="alert"></span>
            </div>

            <div class="form-group">
              <label>Photo *</label>
              <div class="photo-upload-section">
                <div class="photo-buttons">
                  <label for="photoFile" class="btn btn-secondary">
                    📁 Choose File
                  </label>
                  <input 
                    type="file" 
                    id="photoFile" 
                    accept="image/*" 
                    hidden
                    aria-label="Choose photo file"
                  >
                  
                  <button 
                    type="button" 
                    id="cameraBtn" 
                    class="btn btn-secondary"
                    aria-label="Take photo with camera"
                  >
                    📷 Use Camera
                  </button>
                </div>
                
                <div id="photoPreview" class="photo-preview" hidden>
                  <img id="previewImage" src="" alt="Photo preview" />
                  <button 
                    type="button" 
                    id="removePhoto" 
                    class="btn-remove"
                    aria-label="Remove photo"
                  >
                    ✕
                  </button>
                </div>

                <div id="cameraPreview" class="camera-preview" hidden>
                  <video id="cameraVideo" autoplay playsinline aria-label="Camera preview"></video>
                  <div class="camera-controls">
                    <button 
                      type="button" 
                      id="captureBtn" 
                      class="btn btn-primary"
                      aria-label="Capture photo"
                    >
                      📸 Capture
                    </button>
                    <button 
                      type="button" 
                      id="closeCameraBtn" 
                      class="btn btn-secondary"
                      aria-label="Close camera"
                    >
                      Close Camera
                    </button>
                  </div>
                </div>

                <canvas id="photoCanvas" hidden></canvas>
                <span id="photo-error" class="error-message" role="alert"></span>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h2 tabindex="0">Location *</h2>
            <p class="helper-text">Click on the map to select location</p>
            
            <div id="addStoryMap" class="add-story-map" aria-label="Click on map to select location"></div>
            
            <div class="location-info" id="locationInfo" hidden>
              <p>
                <strong>Selected Location:</strong><br>
                Latitude: <span id="selectedLat">-</span><br>
                Longitude: <span id="selectedLon">-</span>
              </p>
            </div>
            <span id="location-error" class="error-message" role="alert"></span>
          </div>

          <div class="form-actions">
            <button 
              type="button" 
              id="cancelBtn" 
              class="btn btn-secondary"
              aria-label="Cancel and go back"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              class="btn btn-primary"
              aria-label="Submit new story"
            >
              <span class="btn-text">Submit Story</span>
              <span class="btn-loader" hidden aria-hidden="true"></span>
            </button>
          </div>
        </form>
      </div>
    `;
    
    return { headerHTML, mainHTML };
  }

  afterRender() {
    this._initMap();
    this._setupEventListeners();
  }

  _initMap() {
    const { lat, lng, zoom } = CONFIG.DEFAULT_LOCATION;
    
    this._map = L.map('addStoryMap').setView([lat, lng], zoom);
    
    L.tileLayer(CONFIG.MAP_TILES.openStreetMap.url, {
      attribution: CONFIG.MAP_TILES.openStreetMap.attribution,
      maxZoom: 19
    }).addTo(this._map);

    this._map.on('click', (e) => {
      this._handleMapClick(e.latlng);
    });
  }

  _handleMapClick(latlng) {
    if (this._marker) {
      this._marker.remove();
    }

    this._marker = L.marker([latlng.lat, latlng.lng]).addTo(this._map);
    this._selectedLocation = { lat: latlng.lat, lon: latlng.lng };

    document.getElementById('locationInfo').hidden = false;
    document.getElementById('selectedLat').textContent = latlng.lat.toFixed(6);
    document.getElementById('selectedLon').textContent = latlng.lng.toFixed(6);
    document.getElementById('location-error').textContent = '';
  }

  _setupEventListeners() {
    const form = document.getElementById('addStoryForm');
    const backBtn = document.getElementById('backBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const photoFile = document.getElementById('photoFile');
    const cameraBtn = document.getElementById('cameraBtn');
    const removePhotoBtn = document.getElementById('removePhoto');

    backBtn.addEventListener('click', () => window.location.hash = '#/home');
    cancelBtn.addEventListener('click', () => window.location.hash = '#/home');

    photoFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        this._handlePhotoSelected(file);
      }
    });

    cameraBtn.addEventListener('click', () => this._openCamera());
    removePhotoBtn.addEventListener('click', () => this._removePhoto());

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const description = document.getElementById('description').value.trim();
      
      if (!this._validateForm(description)) {
        return;
      }

      if (this._onSubmitHandler) {
        await this._onSubmitHandler({
          description,
          photo: this._photoFile,
          lat: this._selectedLocation.lat,
          lon: this._selectedLocation.lon
        });
      }
    });
  }

  async _openCamera() {
    try {
      const cameraPreview = document.getElementById('cameraPreview');
      const video = document.getElementById('cameraVideo');
      const captureBtn = document.getElementById('captureBtn');
      const closeCameraBtn = document.getElementById('closeCameraBtn');

      this._stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      video.srcObject = this._stream;
      cameraPreview.hidden = false;

      captureBtn.onclick = () => this._capturePhoto();
      closeCameraBtn.onclick = () => this._closeCamera();

    } catch (error) {
      NotificationHelper.showError('Camera access denied or not available');
    }
  }

  _capturePhoto() {
    const video = document.getElementById('cameraVideo');
    const canvas = document.getElementById('photoCanvas');
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      const file = new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
      this._handlePhotoSelected(file);
      this._closeCamera();
    }, 'image/jpeg', 0.9);
  }

  _closeCamera() {
    if (this._stream) {
      this._stream.getTracks().forEach(track => track.stop());
      this._stream = null;
    }
    document.getElementById('cameraPreview').hidden = true;
  }

  _handlePhotoSelected(file) {
    this._photoFile = file;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = document.getElementById('photoPreview');
      const previewImage = document.getElementById('previewImage');
      
      previewImage.src = e.target.result;
      preview.hidden = false;
      
      document.getElementById('photo-error').textContent = '';
    };
    reader.readAsDataURL(file);
  }

  _removePhoto() {
    this._photoFile = null;
    document.getElementById('photoPreview').hidden = true;
    document.getElementById('photoFile').value = '';
  }

  _validateForm(description) {
    let isValid = true;

    const descError = document.getElementById('description-error');
    const photoError = document.getElementById('photo-error');
    const locationError = document.getElementById('location-error');

    if (!description) {
      descError.textContent = 'Description is required';
      isValid = false;
    } else if (description.length < 10) {
      descError.textContent = 'Description must be at least 10 characters';
      isValid = false;
    } else {
      descError.textContent = '';
    }

    if (!this._photoFile) {
      photoError.textContent = 'Photo is required';
      isValid = false;
    } else {
      photoError.textContent = '';
    }

    if (!this._selectedLocation) {
      locationError.textContent = 'Please select a location on the map';
      isValid = false;
    } else {
      locationError.textContent = '';
    }

    return isValid;
  }

  showLoading() {
    const button = document.querySelector('.btn-primary[type="submit"]');
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');
    
    button.disabled = true;
    btnText.hidden = true;
    btnLoader.hidden = false;

    document.getElementById('cancelBtn').disabled = true;
  }

  hideLoading() {
    const button = document.querySelector('.btn-primary[type="submit"]');
    const btnText = button.querySelector('.btn-text');
    const btnLoader = button.querySelector('.btn-loader');
    
    button.disabled = false;
    btnText.hidden = false;
    btnLoader.hidden = true;

    document.getElementById('cancelBtn').disabled = false;
  }

  cleanup() {
    this._closeCamera();
    if (this._map) {
      this._map.remove();
    }
  }
}

class AddStoryPresenter {
  constructor(view) {
    this._view = view;
    this._view.onSubmit = this._handleSubmit.bind(this);
  }

  async _handleSubmit(storyData) {
    try {
      this._view.showLoading();
      
      const token = AuthHelper.getToken();
      if (!token) {
        window.location.hash = '#/login';
        return;
      }

      const response = await StoryAPI.addStory(token, storyData);
      
      if (response.error === false) {
        NotificationHelper.showSuccess('Story added successfully!');
        
        setTimeout(() => {
          window.location.hash = '#/home';
        }, 1000);
      } else {
        throw new Error(response.message || 'Failed to add story');
      }
    } catch (error) {
      this._view.hideLoading();
      NotificationHelper.showError(error.message || 'Failed to add story. Please try again.');
    }
  }
    async _sendStoryCreatedNotification(description, storyId = null) {
    try {
      // Cek apakah push notification supported dan user sudah subscribe
      const status = await pushNotificationManager.getSubscriptionStatus();
      
      if (!status.supported) {
        console.log('ℹ️ Push notifications not supported');
        return;
      }
      if (status.permission !== 'granted' || !status.subscribed) {
        console.log('ℹ️ User not subscribed to push notifications');
        return;
      }
      // Truncate description jika terlalu panjang (max 100 karakter untuk notifikasi)
      const truncatedDesc = description.length > 100 
        ? description.substring(0, 100) + '...' 
        : description;
      // Format sesuai dengan JSON schema yang diharapkan
      const notificationData = {
        title: "Story berhasil dibuat",
        options: {
          body: `Anda telah membuat story baru dengan deskripsi: ${truncatedDesc}`,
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
        }
      };
      // Kirim notifikasi
      await pushNotificationManager.showCustomNotification(notificationData);
      console.log('✅ Story notification sent successfully');
    } catch (error) {
      // Jangan throw error, hanya log saja
      // Agar tidak mengganggu flow utama pembuatan story
      console.error('⚠️ Failed to send push notification:', error);
    }
  }
}


const AddStoryPage = {
  async render() {
    const view = new AddStoryView();
    const { headerHTML, mainHTML } = view.render();
    
    const header = document.getElementById('app-header');
    const main = document.getElementById('main-content');
    
    if (header) header.innerHTML = headerHTML;
    if (main) main.innerHTML = mainHTML;
    
    return mainHTML;
  },

  async afterRender() {
    const view = new AddStoryView();
    new AddStoryPresenter(view);
    view.afterRender();

    window.addEventListener('hashchange', () => {
      view.cleanup();
    }, { once: true });
  },
};

export default RegisterPage;
export { AddStoryPage };