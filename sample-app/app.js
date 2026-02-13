// 小程序示例：注册生命周期并定期更新数据
App({
  data: {
    count: 0,
    message: 'Hello MiniApp!',
    items: ['Apple', 'Banana', 'Cherry']
  },

  handleUpdate() {
    this.setData({
      count: this.data.count + 1
    });
    console.log('Count updated to:', this.data.count);
  },

  handleChangeMessage() {
    this.setData({
      message: 'Message changed!'
    });
    console.log('Message updated');
  },

  // 加载scroll-view示例
  loadScrollViewDemo() {
    console.log('Loading scroll-view demo...');
    
    // 这里可以实现动态加载不同的模板和逻辑
    // 为了演示，我们简单地更新数据来展示scroll-view功能
    
    this.setData({
      message: 'ScrollView Demo Loaded',
      items: [
        'ScrollView Item 1',
        'ScrollView Item 2', 
        'ScrollView Item 3',
        'ScrollView Item 4',
        'ScrollView Item 5',
        'ScrollView Item 6',
        'ScrollView Item 7',
        'ScrollView Item 8'
      ]
    });
  },

  // 通过ref调用scroll-view的滚动方法
  scrollToTop() {
    console.log('调用滚动到顶部方法');
    // 通过全局方法获取组件实例
    const scrollView = this.getComponentByRef('scrollView1');
    if (scrollView && typeof scrollView.scrollToTop === 'function') {
      scrollView.scrollTo(0,0,500);
      console.log('已调用scroll-view滚动到顶部');
    } else {
      console.warn('未找到scroll-view组件实例或方法不可用');
    }
  },

  scrollToBottom() {
    console.log('调用滚动到底部方法');
    const scrollView = this.getComponentByRef('scrollView1');
    if (scrollView && typeof scrollView.getScrollInfo === 'function') {
      // 获取滚动信息来计算底部位置
      const scrollInfo = scrollView.getScrollInfo();
      if (scrollInfo && scrollInfo.scrollHeight && scrollInfo.clientHeight) {
        const bottomPosition = scrollInfo.scrollHeight - scrollInfo.clientHeight;
        scrollView.scrollTo(0,bottomPosition,1500);
        console.log('已调用scroll-view滚动到底部，位置:', bottomPosition);
      }
    } else {
      console.warn('未找到scroll-view组件实例或方法不可用');
    }
  },


  // 获取滚动信息
  getScrollViewInfo() {
    console.log('获取scroll-view滚动信息');
    const scrollView = this.getComponentByRef('scrollView1');
    if (scrollView && typeof scrollView.getScrollInfo === 'function') {
      const scrollInfo = scrollView.getScrollInfo();
      console.log('scroll-view滚动信息:', scrollInfo);
      return scrollInfo;
    } else {
      console.warn('未找到scroll-view组件实例或方法不可用');
      return null;
    }
  },

  onLaunch() {
    console.log('App launched');
  },

  onShow() {
    console.log('App shown');
  }
});
