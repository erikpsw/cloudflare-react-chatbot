/**
 * Cookie 工具类 - 用于管理浏览器 cookie
 */
export class CookieManager {
  /**
   * 设置 cookie
   * @param {string} name - cookie 名称
   * @param {any} value - cookie 值（会被序列化为 JSON）
   * @param {number} days - 过期天数（默认 30 天）
   */
  static setCookie(name, value, days = 30) {
    try {
      const serializedValue = JSON.stringify(value);
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      const expires = `expires=${date.toUTCString()}`;
      document.cookie = `${name}=${encodeURIComponent(serializedValue)};${expires};path=/;SameSite=Lax`;
      return true;
    } catch (error) {
      console.error('Error setting cookie:', error);
      return false;
    }
  }

  /**
   * 获取 cookie
   * @param {string} name - cookie 名称
   * @param {any} defaultValue - 默认值
   * @returns {any} 解析后的 cookie 值
   */
  static getCookie(name, defaultValue = null) {
    try {
      const nameEQ = `${name}=`;
      const cookies = document.cookie.split(';');
      
      for (let cookie of cookies) {
        let c = cookie.trim();
        if (c.indexOf(nameEQ) === 0) {
          const value = decodeURIComponent(c.substring(nameEQ.length));
          return JSON.parse(value);
        }
      }
      return defaultValue;
    } catch (error) {
      console.error('Error getting cookie:', error);
      return defaultValue;
    }
  }

  /**
   * 删除 cookie
   * @param {string} name - cookie 名称
   */
  static deleteCookie(name) {
    try {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
      return true;
    } catch (error) {
      console.error('Error deleting cookie:', error);
      return false;
    }
  }

  /**
   * 检查 cookie 是否存在
   * @param {string} name - cookie 名称
   * @returns {boolean}
   */
  static hasCookie(name) {
    return this.getCookie(name) !== null;
  }

  /**
   * 获取所有 cookie
   * @returns {Object} 所有 cookie 的键值对
   */
  static getAllCookies() {
    try {
      const cookies = {};
      const cookieArray = document.cookie.split(';');
      
      for (let cookie of cookieArray) {
        const [name, ...valueParts] = cookie.trim().split('=');
        if (name && valueParts.length > 0) {
          const value = valueParts.join('=');
          try {
            cookies[name] = JSON.parse(decodeURIComponent(value));
          } catch {
            cookies[name] = decodeURIComponent(value);
          }
        }
      }
      return cookies;
    } catch (error) {
      console.error('Error getting all cookies:', error);
      return {};
    }
  }

  /**
   * 清除所有应用相关的 cookie
   * @param {string} prefix - cookie 前缀（默认为 'er-tech-'）
   */
  static clearAppCookies(prefix = 'er-tech-') {
    try {
      const allCookies = this.getAllCookies();
      let cleared = 0;
      
      for (const cookieName of Object.keys(allCookies)) {
        if (cookieName.startsWith(prefix)) {
          this.deleteCookie(cookieName);
          cleared++;
        }
      }
      
      console.log(`Cleared ${cleared} app cookies`);
      return cleared;
    } catch (error) {
      console.error('Error clearing app cookies:', error);
      return 0;
    }
  }
}

// Cookie 名称常量
export const COOKIE_NAMES = {
  ENABLED_TOOLS: 'er-tech-enabled-tools',
  TOOL_SETTINGS: 'er-tech-tool-settings',
  USER_PREFERENCES: 'er-tech-user-preferences'
};

// 导出默认实例（可选）
export default CookieManager;
