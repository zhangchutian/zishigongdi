// 小程序静态检查：WXML 里绑的事件、用到的界面状态，在 index.js 里真的有实现。
// 真机跑不了，所以把"点了没反应 / 界面永远不出现"这类错在 node 里先挡掉。
import fs from 'node:fs';
import path from 'node:path';

const WXML = fs.readFileSync(path.resolve('../miniprogram/pages/index/index.wxml'), 'utf8');
const JS = fs.readFileSync(path.resolve('../miniprogram/pages/index/index.js'), 'utf8');
const WXSS = fs.readFileSync(path.resolve('../miniprogram/pages/index/index.wxss'), 'utf8');

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

console.log('\n=== 1. 事件绑定 ===');
const handlers = [...WXML.matchAll(/bind(?:tap|change|input)="([A-Za-z0-9_]+)"/g)].map(m => m[1]);
const uniq = [...new Set(handlers)];
const missing = uniq.filter(h => !new RegExp('(^|[\\s,{])' + h + '\\s*\\(').test(JS));
check('WXML 绑的 ' + uniq.length + ' 个事件都有实现', missing.length === 0, missing.join(', '));
check('运货组词的事件都在（onHaul/onHaulTile/onHaulSay/onHaulAgain/onHaulSayWord）',
  ['onHaul', 'onHaulTile', 'onHaulSay', 'onHaulAgain', 'onHaulSayWord'].every(h => uniq.indexOf(h) >= 0));

console.log('\n=== 2. 界面状态 ===');
const views = [...WXML.matchAll(/wx:if="\{\{\s*view === '([a-z]+)'/g)].map(m => m[1]);
const setViews = [...JS.matchAll(/view:\s*'([a-z]+)'/g)].map(m => m[1]);
const badViews = views.filter(v => setViews.indexOf(v) < 0);
check('每个 wx:if 的界面都有人 setData 过去', badViews.length === 0, badViews.join(', '));
check('运货组词两个界面都被 wx:if 用到', ['haul', 'hauldone'].every(v => views.indexOf(v) >= 0));

/* WXML 用到的顶层数据名（haul.word / canHaul 这类取第一段） */
const aliases = new Set(['item', 'index']);
for (const m of WXML.matchAll(/wx:for-item="([A-Za-z0-9_]+)"/g)) aliases.add(m[1]);
const used = new Set();
for (const m of WXML.matchAll(/\{\{([^}]+)\}\}/g)) {
  // 先去掉字符串字面量，'home' 这种不是数据名
  const expr = m[1].replace(/'[^']*'/g, ' ');
  for (const id of expr.matchAll(/(^|[^.\w])([A-Za-z_][A-Za-z0-9_]*)/g)) {
    const name = id[2];
    if (aliases.has(name)) continue;
    if (['true', 'false', 'null'].indexOf(name) >= 0) continue;
    used.add(name);
  }
}
const dataKeys = new Set();
for (const m of JS.matchAll(/^\s{4}([a-zA-Z_][A-Za-z0-9_]*):/gm)) dataKeys.add(m[1]);
for (const m of JS.matchAll(/setData\(\{([\s\S]*?)\}\);/g)) {
  for (const k of m[1].matchAll(/([a-zA-Z_][A-Za-z0-9_]*)\s*:/g)) dataKeys.add(k[1]);
}
const unknown = [...used].filter(k => !dataKeys.has(k));
check('WXML 用到的数据名都能在 js 里找到来源', unknown.length === 0, unknown.join(', '));

console.log('\n=== 3. 样式 ===');
const cls = [...WXML.matchAll(/class="([^"]+)"/g)]
  .flatMap(m => m[1].replace(/\{\{[^}]*\}\}/g, ' ').split(/\s+/))
  .filter(Boolean);
const uniqCls = [...new Set(cls)];
const noStyle = uniqCls.filter(c => WXSS.indexOf('.' + c) < 0 && WXSS.indexOf('[class') < 0);
check('运货组词的类名都有样式（' + uniqCls.length + ' 个类）', noStyle.length === 0, noStyle.join(', '));
check('新增的运货样式在 wxss 里', ['haul-word', 'tile', 'cargo', 'cslot', 'truck'].every(c => WXSS.indexOf('.' + c) >= 0));

console.log('\n=== 3b. 彩色车图 ===');
check('车库和详情把 pic 传给模板', /pic: c\.pic \|\| ''/.test(JS) && /pic: car\.pic \|\| ''/.test(JS));
check('五种车图槽都有条件分支和本地路径',
  ['pendingCar.pic', 'card.pic', 'learn.car.pic', 'fixedCar.pic']
    .every(x => WXML.indexOf('wx:if="{{' + x + '}}"') >= 0) && /src="\/images\/\{\{item\.pic\}\}"/.test(WXML));
check('新图容器的尺寸和适配样式都在',
  ['slot-pic', 'cardcar-pic', 'resume-pic', 'caremoji-pic', 'bigcar-pic'].every(c => WXSS.indexOf('.' + c) >= 0));
check('车库没修的车也显示图案和真名、只挂小锁',
  /<image wx:if="\{\{item\.pic\}\}" class="slot-pic"/.test(WXML) &&
  /<view class="slot-name">\{\{item\.name\}\}<\/view>/.test(WXML) &&
  /class="slot-lock"/.test(WXML) && WXML.indexOf('❔') < 0);
check('没修的车不再整格变淡，卡通图在讲字页单独放大',
  !/\.slot\.locked\s*\{[^}]*opacity/.test(WXSS) &&
  /\.carline-art \.caremoji-pic\s*\{[^}]*width:\s*420rpx/.test(WXSS));

console.log('\n=== 4. 存档字段 ===');
check('默认存档带 haul 字段', /haulN:\s*0/.test(JS) && /haulLog:\s*\[\]/.test(JS) && /haul:\s*0/.test(JS));
check('老存档缺字段时补上', /haulLog instanceof Array/.test(JS) && /typeof this\.store\.haulN !== 'number'/.test(JS));
check('家长页有送货一行', /运货组词/.test(JS));

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
