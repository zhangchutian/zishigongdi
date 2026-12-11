/* 自动生成，不要手改。来源：web/index.html
   重新生成：node tools/sync-data.mjs
   字 102 个 / 车 34 辆 / 摸底库 24 字 */

const CHARS = {
  /* 数字 */
  '一': {py:'yī',    emoji:'1️⃣', word:'一个',   anim:'pulse'},
  '二': {py:'èr',    emoji:'2️⃣', word:'二月',   anim:'pulse'},
  '三': {py:'sān',   emoji:'3️⃣', word:'三个',   anim:'pulse'},
  '四': {py:'sì',    emoji:'4️⃣', word:'四个',   anim:'pulse'},
  '五': {py:'wǔ',    emoji:'5️⃣', word:'五个',   anim:'pulse'},
  '六': {py:'liù',   emoji:'6️⃣', word:'六个',   anim:'pulse'},
  '七': {py:'qī',    emoji:'7️⃣', word:'七个',   anim:'pulse'},
  '八': {py:'bā',    emoji:'8️⃣', word:'八个',   anim:'pulse'},
  '九': {py:'jiǔ',   emoji:'9️⃣', word:'九个',   anim:'pulse'},
  '十': {py:'shí',   emoji:'🔟', word:'十个',   anim:'pulse'},
  /* 身体 */
  '人': {py:'rén',   emoji:'🧑', word:'大人',   anim:'bounce'},
  '口': {py:'kǒu',   emoji:'👄', word:'开口',   anim:'pulse'},
  '手': {py:'shǒu',  emoji:'✋', word:'小手',   anim:'swing'},
  '足': {py:'zú',    emoji:'🦶', word:'足球',   anim:'bounce'},
  '眼': {py:'yǎn',   emoji:'👁️', word:'眼睛',   anim:'pulse'},
  '鼻': {py:'bí',    emoji:'👃', word:'鼻子',   anim:'pulse'},
  '牙': {py:'yá',    emoji:'🦷', word:'刷牙',   anim:'shake'},
  '头': {py:'tóu',   emoji:'👤', word:'头发',   anim:'bounce'},
  '心': {py:'xīn',   emoji:'❤️', word:'小心',   anim:'pulse'},
  /* 家人 */
  '爸': {py:'bà',    emoji:'👨', word:'爸爸',   anim:'bounce'},
  '妈': {py:'mā',    emoji:'👩', word:'妈妈',   anim:'bounce'},
  '家': {py:'jiā',   emoji:'🏠', word:'回家',   anim:'grow'},
  /* 大小方位 */
  '大': {py:'dà',    emoji:'🐘', word:'大象',   anim:'grow'},
  '小': {py:'xiǎo',  emoji:'🐜', word:'小蚂蚁', anim:'bounce'},
  '上': {py:'shàng', emoji:'⬆️', word:'上面',   anim:'rise'},
  '下': {py:'xià',   emoji:'⬇️', word:'下面',   anim:'sink'},
  '高': {py:'gāo',   emoji:'🏢', word:'高楼',   anim:'grow'},
  /* 自然 */
  '日': {py:'rì',    emoji:'☀️', word:'日出',   anim:'rise'},
  '月': {py:'yuè',   emoji:'🌙', word:'月亮',   anim:'float'},
  '天': {py:'tiān',  emoji:'🌤️', word:'天空',   anim:'float'},
  '云': {py:'yún',   emoji:'☁️', word:'白云',   anim:'float'},
  '雨': {py:'yǔ',    emoji:'🌧️', word:'下雨',   anim:'drop'},
  '雪': {py:'xuě',   emoji:'❄️', word:'雪花',   anim:'drop'},
  '风': {py:'fēng',  emoji:'🌬️', word:'大风',   anim:'sway'},
  '星': {py:'xīng',  emoji:'⭐', word:'星星',   anim:'pulse'},
  '山': {py:'shān',  emoji:'⛰️', word:'大山',   anim:'rise'},
  '海': {py:'hǎi',   emoji:'🌊', word:'大海',   anim:'float'},
  '河': {py:'hé',    emoji:'🏞️', word:'小河',   anim:'drive'},
  /* 植物 */
  '木': {py:'mù',    emoji:'🌳', word:'木头',   anim:'sway'},
  '花': {py:'huā',   emoji:'🌸', word:'花朵',   anim:'grow'},
  '草': {py:'cǎo',   emoji:'🌿', word:'小草',   anim:'sway'},
  '叶': {py:'yè',    emoji:'🍃', word:'叶子',   anim:'float'},
  '田': {py:'tián',  emoji:'🌾', word:'稻田',   anim:'sway'},
  '果': {py:'guǒ',   emoji:'🍎', word:'苹果',   anim:'bounce'},
  /* 动物 */
  '牛': {py:'niú',   emoji:'🐂', word:'老牛',   anim:'bounce'},
  '羊': {py:'yáng',  emoji:'🐑', word:'山羊',   anim:'bounce'},
  '马': {py:'mǎ',    emoji:'🐴', word:'小马',   anim:'bounce'},
  '猪': {py:'zhū',   emoji:'🐷', word:'小猪',   anim:'bounce'},
  '狗': {py:'gǒu',   emoji:'🐶', word:'小狗',   anim:'bounce'},
  '猫': {py:'māo',   emoji:'🐱', word:'小猫',   anim:'bounce'},
  '鸡': {py:'jī',    emoji:'🐔', word:'小鸡',   anim:'bounce'},
  '鸭': {py:'yā',    emoji:'🦆', word:'小鸭',   anim:'bounce'},
  '鱼': {py:'yú',    emoji:'🐟', word:'小鱼',   anim:'float'},
  '鸟': {py:'niǎo',  emoji:'🐦', word:'小鸟',   anim:'float'},
  '虫': {py:'chóng', emoji:'🐛', word:'小虫',   anim:'sway'},
  '兔': {py:'tù',    emoji:'🐰', word:'兔子',   anim:'bounce'},
  /* 吃的 */
  '米': {py:'mǐ',    emoji:'🍚', word:'米饭',   anim:'float'},
  '饭': {py:'fàn',   emoji:'🍱', word:'吃饭',   anim:'pulse'},
  '蛋': {py:'dàn',   emoji:'🥚', word:'鸡蛋',   anim:'bounce'},
  '瓜': {py:'guā',   emoji:'🍉', word:'西瓜',   anim:'pulse'},
  '糖': {py:'táng',  emoji:'🍬', word:'糖果',   anim:'bounce'},
  '菜': {py:'cài',   emoji:'🥬', word:'青菜',   anim:'grow'},
  /* 家里的东西 */
  '车': {py:'chē',   emoji:'🚗', word:'汽车',   anim:'drive'},
  '门': {py:'mén',   emoji:'🚪', word:'大门',   anim:'open'},
  '窗': {py:'chuāng',emoji:'🪟', word:'窗户',   anim:'open'},
  '床': {py:'chuáng',emoji:'🛏️', word:'小床',   anim:'float'},
  '书': {py:'shū',   emoji:'📖', word:'看书',   anim:'pulse'},
  '笔': {py:'bǐ',    emoji:'✏️', word:'铅笔',   anim:'swing'},
  '衣': {py:'yī',    emoji:'👕', word:'衣服',   anim:'sway'},
  '帽': {py:'mào',   emoji:'🧢', word:'帽子',   anim:'bounce'},
  '鞋': {py:'xié',   emoji:'👟', word:'鞋子',   anim:'bounce'},
  '伞': {py:'sǎn',   emoji:'☂️', word:'雨伞',   anim:'float'},
  '球': {py:'qiú',   emoji:'⚽', word:'皮球',   anim:'bounce'},
  '碗': {py:'wǎn',   emoji:'🥣', word:'饭碗',   anim:'pulse'},
  '勺': {py:'sháo',  emoji:'🥄', word:'勺子',   anim:'swing'},
  '杯': {py:'bēi',   emoji:'🥤', word:'杯子',   anim:'pulse'},
  '钟': {py:'zhōng', emoji:'⏰', word:'时钟',   anim:'swing'},
  /* 路上 */
  '路': {py:'lù',    emoji:'🛣️', word:'马路',   anim:'drive'},
  '桥': {py:'qiáo',  emoji:'🌉', word:'小桥',   anim:'pulse'},
  '船': {py:'chuán', emoji:'🚢', word:'小船',   anim:'float'},
  /* 颜色 */
  '红': {py:'hóng',  emoji:'🔴', word:'红色',   anim:'pulse'},
  '黄': {py:'huáng', emoji:'🟡', word:'黄色',   anim:'pulse'},
  '蓝': {py:'lán',   emoji:'🔵', word:'蓝色',   anim:'pulse'},
  '白': {py:'bái',   emoji:'⚪', word:'白色',   anim:'pulse'},
  '黑': {py:'hēi',   emoji:'⚫', word:'黑色',   anim:'pulse'},
  /* 动作 */
  '开': {py:'kāi',   emoji:'🔓', word:'开门',   anim:'open'},
  '关': {py:'guān',  emoji:'🔒', word:'关门',   anim:'pulse'},
  '走': {py:'zǒu',   emoji:'🚶', word:'走路',   anim:'drive'},
  '跑': {py:'pǎo',   emoji:'🏃', word:'跑步',   anim:'bounce'},
  '飞': {py:'fēi',   emoji:'✈️', word:'飞机',   anim:'float'},
  '看': {py:'kàn',   emoji:'👀', word:'看见',   anim:'pulse'},
  '听': {py:'tīng',  emoji:'👂', word:'听话',   anim:'pulse'},
  '吃': {py:'chī',   emoji:'🍽️', word:'吃饭',   anim:'pulse'},
  '喝': {py:'hē',    emoji:'🥛', word:'喝水',   anim:'pulse'},
  '睡': {py:'shuì',  emoji:'😴', word:'睡觉',   anim:'float'},
  /* 挖/土/石/水/火/电/灯 跟着原来的位置放在下面，保证旧车不断档 */
  '挖': {py:'wā',   emoji:'⛏️', word:'挖土机', anim:'swing'},
  '土': {py:'tǔ',   svg:'<svg viewBox="0 22 100 68" class="pic-svg"><path d="M5 84h90" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/><path d="M8 82c10-23 25-31 42-31s32 8 42 31z" fill="#c98b4b"/><path d="M28 82c5-13 12-18 22-18s17 5 22 18z" fill="#a86f39"/><circle cx="35" cy="68" r="3.6" fill="#8a5a2b"/><circle cx="63" cy="63" r="3" fill="#8a5a2b"/></svg>', word:'泥土', anim:'pulse'},
  '石': {py:'shí',  emoji:'🪨', word:'石头',   anim:'shake'},
  '水': {py:'shuǐ', emoji:'💧', word:'喝水',   anim:'drop'},
  '火': {py:'huǒ',  emoji:'🔥', word:'火苗',   anim:'flicker'},
  '电': {py:'diàn', emoji:'⚡', word:'闪电',   anim:'flicker'},
  '灯': {py:'dēng', emoji:'💡', word:'电灯',   anim:'pulse'},
};

const CARS = [
  /* —— 数字 —— */
  {id:'num1',   name:'小汽车',  emoji:'🚗', chars:['一','大','小']},
  {id:'num2',   name:'出租车',  emoji:'🚕', chars:['二','三','四']},
  {id:'num3',   name:'面包车',  emoji:'🚐', chars:['五','六','七']},
  {id:'rocket', name:'大火箭',  emoji:'🚀', chars:['八','九','十']},
  /* —— 身体 / 家人 —— */
  {id:'bus',    name:'校车',    emoji:'🚌', chars:['人','口','手']},
  {id:'police', name:'警车',    emoji:'🚓', chars:['足','眼','鼻']},
  {id:'amb',    name:'救护车',  emoji:'🚑', chars:['牙','头','心']},
  {id:'trike',  name:'三轮车',  emoji:'🛺', chars:['爸','妈','家']},
  {id:'suv',    name:'越野车',  emoji:'🚙', chars:['上','下','高']},
  /* —— 自然 / 天气 —— */
  {id:'dig',    name:'挖掘机',  emoji:'🚜', chars:['挖','土','石']},
  {id:'water',  name:'洒水车',  emoji:'🚛', chars:['水','雨','雪']},
  {id:'fire',   name:'消防车',  emoji:'🚒', chars:['火','电','灯']},
  {id:'train',  name:'小火车',  emoji:'🚂', chars:['日','月','天']},
  {id:'plane',  name:'大飞机',  emoji:'✈️', chars:['云','风','星']},
  {id:'boat',   name:'小船',    emoji:'🛶', chars:['山','海','河']},
  /* —— 花草树木 —— */
  {id:'truck',  name:'大货车',  emoji:'🚚', chars:['木','花','草']},
  {id:'pickup', name:'皮卡车',  emoji:'🛻', chars:['叶','田','果']},
  /* —— 动物园系列 —— */
  {id:'zoo',    name:'动物园车', emoji:'🚍', chars:['牛','羊','马']},
  {id:'zootrain',name:'动物专列',emoji:'🚄', chars:['猪','狗','猫']},
  {id:'zoosub', name:'动物地铁', emoji:'🚇', chars:['鸡','鸭','鱼']},
  {id:'zoocable',name:'动物缆车',emoji:'🚡', chars:['鸟','虫','兔']},
  /* —— 吃的 —— */
  {id:'ship',   name:'大轮船',  emoji:'🚢', chars:['米','饭','蛋']},
  {id:'speed',  name:'小汽艇',  emoji:'🚤', chars:['瓜','糖','菜']},
  /* —— 家里的东西 —— */
  {id:'tram',   name:'有轨电车', emoji:'🚋', chars:['车','门','窗']},
  {id:'cruise', name:'大游轮',  emoji:'🛳️', chars:['床','书','笔']},
  {id:'ferry',  name:'渡轮',    emoji:'⛴️', chars:['衣','帽','鞋']},
  {id:'rope',   name:'索道车',  emoji:'🚠', chars:['伞','球','碗']},
  {id:'commute',name:'通勤车',  emoji:'🚆', chars:['勺','杯','钟']},
  /* —— 路上 / 颜色 / 动作 —— */
  {id:'sky',    name:'小飞机',  emoji:'🛩️', chars:['路','桥','船']},
  {id:'view',   name:'观光缆车', emoji:'🚟', chars:['红','黄','蓝']},
  {id:'rail',   name:'轻轨',    emoji:'🚈', chars:['白','黑','开']},
  {id:'bike',   name:'自行车',  emoji:'🚲', chars:['关','走','跑']},
  {id:'moto',   name:'摩托车',  emoji:'🏍️', chars:['飞','看','听']},
  {id:'race',   name:'赛车',    emoji:'🏎️', chars:['吃','喝','睡']},
];

const PROBE_POOL = ['大','小','人','口','手','车','门','天','山','水','火','牛','羊','米','日','月','木','石','一','二','三','爸','妈','花'];

const ALL_CHARS = Object.keys(CHARS);

module.exports = { CHARS, CARS, PROBE_POOL, ALL_CHARS };
