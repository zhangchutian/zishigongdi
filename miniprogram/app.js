App({
  onLaunch() {
    // 这条很关键：小程序音频默认跟随系统静音键，
    // 家里手机经常是静音的，孩子会以为"没声音"。
    // 游戏音不需要用户静音控制，直接忽略静音键。
    try {
      wx.setInnerAudioOption({
        obeyMuteSwitch: false,
        mixWithOther: false,
      });
    } catch (e) {}
  },
});
