const { CHARS, CARS, ALL_CHARS } = require('../../utils/data.js');

Page({
  data: {
    cars: [],
    total: ALL_CHARS.length,
    picked: null,
  },

  onLoad() {
    // emoji 直接当图用；只有"土"是 SVG，这里退化成文字说明
    const cars = CARS.map(car => ({
      id: car.id,
      name: car.name,
      emoji: car.emoji,
      chars: car.chars.slice(),
    }));
    this.setData({ cars });
  },

  onChar(e) {
    const c = e.currentTarget.dataset.c;
    const d = CHARS[c];
    if (!d) return;
    this.setData({
      picked: {
        c,
        py: d.py || '',
        word: d.word || '',
        pic: d.emoji || '（手绘图）',
      },
    });
  },

  closeCard() { this.setData({ picked: null }); },
  noop() {},
});
