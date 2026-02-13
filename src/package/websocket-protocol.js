// WebSocket协议消息类型定义
const MESSAGE_TYPES = {
  // 渲染相关
  RENDER: 'render',
  UPDATE: 'update',
  
  // 方法调用相关
  CALL_METHOD: 'callMethod',
  METHOD_RESPONSE: 'methodResponse',
  
  // 组件相关
  COMPONENT_METHOD_CALL: 'component_method_call',
  GET_COMPONENT_INFO: 'get_component_info',
  COMPONENT_INFO_RESPONSE: 'component_info_response',
  
  // 状态相关
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
  
  // 控制台消息
  CONSOLE: 'console'
};

// 消息构建器
class MessageBuilder {
  static render(html, data) {
    return {
      type: MESSAGE_TYPES.RENDER,
      payload: {
        html: html,
        data: data
      },
      timestamp: Date.now()
    };
  }
  
  static callMethod(methodName, args) {
    return {
      type: MESSAGE_TYPES.CALL_METHOD,
      payload: {
        methodName: methodName,
        args: args
      },
      timestamp: Date.now()
    };
  }
  
  static getComponentInfo(ref, method) {
    return {
      type: MESSAGE_TYPES.GET_COMPONENT_INFO,
      payload: {
        ref: ref,
        method: method
      },
      timestamp: Date.now()
    };
  }
  
  static componentInfoResponse(ref, method, result) {
    return {
      type: MESSAGE_TYPES.COMPONENT_INFO_RESPONSE,
      payload: {
        ref: ref,
        method: method,
        result: result
      },
      timestamp: Date.now()
    };
  }
  
  static componentMethodCall(ref, method, args) {
    return {
      type: MESSAGE_TYPES.COMPONENT_METHOD_CALL,
      payload: {
        ref: ref,
        method: method,
        args: args
      },
      timestamp: Date.now()
    };
  }
  
  static methodCallResponse(success, methodName, result = null, error = null) {
    return {
      type: MESSAGE_TYPES.METHOD_RESPONSE,
      payload: {
        success: success,
        methodName: methodName,
        result: result,
        error: error
      },
      timestamp: Date.now()
    };
  }
  
  static connected() {
    return {
      type: MESSAGE_TYPES.CONNECTED,
      payload: {
        message: 'WebSocket连接已建立'
      },
      timestamp: Date.now()
    };
  }
  
  static error(message, code = 'UNKNOWN_ERROR') {
    return {
      type: MESSAGE_TYPES.ERROR,
      payload: {
        code: code,
        message: message
      },
      timestamp: Date.now()
    };
  }
  
  static console(level, args) {
    return {
      type: MESSAGE_TYPES.CONSOLE,
      payload: {
        level: level,
        args: args
      },
      timestamp: Date.now()
    };
  }
}

// 消息验证器
class MessageValidator {
  static isValidMessage(message) {
    return message && 
           typeof message === 'object' && 
           message.type && 
           Object.values(MESSAGE_TYPES).includes(message.type);
  }
  
  static validateRenderMessage(message) {
    return message.payload && typeof message.payload === 'object';
  }
  
  static validateCallMethodMessage(message) {
    return message.payload && 
           message.payload.method && 
           typeof message.payload.method === 'string';
  }
  
  static validateComponentMethodCallMessage(message) {
    return message.payload && 
           message.payload.ref && 
           message.payload.method;
  }
  
  static validateGetComponentInfoMessage(message) {
    return message.payload && 
           message.payload.ref && 
           message.payload.method;
  }
}

// 兼容性方法（为保持向后兼容）
const WebSocketProtocol = {
  buildRenderMessage: (html, data) => {
    return {
      type: MESSAGE_TYPES.RENDER,
      payload: {
        html: html,
        data: data
      },
      timestamp: Date.now()
    };
  },
  
  buildConsoleMessage: (level, args) => {
    return {
      type: MESSAGE_TYPES.CONSOLE,
      payload: {
        level: level,
        args: args
      },
      timestamp: Date.now()
    };
  },
  
  buildMethodCallResponse: (success, methodName, result = null, error = null) => {
    return {
      type: MESSAGE_TYPES.METHOD_RESPONSE,  // 修正为与MESSAGE_TYPES一致
      payload: {
        success: success,
        methodName: methodName,
        result: result,
        error: error
      },
      timestamp: Date.now()
    };
  },
  
  MESSAGE_TYPES: MESSAGE_TYPES,
  MessageBuilder: MessageBuilder,
  MessageValidator: MessageValidator
};

module.exports = {
  MESSAGE_TYPES,
  MessageBuilder,
  MessageValidator,
  WebSocketProtocol
};
