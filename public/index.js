 // 初始化WebSocket客户端
      const wsClient = new BrowserWebSocketClient('ws://localhost:3003');
      const renderEl = document.getElementById('render');
      const dataEl = document.getElementById('data');
      const statusEl = document.getElementById('connection-status');
      
      // 更新连接状态显示
      function updateConnectionStatus(status) {
        switch (status) {
          case 'connected':
            statusEl.className = 'status connected';
            statusEl.textContent = 'WebSocket: Connected';
            break;
          case 'disconnected':
            statusEl.className = 'status disconnected';
            statusEl.textContent = 'WebSocket: Disconnected';
            break;
          case 'reconnecting':
            statusEl.className = 'status reconnecting';
            statusEl.textContent = `WebSocket: Reconnecting (${wsClient.getReconnectAttempts()}/${wsClient.maxReconnectAttempts})`;
            break;
          case 'error':
            statusEl.className = 'status disconnected';
            statusEl.textContent = 'WebSocket: Connection Error';
            break;
        }
      }
      
      // 注册连接事件处理器
      wsClient.onConnection('open', () => {
        updateConnectionStatus('connected');
      });

      wsClient.onConnection('close', () => {
        updateConnectionStatus('disconnected');
      });

      wsClient.onConnection('error', () => {
        updateConnectionStatus('error');
      });

      // 注册消息处理器
      wsClient.onMessage('render', (payload) => {
        const { html, data } = payload;
        if (html) {
          renderEl.innerHTML = html;
          console.log('HTML updated, binding events...');
          setTimeout(bindEvents, 10);
          // 绑定组件事件
          setTimeout(bindComponentEvents, 10);
        }
        dataEl.textContent = JSON.stringify(data, null, 2);
      });

      wsClient.onMessage('console', (payload) => {
        const c = document.getElementById('app-console');
        const { level, args } = payload;
        const text = (args || []).map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ');
        const line = `[${level}] ${text}\n`;
        c.textContent = (c.textContent === '(waiting...)' ? '' : c.textContent) + line;
        if (console && console[level]) console[level].apply(console, args || []);
      });

      wsClient.onMessage('methodResponse', (payload) => {
        const { success, methodName, result, error } = payload;
        if (success) {
          console.log('[Frontend] Method call success:', methodName, result);
        } else {
          console.error('[Frontend] Method call failed:', methodName, error);
        }
      });

      wsClient.onMessage('component_method_call', (payload) => {
        handleComponentMethodCall(payload)
      });

      // 添加获取组件信息处理
      wsClient.onMessage('get_component_info', (payload) => {
        const { ref, method } = payload;
        console.log(`[Frontend] Received get component info request: ${method} for ref: ${ref}`);
        
        // 获取组件元素
        const componentElement = document.getElementById(ref);
        if (!componentElement) {
          console.warn(`[Frontend] Component with ref ${ref} not found`);
          return;
        }
        
        let result = null;
        
        // 根据方法名获取相应信息
        switch (method) {
          case 'getScrollInfo':
            if (componentElement.getScrollInfo) {
              result = componentElement.getScrollInfo();
              console.log(`[Frontend] Got scroll info from ${ref}:`, result);
            } else {
              // 默认滚动信息
              result = {
                scrollTop: componentElement.scrollTop || 0,
                scrollHeight: componentElement.scrollHeight || 0,
                clientHeight: componentElement.clientHeight || 0,
                scrollLeft: componentElement.scrollLeft || 0,
                scrollWidth: componentElement.scrollWidth || 0,
                clientWidth: componentElement.clientWidth || 0
              };
              console.log(`[Frontend] Got default scroll info from ${ref}:`, result);
            }
            break;
            
          case 'getInstanceInfo':
            if (componentElement.getInstanceInfo) {
              result = componentElement.getInstanceInfo();
              console.log(`[Frontend] Got instance info from ${ref}:`, result);
            } else {
              result = {
                instanceId: ref,
                ref: ref,
                tagName: componentElement.tagName
              };
              console.log(`[Frontend] Got default instance info from ${ref}:`, result);
            }
            break;
            
          default:
            if (typeof componentElement[method] === 'function') {
              result = componentElement[method]();
              console.log(`[Frontend] Got ${method} info from ${ref}:`, result);
            } else {
              console.warn(`[Frontend] Unknown info method: ${method}`);
              result = {};
            }
        }
        
        // 发送结果回后端
        const response = {
          type: 'component_info_response',
          payload: {
            ref: ref,
            method: method,
            result: result
          },
          timestamp: Date.now()
        };
        
        wsClient.send(response);
        console.log(`Component ${ref} info ${method} retrieved and sent:`, result);
      });

      wsClient.onMessage('connection', (payload) => {
        console.log('Connection status:', payload.status);
      });

      wsClient.onMessage('error', (payload) => {
        console.error('Server error:', payload.message);
      });

      // 添加全局方法调用函数
      window.callAppMethod = async function(methodName, args = {}) {
        console.log('Calling app method:', methodName, args);
        if (!wsClient.getConnected()) {
          console.error('WebSocket not connected');
          return;
        }
        
        try {
          const message = {
            type: 'callMethod',
            payload: {
              methodName: methodName,
              args: args
            },
            timestamp: Date.now()
          };
          const success = wsClient.send(message);
          if (success) {
            console.log('Method call sent to server');
          }
        } catch (error) {
          console.error('Method call error:', error);
        }
      };

      // 动态绑定事件处理器
      function bindEvents() {
        // 绑定onTap事件
        const tapElements = document.querySelectorAll('[ontap]');
        tapElements.forEach(element => {
          const methodName = element.getAttribute('ontap').replace(/\(.*\)$/, '').trim();
          // 移除现有的事件监听器（如果有的话）
          const existingHandler = element._tapHandler;
          if (existingHandler) {
            element.removeEventListener('click', existingHandler);
            element.removeEventListener('touchstart', existingHandler);
          }
          
          // 创建新的事件处理器
          const handler = function(e) {
            e.preventDefault();
            console.log('Element clicked, calling method:', methodName);
            window.callAppMethod(methodName);
          };
          
          // 存储处理器引用以便后续清理
          element._tapHandler = handler;
          
          // 添加事件监听器
          element.addEventListener('click', handler);
          element.addEventListener('touchstart', handler);
        });
        
        // 绑定传统onclick事件（向后兼容）
        const clickableElements = document.querySelectorAll('[onclick]');
        clickableElements.forEach(element => {
          const methodName = element.getAttribute('onclick').replace(/\(.*\)$/, '').trim();
          // 移除现有的事件监听器（如果有的话）
          const existingHandler = element._clickHandler;
          if (existingHandler) {
            element.removeEventListener('click', existingHandler);
          }
          
          // 创建新的事件处理器
          const handler = function(e) {
            e.preventDefault();
            console.log('Element clicked, calling method:', methodName);
            window.callAppMethod(methodName);
          };
          
          // 存储处理器引用以便后续清理
          element._clickHandler = handler;
          
          // 添加事件监听器
          element.addEventListener('click', handler);
        });
      }
      
      // 绑定组件事件
      function bindComponentEvents() {
        // 为scroll-view组件绑定滚动事件
        const scrollViews = document.querySelectorAll('scroll-view');
        scrollViews.forEach(sv => {
          sv.addEventListener('scroll', (e) => {
            console.log('ScrollView scrolled:', e.detail);
          });
          
          sv.addEventListener('scrolltoupper', (e) => {
            console.log('ScrollView reached upper bound:', e.detail);
          });
          
          sv.addEventListener('scrolltolower', (e) => {
            console.log('ScrollView reached lower bound:', e.detail);
          });
        });
      }
      
      // 处理组件方法调用
      function handleComponentMethodCall(payload) {
        const { ref, method, args } = payload;
        console.log(`[Frontend] Received component method call: ${method} for ref: ${ref}`, args);
        
        // 获取组件元素
        const componentElement = document.getElementById(ref);
        if (!componentElement) {
          console.warn(`[Frontend] Component with ref ${ref} not found`);
          return;
        }
        
        // 根据组件类型和方法名执行相应操作
        switch (method) {
          // View组件方法
          case 'addClass':
            if (componentElement.addClass) {
              componentElement.addClass(args[0]);
            } else if (componentElement.shadowRoot) {
              // 兼容直接操作shadow DOM的情况
              const content = componentElement.shadowRoot.querySelector('.view-content');
              if (content && args[0]) {
                content.classList.add(args[0]);
              }
            }
            break;
            
          case 'removeClass':
            if (componentElement.removeClass) {
              componentElement.removeClass(args[0]);
            } else if (componentElement.shadowRoot) {
              const content = componentElement.shadowRoot.querySelector('.view-content');
              if (content && args[0]) {
                content.classList.remove(args[0]);
              }
            }
            break;
            
          case 'hasClass':
            if (componentElement.hasClass) {
              return componentElement.hasClass(args[0]);
            } else if (componentElement.shadowRoot) {
              const content = componentElement.shadowRoot.querySelector('.view-content');
              if (content && args[0]) {
                return content.classList.contains(args[0]);
              }
            }
            return false;
            
          case 'toggleClass':
            if (componentElement.toggleClass) {
              componentElement.toggleClass(args[0]);
            } else if (componentElement.shadowRoot) {
              const content = componentElement.shadowRoot.querySelector('.view-content');
              if (content && args[0]) {
                content.classList.toggle(args[0]);
              }
            }
            break;
            
          // ScrollView组件方法
          case 'scrollTo':
            if (componentElement.scrollTo) {
              componentElement.scrollTo(...args);
            }
            break;
            
          case 'scrollToTop':
            if (componentElement.scrollToTop) {
              componentElement.scrollToTop(...args);
            }
            break;
            
          case 'scrollToLeft':
            if (componentElement.scrollToLeft) {
              componentElement.scrollToLeft(...args);
            }
            break;
            
          default:
            console.warn(`[Frontend] Unknown method: ${method}`);
        }
      }

      // 连接WebSocket
      wsClient.connect();
      
      // 初始绑定事件
      // setTimeout(bindEvents, 100);
      // setTimeout(bindComponentEvents, 100);
