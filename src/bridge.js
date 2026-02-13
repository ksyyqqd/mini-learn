const EventEmitter = require('events');

class Bridge extends EventEmitter {
  constructor() {
    super();
    // 组件实例管理
    this.componentInstances = {};
  }

  // 从 JS 发送到 Native（宿主/渲染层）
  sendToNative(cmd, payload) {
    this.emit(cmd, payload);
  }

  // 从 Native 发送到 JS
  sendToJS(cmd, payload) {
    this.emit('toJS', { cmd, payload });
  }
  
  // 组件实例管理方法
  registerComponentInstance(ref, instance) {
    this.componentInstances[`ref_${ref}`] = instance;
    console.log(`[Bridge] Registered component instance: ${ref}`);
  }

  unregisterComponentInstance(ref) {
    delete this.componentInstances[`ref_${ref}`];
    console.log(`[Bridge] Unregistered component instance: ${ref}`);
  }

  getComponentByRef(ref) {
    const instance = this.componentInstances[`ref_${ref}`];
    if (instance) {
      console.log(`[Bridge] Found component instance for ref: ${ref}`);
      return instance;
    } else {
      console.warn(`[Bridge] Component instance not found for ref: ${ref}`);
      return null;
    }
  }

  getAllComponents() {
    return { ...this.componentInstances };
  }
}

module.exports = Bridge;
