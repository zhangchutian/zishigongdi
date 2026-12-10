App({
  globalData: {
    // 存档在本地，不上传。孩子的东西不该往外传。
    KEY: 'zishigongdi_v1',
  },
  onLaunch() {
    const saved = wx.getStorageSync(this.globalData.KEY);
    if (!saved) {
      wx.setStorageSync(this.globalData.KEY, {
        known: [], done: [], unlocked: [], stars: 0, probed: false,
      });
    }
  },
});
