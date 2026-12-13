/* 少数汉字没有合适的 emoji，网页版里是用手写 SVG 画的。
   小程序 WXML 没法内联 SVG，<image> 对 svg data URI 的支持也不稳，
   所以由 tools/gen-pics.mjs 用 Chrome 把那些 SVG 渲染成 PNG 放在这里。

   路径相对代码包根目录，文件名是汉字的 Unicode 码位。 */

module.exports = {
  土: '/images/pic/571f.png',
  桌: '/images/pic/684c.png',
  炮: '/images/pic/70ae.png',
  舰: '/images/pic/8230.png',
  尾: '/images/pic/5c3e.png',
  皮: '/images/pic/76ae.png',
};
