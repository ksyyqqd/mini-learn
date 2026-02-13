class BaseMiniAppComponent extends HTMLElement {
  constructor() {
    super();
    // 基础属性
    this._ref = null;
    this._instanceId = null;
    this._isInitialized = false;
    
    // 事件管理
    this._eventListeners = new Map();
    this._customEvents = new Set([
      'ready', 'destroy', 'update', 'error'
    ]);
    
    // 允许子类扩展自定义事件
    this._extendCustomEvents();
  }

  // 子类可以重写此方法来扩展自定义事件
  _extendCustomEvents() {
    // 基础组件不添加额外事件，子类可以重写此方法
  }

  // 生命周期钩子
  connectedCallback() {
    this._initializeInstance();
    this._setupEventListeners();
    this._emitLifecycleEvent('ready');
  }

  disconnectedCallback() {
    this._cleanup();
    this._emitLifecycleEvent('destroy');
  }

  static get observedAttributes() {
    return ['ref'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'ref' && oldValue !== newValue) {
      this._ref = newValue;
      this._updateInstanceId();
    }
  }

  // 实例管理
  _initializeInstance() {
    if (this._isInitialized) return;
    
    this._generateInstanceId();
    this._registerInstance();
    this._isInitialized = true;
  }

  _generateInstanceId() {
    this._instanceId = `${this.constructor.name.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  _updateInstanceId() {
    if (this._ref) {
      // 更新ref映射
      this._unregisterInstance();
      this._registerInstance();
    }
  }

  _registerInstance() {
    if (typeof window !== 'undefined') {
      if (!window.__MINIAPP_COMPONENTS__) {
        window.__MINIAPP_COMPONENTS__ = {};
      }
      window.__MINIAPP_COMPONENTS__[this._instanceId] = this;
      if (this._ref) {
        window.__MINIAPP_COMPONENTS__[`ref_${this._ref}`] = this;
      }
    }
  }

  _unregisterInstance() {
    if (typeof window !== 'undefined' && window.__MINIAPP_COMPONENTS__) {
      if (this._instanceId) {
        delete window.__MINIAPP_COMPONENTS__[this._instanceId];
      }
      if (this._ref) {
        delete window.__MINIAPP_COMPONENTS__[`ref_${this._ref}`];
      }
    }
  }

  _cleanup() {
    this._unregisterInstance();
    this._eventListeners.clear();
  }

  // 事件系统
  _setupEventListeners() {
    // 子类可以重写此方法添加特定事件监听
  }

  _emitLifecycleEvent(eventName, data = null) {
    const event = new CustomEvent(eventName, {
      detail: {
        component: this.constructor.name,
        instanceId: this._instanceId,
        ref: this._ref,
        timestamp: Date.now(),
        data
      },
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(event);
  }

  // 公共事件API
  on(event, callback) {
    if (!this._customEvents.has(event)) {
      console.warn(`[BaseComponent] Unsupported event: ${event}`);
      return;
    }
    
    if (!this._eventListeners.has(event)) {
      this._eventListeners.set(event, []);
    }
    this._eventListeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this._eventListeners.has(event)) return;
    
    const listeners = this._eventListeners.get(event);
    const index = listeners.indexOf(callback);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }

  emit(event, data = null) {
    if (!this._customEvents.has(event)) {
      console.warn(`[BaseComponent] Cannot emit unsupported event: ${event}`);
      return;
    }
    
    const eventObj = new CustomEvent(event, {
      detail: {
        component: this.constructor.name,
        instanceId: this._instanceId,
        ref: this._ref,
        timestamp: Date.now(),
        data
      },
      bubbles: true,
      composed: true
    });
    
    this.dispatchEvent(eventObj);
    
    // 调用内部监听器
    if (this._eventListeners.has(event)) {
      this._eventListeners.get(event).forEach(callback => {
        try {
          callback(eventObj);
        } catch (error) {
          console.error(`[BaseComponent] Error in event listener:`, error);
        }
      });
    }
  }

  // 公共方法
  getInstanceInfo() {
    return {
      type: this.constructor.name,
      instanceId: this._instanceId,
      ref: this._ref,
      attributes: this.getAttributeNames().reduce((acc, name) => {
        acc[name] = this.getAttribute(name);
        return acc;
      }, {})
    };
  }

  updateAttribute(name, value) {
    if (value === null || value === undefined) {
      this.removeAttribute(name);
    } else {
      this.setAttribute(name, value);
    }
    this.emit('update', { attribute: name, value });
  }

  // 工具方法
  _debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  _throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  // 错误处理
  _handleError(error, context = '') {
    console.error(`[${this.constructor.name}] Error ${context}:`, error);
    this._emitLifecycleEvent('error', { error, context });
  }
}

// 全局工具函数
if (typeof window !== 'undefined') {
  window.getComponentByRef = function(ref) {
    if (window.__MINIAPP_COMPONENTS__ && window.__MINIAPP_COMPONENTS__[`ref_${ref}`]) {
      return window.__MINIAPP_COMPONENTS__[`ref_${ref}`];
    }
    return null;
  };

  window.getComponentById = function(instanceId) {
    if (window.__MINIAPP_COMPONENTS__ && window.__MINIAPP_COMPONENTS__[instanceId]) {
      return window.__MINIAPP_COMPONENTS__[instanceId];
    }
    return null;
  };

  window.getAllComponents = function() {
    return window.__MINIAPP_COMPONENTS__ || {};
  };
}

// ES6模块导出
export default BaseMiniAppComponent ;