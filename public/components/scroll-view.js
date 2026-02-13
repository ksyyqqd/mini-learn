// 先导入基础组件类
import  BaseMiniAppComponent  from './base-component.js';

class ScrollView extends BaseMiniAppComponent {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    
    // 滚动相关属性
    this._isScrolling = false;
    this._scrollTimer = null;
    this._lastScrollTop = 0;
    this._lastScrollLeft = 0;
    this._scrollThreshold = { upper: 50, lower: 50 };
    
    // 创建组件样式和结构
    this._createStyles();
    this._createStructure();
  }
  
  // 扩展自定义事件集合
  _extendCustomEvents() {
    // 添加scroll-view特有的事件
    const scrollEvents = ['scroll', 'scrolltoupper', 'scrolltolower', 'tap'];
    // 合并基础事件和scroll特有事件
    this.customEvents = [...(this.customEvents || []), ...scrollEvents];
  }
  
  _createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block !important;
        position: relative;
        overflow: hidden;
        cursor: pointer; /* 添加手型光标提示可点击 */
      }
      
      .scroll-container {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: scroll;
      }
      
      .scroll-content {
        position: absolute;
        width: 100%;
        min-height: 100%;
      }
      
      .scroll-vertical {
        overflow-y: auto;
        overflow-x: hidden;
      }
      
      .scroll-horizontal {
        overflow-x: auto;
        overflow-y: hidden;
      }
      
      .scroll-both {
        overflow: auto;
      }
      
      /* 滚动条样式 */
      .scroll-content::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }
      
      .scroll-content::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 3px;
      }
      
      .scroll-content::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 3px;
      }
      
      .scroll-content::-webkit-scrollbar-thumb:hover {
        background: #a8a8a8;
      }
    `;
    this.shadowRoot.appendChild(style);
  }
  
  _createStructure() {
    // 创建滚动容器
    const container = document.createElement('div');
    container.className = 'scroll-container';
    
    // 创建滚动内容区域
    const content = document.createElement('div');
    content.className = 'scroll-content';
    
    container.appendChild(content);
    this.shadowRoot.appendChild(container);
    
    // 保存引用
    this.container = container;
    this.content = content;
  }
  
  static get observedAttributes() {
    return [
      ...super.observedAttributes,
      'scroll-x', 
      'scroll-y', 
      'upper-threshold', 
      'lower-threshold',
      'scroll-top',
      'scroll-left',
      'scroll-into-view'
    ];
  }
  
  connectedCallback() {
    super.connectedCallback();
    // ScrollView特有初始化
    this._initializeScroll();
    this._bindScrollEvents();
    this._bindTapEvent();
    // 确保内容正确显示
    this._updateContent();
  }
  
  disconnectedCallback() {
    super.disconnectedCallback();
    this._unbindScrollEvents();
    this._unbindTapEvent();
  }
  
  attributeChangedCallback(name, oldValue, newValue) {
    super.attributeChangedCallback(name, oldValue, newValue);
    
    switch (name) {
      case 'scroll-x':
      case 'scroll-y':
        this._updateScrollDirection();
        break;
      case 'scroll-top':
        this.scrollToTop(parseInt(newValue) || 0);
        break;
      case 'scroll-left':
        this.scrollToLeft(parseInt(newValue) || 0);
        break;
      case 'upper-threshold':
        this._scrollThreshold.upper = parseInt(newValue) || 50;
        break;
      case 'lower-threshold':
        this._scrollThreshold.lower = parseInt(newValue) || 50;
        break;
    }
  }
  
  _setupEventListeners() {
    super._setupEventListeners();
    // ScrollView不需要额外的基础事件绑定
  }
  
  _initializeScroll() {
    this._updateScrollDirection();
    
    // 设置初始滚动位置
    const scrollTop = parseInt(this.getAttribute('scroll-top')) || 0;
    const scrollLeft = parseInt(this.getAttribute('scroll-left')) || 0;
    
    if (scrollTop > 0) {
      this.scrollToTop(scrollTop);
    }
    if (scrollLeft > 0) {
      this.scrollToLeft(scrollLeft);
    }
  }
  
  _updateScrollDirection() {
    const scrollX = this.hasAttribute('scroll-x');
    const scrollY = this.hasAttribute('scroll-y');
    
    this.content.className = 'scroll-content';
    
    if (scrollX && scrollY) {
      this.content.classList.add('scroll-both');
    } else if (scrollX) {
      this.content.classList.add('scroll-horizontal');
    } else if (scrollY) {
      this.content.classList.add('scroll-vertical');
    } else {
      // 默认支持垂直滚动
      this.content.classList.add('scroll-vertical');
    }
  }

  _updateContent() {
    // 清空现有内容
    this.content.innerHTML = '';
    
    // 将light DOM中的内容移动到shadow DOM的content区域
    // 使用MutationObserver监听子节点变化
    const moveContent = () => {
      // 清空现有的内容
      this.content.innerHTML = '';
      
      // 将所有子节点克隆并添加到content中
      Array.from(this.childNodes).forEach(child => {
        if (child.nodeType === Node.ELEMENT_NODE || child.nodeType === Node.TEXT_NODE) {
          // 对于文本节点，直接添加
          if (child.nodeType === Node.TEXT_NODE) {
            this.content.appendChild(document.createTextNode(child.textContent));
          } else {
            // 对于元素节点，克隆并添加
            this.content.appendChild(child.cloneNode(true));
          }
        }
      });
    };
    
    // 立即执行一次
    moveContent();
    
    // 监听子节点变化
    if (!this._mutationObserver) {
      this._mutationObserver = new MutationObserver(() => {
        moveContent();
      });
      this._mutationObserver.observe(this, {
        childList: true,
        subtree: true
      });
    }
  }
  _bindScrollEvents() {
    // 监听滚动事件
    this.content.addEventListener('scroll', (e) => {
      this._handleScroll(e);
    });
  }
  
  _unbindScrollEvents() {
    if (this.content) {
      this.content.removeEventListener('scroll', this._handleScroll);
    }
  }
  
  _bindTapEvent() {
    let tapStartX = 0;
    let tapStartY = 0;
    let isTap = false;
    
    // 触摸开始
    this.content.addEventListener('touchstart', (e) => {
      const touch = e.touches[0];
      tapStartX = touch.clientX;
      tapStartY = touch.clientY;
      isTap = true;
    }, { passive: true });
    
    // 触摸移动
    this.content.addEventListener('touchmove', (e) => {
      // 如果移动距离超过阈值，则不是tap
      const touch = e.touches[0];
      const deltaX = Math.abs(touch.clientX - tapStartX);
      const deltaY = Math.abs(touch.clientY - tapStartY);
      if (deltaX > 10 || deltaY > 10) {
        isTap = false;
      }
    }, { passive: true });
    
    // 触摸结束
    this.content.addEventListener('touchend', (e) => {
      if (isTap) {
        this._emitCustomEvent('tap', {
          detail: {
            x: tapStartX,
            y: tapStartY
          },
          timeStamp: e.timeStamp
        });
      }
    }, { passive: true });
    
    // 鼠标点击（兼容桌面端）
    this.content.addEventListener('click', (e) => {
      this._emitCustomEvent('tap', {
        detail: {
          x: e.clientX,
          y: e.clientY
        },
        timeStamp: e.timeStamp
      });
    });
  }
  
  _unbindTapEvent() {
    // 移除所有tap相关事件监听器
    // 实际项目中可能需要存储handler引用以便正确移除
  }
  
  // 更新内容显示
  _updateContent() {
    // 清空现有内容
    this.content.innerHTML = '';
    
    // 将light DOM中的内容移动到shadow DOM的content区域
    const lightChildren = Array.from(this.childNodes);
    lightChildren.forEach(child => {
      if (child.nodeType === Node.ELEMENT_NODE || child.nodeType === Node.TEXT_NODE) {
        this.content.appendChild(child.cloneNode(true));
      }
    });
  }
  
  _handleScroll(event) {
    if (this._isScrolling) return;
    
    this._isScrolling = true;
    
    const scrollTop = this.content.scrollTop;
    const scrollLeft = this.content.scrollLeft;
    const scrollHeight = this.content.scrollHeight;
    const scrollWidth = this.content.scrollWidth;
    const clientHeight = this.content.clientHeight;
    const clientWidth = this.content.clientWidth;
    
    // 触发滚动事件
    this._emitCustomEvent('scroll', {
      scrollTop: scrollTop,
      scrollLeft: scrollLeft,
      scrollHeight: scrollHeight,
      scrollWidth: scrollWidth,
      clientHeight: clientHeight,
      clientWidth: clientWidth
    });
    
    // 检查是否到达上边界
    const upperThreshold = parseInt(this.getAttribute('upper-threshold')) || 50;
    if (scrollTop <= upperThreshold) {
      this._emitCustomEvent('scrolltoupper', {
        direction: 'top',
        scrollTop: scrollTop
      });
    }
    
    // 检查是否到达下边界
    const lowerThreshold = parseInt(this.getAttribute('lower-threshold')) || 50;
    if (scrollTop >= (scrollHeight - clientHeight - lowerThreshold)) {
      this._emitCustomEvent('scrolltolower', {
        direction: 'bottom',
        scrollTop: scrollTop
      });
    }
    
    // 防抖处理
    clearTimeout(this._scrollTimer);
    this._scrollTimer = setTimeout(() => {
      this._isScrolling = false;
      this._lastScrollTop = scrollTop;
      this._lastScrollLeft = scrollLeft;
    }, 100);
  }
  
  // 公共方法
  scrollToTop(position) {
    this.container.scrollTop = position;
    this._emitCustomEvent('scrolltotop', { position });
  }
  
  scrollToLeft(position) {
    this.container.scrollLeft = position;
    this._emitCustomEvent('scrolltoleft', { position });
  }
  
  _scrollIntoView(id) {
    if (!id) return;
    
    // 查找目标元素
    const targetElement = this.container.querySelector(`#${id}`);
    if (targetElement) {
      targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }
  
  // 公共API方法
  scrollTo(x, y, duration = 0) {
    if (duration > 0) {
      this._smoothScrollTo(x, y, duration);
    } else {
      if (x !== undefined) this.container.scrollLeft = x;
      if (y !== undefined) this.container.scrollTop = y;
    }
  }
  
  scrollToTop(position, duration = 0) {
    if (duration > 0) {
      this._smoothScrollTo(null, position, duration);
    } else {
      this.container.scrollTop = position;
    }
  }
  
  scrollToLeft(position, duration = 0) {
    if (duration > 0) {
      this._smoothScrollTo(position, null, duration);
    } else {
      this.container.scrollLeft = position;
    }
  }
  
  _smoothScrollTo(x, y, duration) {
    const startX = this.container.scrollLeft;
    const startY = this.container.scrollTop;
    const deltaX = x !== null ? x - startX : 0;
    const deltaY = y !== null ? y - startY : 0;
    const startTime = performance.now();
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // 使用ease-out缓动函数
      const ease = 1 - Math.pow(1 - progress, 3);
      
      if (x !== null) {
        this.container.scrollLeft = startX + deltaX * ease;
      }
      if (y !== null) {
        this.container.scrollTop = startY + deltaY * ease;
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }
  
  getScrollInfo() {
    return {
      scrollTop: this.content.scrollTop,
      scrollLeft: this.content.scrollLeft,
      scrollHeight: this.content.scrollHeight,
      scrollWidth: this.content.scrollWidth,
      clientHeight: this.content.clientHeight,
      clientWidth: this.content.clientWidth
    };
  }
  
  // CSS类操作方法
  addClass(className) {
    this.content.classList.add(className);
  }
  
  removeClass(className) {
    this.content.classList.remove(className);
  }
  
  hasClass(className) {
    return this.content.classList.contains(className);
  }
  
  toggleClass(className) {
    this.content.classList.toggle(className);
  }
  
  // 重写基础方法
  getInstanceInfo() {
    const baseInfo = super.getInstanceInfo();
    return {
      ...baseInfo,
      scrollInfo: this.getScrollInfo(),
      scrollThreshold: this._scrollThreshold
    };
  }
}

// 注册自定义元素
customElements.define('scroll-view', ScrollView);

// 导出组件类
export default ScrollView;
