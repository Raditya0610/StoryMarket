class AuthHelper {
  static saveToken(token) {
    localStorage.setItem('authToken', token);
  }

  static getToken() {
    return localStorage.getItem('authToken');
  }

  static removeToken() {
    localStorage.removeItem('authToken');
  }

  static isAuthenticated() {
    return !!this.getToken();
  }

  static saveUser(user) {
    localStorage.setItem('userData', JSON.stringify(user));
  }

  static getUser() {
    const userData = localStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  }

  static clearAuth() {
    this.removeToken();
    localStorage.removeItem('userData');
  }
}

class NotificationHelper {
  static show(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.setAttribute('role', 'alert');
    notification.setAttribute('aria-live', 'polite');
    
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('show');
    }, 10);

    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
        notification.remove();
      }, 300);
    }, 3000);
  }

  static showError(message) {
    this.show(message, 'error');
  }

  static showSuccess(message) {
    this.show(message, 'success');
  }
}

export { AuthHelper, NotificationHelper };