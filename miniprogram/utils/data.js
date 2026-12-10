/* 自动生成，不要手改。来源：web/index.html
   重新生成：node tools/sync-data.mjs
   字 24 个 / 车 8 辆 / 摸底库 18 字 */

const CHARS = {
  '挖': {py:'wā',   emoji:'⛏️', word:'挖土机', anim:'swing'},
  '土': {py:'tǔ',   svg:'<svg viewBox="0 22 100 68" class="pic-svg"><path d="M5 84h90" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/><path d="M8 82c10-23 25-31 42-31s32 8 42 31z" fill="#c98b4b"/><path d="M28 82c5-13 12-18 22-18s17 5 22 18z" fill="#a86f39"/><circle cx="35" cy="68" r="3.6" fill="#8a5a2b"/><circle cx="63" cy="63" r="3" fill="#8a5a2b"/></svg>', word:'泥土', anim:'pulse'},
  '山': {py:'shān', emoji:'⛰️', word:'大山',   anim:'rise'},
  '水': {py:'shuǐ', emoji:'💧', word:'喝水',   anim:'drop'},
  '大': {py:'dà',   emoji:'🐘', word:'大象',   anim:'grow'},
  '小': {py:'xiǎo', emoji:'🐜', word:'小蚂蚁', anim:'bounce'},
  '火': {py:'huǒ',  emoji:'🔥', word:'火苗',   anim:'flicker'},
  '上': {py:'shàng',emoji:'⬆️', word:'上面',   anim:'rise'},
  '下': {py:'xià',  emoji:'⬇️', word:'下面',   anim:'sink'},
  '车': {py:'chē',  emoji:'🚗', word:'汽车',   anim:'drive'},
  '门': {py:'mén',  emoji:'🚪', word:'大门',   anim:'open'},
  '开': {py:'kāi',  emoji:'🔓', word:'开门',   anim:'open'},
  '人': {py:'rén',  emoji:'🧑', word:'大人',   anim:'bounce'},
  '口': {py:'kǒu',  emoji:'👄', word:'开口',   anim:'pulse'},
  '手': {py:'shǒu', emoji:'✋', word:'小手',   anim:'swing'},
  '日': {py:'rì',   emoji:'☀️', word:'日出',   anim:'rise'},
  '月': {py:'yuè',  emoji:'🌙', word:'月亮',   anim:'float'},
  '天': {py:'tiān', emoji:'🌤️', word:'天空',   anim:'float'},
  '木': {py:'mù',   emoji:'🌳', word:'木头',   anim:'sway'},
  '石': {py:'shí',  emoji:'🪨', word:'石头',   anim:'shake'},
  '花': {py:'huā',  emoji:'🌸', word:'花朵',   anim:'grow'},
  '牛': {py:'niú',  emoji:'🐄', word:'老牛',   anim:'bounce'},
  '羊': {py:'yáng', emoji:'🐑', word:'山羊',   anim:'bounce'},
  '米': {py:'mǐ',   emoji:'🍚', word:'大米',   anim:'float'},
};

const CARS = [
  {id:'dig',   name:'挖掘机', emoji:'🚜', chars:['挖','土','山']},
  {id:'water', name:'洒水车', emoji:'🚛', chars:['水','大','小']},
  {id:'fire',  name:'消防车', emoji:'🚒', chars:['火','上','下']},
  {id:'truck', name:'大卡车', emoji:'🚚', chars:['车','门','开']},
  {id:'train', name:'小火车', emoji:'🚂', chars:['人','口','手']},
  {id:'rocket',name:'大火箭', emoji:'🚀', chars:['日','月','天']},
  {id:'loader',name:'铲车',   emoji:'🚧', chars:['木','石','花']},
  {id:'crane', name:'吊车',   emoji:'🏗️', chars:['牛','羊','米']},
];

const PROBE_POOL = ['大','小','人','口','手','车','门','天','山','水','火','牛','羊','米','日','月','木','石'];

const ALL_CHARS = Object.keys(CHARS);

module.exports = { CHARS, CARS, PROBE_POOL, ALL_CHARS };
