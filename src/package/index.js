const WebSocketServer = require('./websocket-server');
const WebSocketClient = require('./websocket-client');
const websocketProtocol = require('./websocket-protocol');

/**
 * WebSocket Package
 * 导出所有WebSocket相关模块
 */

// 导出兼容性对象
const WebSocketProtocol = websocketProtocol.WebSocketProtocol || websocketProtocol;

module.exports = {
  WebSocketServer,
  WebSocketClient,
  WebSocketProtocol
};
