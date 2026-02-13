const fs = require('fs');
const vm = require('vm');

/**
 * Runtime - 运行小程序逻辑的沙箱执行器
 * - 提供 `App` 注册函数，允许小程序通过 `App({ onLaunch, onShow, onHide, ... })` 注册生命周期方法
 * - 在加载小程序脚本后会自动触发 `onLaunch`（如果存在）
 * - 提供 `triggerLifecycle(name, ...args)` 方法，可由宿主在合适时机触发其他生命周期
 */
class Runtime {
  constructor(bridge) {
    this.bridge = bridge;
    console.log('[Runtime] Constructor called, bridge:', !!bridge);
    console.log('[Runtime] Bridge getComponentByRef:', typeof bridge?.getComponentByRef);
    // 存放通过 App() 注册或 module.exports 导出的应用对象
    this.app = null;
  }

  /**
   * 运行指定的脚本文件（例如 sample-app/app.js）
   * @param {string} filePath
   */
  run(filePath) {
    const code = fs.readFileSync(filePath, 'utf8');
    const runtime = this;

   
    // 自定义 console：既写入宿主终端，也通过 bridge 转发到渲染器/浏览器
    const sandboxConsole = {
      log: (...args) => {
        if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
          runtime.bridge.sendToNative('console', { level: 'log', args });
        }
      },
      info: (...args) => {
        if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
          runtime.bridge.sendToNative('console', { level: 'info', args });
        }
      },
      warn: (...args) => {
        if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
          runtime.bridge.sendToNative('console', { level: 'warn', args });
        }
      },
      error: (...args) => {
        if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
          runtime.bridge.sendToNative('console', { level: 'error', args });
        }
      }
    };

    const sandbox = {
      console: sandboxConsole,
      // 小程序常用 API：把数据发到宿主/渲染层（由 bridge 转发）
      // setData: (data) => {
      //   if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
      //     runtime.bridge.sendToNative('setData', data);
      //   }
      // },
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      // 通过 App 注册生命周期对象
      App: function(appDef) {
        // 创建或使用传入的 appDef 对象
        runtime.app = appDef || {};
        
        // 为 App 实例注入 setData 方法
        runtime.app.setData = function(newData) {
          // 确保 data 对象存在
          if (!this.data) {
            this.data = {};
          }
          
          // 合并新数据
          Object.assign(this.data, newData);
          
          // 通过 bridge 通知渲染层更新
          if (runtime.bridge && typeof runtime.bridge.sendToNative === 'function') {
            try {
              runtime.bridge.sendToNative('setData', this.data);
            } catch (e) {
              console.error('[Runtime] Failed to send data via bridge', e);
            }
          }
        };
        
        // 注入组件实例访问方法
        runtime.app.getComponentByRef = function(ref) {
          console.log('[Runtime.App] getComponentByRef called with ref:', ref);
          console.log('[Runtime.App] runtime.bridge:', !!runtime.bridge);
          console.log('[Runtime.App] runtime.bridge.getComponentByRef:', typeof runtime.bridge?.getComponentByRef);
          
          if (runtime.bridge && typeof runtime.bridge.getComponentByRef === 'function') {
            return runtime.bridge.getComponentByRef(ref);
          }
          console.warn('[Runtime] Bridge getComponentByRef method not available');
          return null;
        };
        
        // 立即触发 onLaunch（兼容惯例）
        if (typeof runtime.app.onLaunch === 'function') {
          try {
            runtime.app.onLaunch.call(runtime.app);
          } catch (e) {
            console.error('[Runtime] App.onLaunch error', e);
          }
        }
      },
      // 提供 module.exports/exports 兼容
      module: { exports: {} },
      exports: {},
      // 限制性空 global 对象，避免暴露敏感能力
      global: {}
    };

    vm.createContext(sandbox);
    try {
      const wrapped = `(function(){\n${code}\n})();`;
      vm.runInContext(wrapped, sandbox, { filename: filePath });
    } catch (e) {
      console.error('[Runtime] error running script', e);
    }
  }

  /**
   * 触发任意生命周期方法（宿主调用）
   * 例如：runtime.triggerLifecycle('onShow', { path: '/index' })
   */
  triggerLifecycle(name, ...args) {
    if (this.app && typeof this.app[name] === 'function') {
      try {
        this.app[name].apply(this.app, args);
      } catch (e) {
        console.error(`[Runtime] lifecycle ${name} error`, e);
      }
    }
  }
  /**
   * 调用 App 实例上的方法
   * @param {string} methodName - 方法名
   * @param {...any} args - 参数列表
   */
  callMethod(methodName, ...args) {
    if (this.app && typeof this.app[methodName] === 'function') {
      try {
        return this.app[methodName].apply(this.app, args);
      } catch (error) {
        console.error(`[Runtime] Error calling method ${methodName}:`, error);
        throw error;
      }
    } else {
      console.warn(`[Runtime] Method ${methodName} not found in App object`);
      return null;
    }
  }
  
  /**
   * 通过ref获取组件实例
   * @param {string} ref - 组件引用
   */
  getComponentByRef(ref) {
    if (this.bridge && typeof this.bridge.getComponentByRef === 'function') {
      return this.bridge.getComponentByRef(ref);
    }
    console.warn('[Runtime] Bridge getComponentByRef method not available');
    return null;
  }
}

module.exports = Runtime;
