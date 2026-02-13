// 基础组件类

import  BaseMiniAppComponent  from './base-component.js';
class View extends BaseMiniAppComponent {
  constructor() {
    super();
    
    // View组件特有属性
    this._hoverTimeout = null;
    this._oldHoverClass = null;
    this._isTapping = false;
    this._touchStartTime = 0;
    
    // 创建Shadow DOM
    this.attachShadow({ mode: 'open' });
    
    // 创建组件样式和结构
    this._createStyles();
    this._createStructure();
  }
  
  // 扩展自定义事件集合
  _extendCustomEvents() {
    // 添加view特有的事件
    const viewEvents = ['hoverstart', 'hoverend', 'tap'];
    viewEvents.forEach(event => this._customEvents.add(event));
  }
  
  _createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
        position: relative;
      }
      
      .view-content {
        position: relative;
        display: block;
        width: 100%;
        height: 100%;
      }
      
      /* hover效果 */
      :host(:hover) .view-content {
        /* 可以添加hover样式 */
      }
    `;
    this.shadowRoot.appendChild(style);
  }
  
  _createStructure() {
    // 创建组件结构
    const content = document.createElement('div');
    content.className = 'view-content';
    
    this.shadowRoot.appendChild(content);
    
    // 保存引用
    this.content = content;
  }
  
  static get observedAttributes() {
    return [...super.observedAttributes, 'hover-class', 'hover-start-time', 'hover-stay-time'];
  }
  
  // 公共API方法
  addClass(className) {
    if (this.content) {
      this.content.classList.add(className);
    }
  }
  
  removeClass(className) {
    if (this.content) {
      this.content.classList.remove(className);
    }
  }
  
  hasClass(className) {
    return this.content ? this.content.classList.contains(className) : false;
  }
  
  toggleClass(className) {
    if (this.content) {
      this.content.classList.toggle(className);
    }
  }
  
  connectedCallback() {
    super.connectedCallback();
    // View特有初始化
    this._updateContent();
    this._bindEvents();
  }
  
  disconnectedCallback() {
    super.disconnectedCallback();
    this._unbindEvents();
  }
  
  attributeChangedCallback(name, oldValue, newValue) {
    super.attributeChangedCallback(name, oldValue, newValue);
    
    switch (name) {
      case 'hover-class':
        this._updateHoverClass(newValue);
        break;
      case 'hover-start-time':
      case 'hover-stay-time':
        // 这些属性可以在hover处理中使用
        break;
    }
  }
  
  _bindEvents() {
    // hover事件处理
    this._hoverHandler = () => this._handleHoverStart();
    this._hoverEndHandler = () => this._handleHoverEnd();
    
    // tap事件处理
    this._touchStartHandler = (e) => this._handleTouchStart(e);
    this._touchEndHandler = (e) => this._handleTouchEnd(e);
    this._mouseDownHandler = (e) => this._handleMouseDown(e);
    this._mouseUpHandler = (e) => this._handleMouseUp(e);
    
    this.addEventListener('mouseenter', this._hoverHandler);
    this.addEventListener('mouseleave', this._hoverEndHandler);
    this.addEventListener('touchstart', this._touchStartHandler);
    this.addEventListener('touchend', this._touchEndHandler);
    this.addEventListener('mousedown', this._mouseDownHandler);
    this.addEventListener('mouseup', this._mouseUpHandler);
  }
  
  _unbindEvents() {
    if (this._hoverHandler) {
      this.removeEventListener('mouseenter', this._hoverHandler);
      this.removeEventListener('mouseleave', this._hoverEndHandler);
      this._hoverHandler = null;
      this._hoverEndHandler = null;
    }
    
    if (this._touchStartHandler) {
      this.removeEventListener('touchstart', this._touchStartHandler);
      this.removeEventListener('touchend', this._touchEndHandler);
      this._touchStartHandler = null;
      this._touchEndHandler = null;
    }
    
    if (this._mouseDownHandler) {
      this.removeEventListener('mousedown', this._mouseDownHandler);
      this.removeEventListener('mouseup', this._mouseUpHandler);
      this._mouseDownHandler = null;
      this._mouseUpHandler = null;
    }
  }
  
  _handleHoverStart() {
    const hoverClass = this.getAttribute('hover-class');
    if (hoverClass && this.content) {
      this.content.classList.add(hoverClass);
      
      // 触发hover开始事件
      this._emitCustomEvent('hoverstart', {
        hoverClass: hoverClass
      });
      
      // hover停留时间
      const stayTime = parseInt(this.getAttribute('hover-stay-time')) || 400;
      if (this._hoverTimeout) {
        clearTimeout(this._hoverTimeout);
      }
      this._hoverTimeout = setTimeout(() => {
        this._handleHoverEnd();
      }, stayTime);
    }
  }
  
  _handleTouchStart(e) {
    this._isTapping = true;
    this._touchStartTime = Date.now();
  }
  
  _handleTouchEnd(e) {
    if (this._isTapping) {
      const touchEndTime = Date.now();
      const duration = touchEndTime - this._touchStartTime;
      
      // 判断是否为快速点击（tap）
      if (duration < 300) { // 300ms内认为是tap
        this._handleTap(e);
      }
    }
    this._isTapping = false;
    this._touchStartTime = 0;
  }
  
  _handleMouseDown(e) {
    this._isTapping = true;
    this._touchStartTime = Date.now();
  }
  
  _handleMouseUp(e) {
    if (this._isTapping) {
      const touchEndTime = Date.now();
      const duration = touchEndTime - this._touchStartTime;
      
      // 防止鼠标拖拽等操作触发tap
      if (duration < 300) {
        this._handleTap(e);
      }
    }
    this._isTapping = false;
    this._touchStartTime = 0;
  }
  
  _handleTap(e) {
    // 触发tap事件
    this._emitCustomEvent('tap', {
      originalEvent: e.type,
      timestamp: Date.now(),
      clientX: e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0),
      clientY: e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0)
    });
    
    // 同时可以触发click事件作为兼容
    this.dispatchEvent(new CustomEvent('click', {
      bubbles: true,
      composed: true,
      detail: { source: 'tap' }
    }));
  }
  
  _handleHoverEnd() {
    const hoverClass = this.getAttribute('hover-class');
    if (hoverClass && this.content) {
      this.content.classList.remove(hoverClass);
      
      // 触发hover结束事件
      this._emitCustomEvent('hoverend', {
        hoverClass: hoverClass
      });
    }
    if (this._hoverTimeout) {
      clearTimeout(this._hoverTimeout);
      this._hoverTimeout = null;
    }
  }
  
  _updateHoverClass(className) {
    // 移除旧的hover类
    if (this._oldHoverClass && this.content) {
      this.content.classList.remove(this._oldHoverClass);
    }
    this._oldHoverClass = className;
  }
  
  _updateContent() {
    // 更新内容区域
    if (this.content) {
      // 清空现有内容
      while (this.content.firstChild) {
        this.content.removeChild(this.content.firstChild);
      }
      
      // 将slot内容移动到content中
      const slot = document.createElement('slot');
      this.content.appendChild(slot);
    }
  }
  
  // 公共API方法
  addClass(className) {
    if (this.content) {
      this.content.classList.add(className);
    }
  }
  
  removeClass(className) {
    if (this.content) {
      this.content.classList.remove(className);
    }
  }
  
  hasClass(className) {
    return this.content ? this.content.classList.contains(className) : false;
  }
  
  toggleClass(className) {
    if (this.content) {
      this.content.classList.toggle(className);
    }
  }
}

// 注册自定义元素
customElements.define('mini-view', View);

export default View;
