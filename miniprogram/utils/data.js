/* 自动生成，不要手改。来源：web/index.html
   重新生成：node tools/sync-data.mjs
   字 168 个 / 车 56 辆 / 摸底库 24 字 */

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
 '头': {py:'tóu', emoji:'👦', word:'头发', anim:'bounce'},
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
  '吃': {py:'chī',   emoji:'🥢', word:'吃饭',   anim:'pulse'},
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
  /* —— 时间 / 快慢 / 前后 —— */
  '早': {py:'zǎo',   emoji:'🌅', word:'早上',   anim:'bounce'},
  '晚': {py:'wǎn',   emoji:'🌃', word:'晚上',   anim:'float'},
  '快': {py:'kuài',  emoji:'🚀', word:'飞快',   anim:'bounce'},
  '慢': {py:'màn',   emoji:'🐌', word:'慢慢',   anim:'sway'},
  /* —— 身上 —— */
  '腿': {py:'tuǐ',   emoji:'🦵', word:'大腿',   anim:'pulse'},
  '脚': {py:'jiǎo',  emoji:'👣', word:'小脚',   anim:'bounce'},
  '脸': {py:'liǎn',  emoji:'😊', word:'脸蛋',   anim:'pulse'},
  /* —— 心情 —— */
  '好': {py:'hǎo',   emoji:'👍', word:'好人',   anim:'bounce'},
  '笑': {py:'xiào',  emoji:'😄', word:'大笑',   anim:'bounce'},
  '哭': {py:'kū',    emoji:'😭', word:'哭脸',   anim:'drop'},
  /* —— 更多吃的 —— */
  '面': {py:'miàn',  emoji:'🍜', word:'面条',   anim:'float'},
  '肉': {py:'ròu',   emoji:'🍖', word:'牛肉',   anim:'pulse'},
  '豆': {py:'dòu',   emoji:'🫘', word:'红豆',   anim:'pulse'},
  '饼': {py:'bǐng',  emoji:'🥞', word:'大饼',   anim:'pulse'},
  '桃': {py:'táo',   emoji:'🍑', word:'桃子',   anim:'sway'},
  '梨': {py:'lí',    emoji:'🍐', word:'梨子',   anim:'sway'},
  /* —— 更多自然 —— */
  '冰': {py:'bīng',  emoji:'🧊', word:'冰块',   anim:'float'},
  '沙': {py:'shā',   emoji:'🏖️', word:'沙子',   anim:'float'},
  '岛': {py:'dǎo',   emoji:'🏝️', word:'小岛',   anim:'rise'},
  '雾': {py:'wù',    emoji:'🌫️', word:'大雾',   anim:'float'},
  '虹': {py:'hóng',  emoji:'🌈', word:'彩虹',   anim:'rise'},
  '芽': {py:'yá',    emoji:'🌱', word:'发芽',   anim:'grow'},
  /* —— 家里的桌椅柜子 —— */
 '桌': {py:'zhuō', svg:'<svg class="pic-svg" viewBox="0 0 100 100"><rect x="8" y="30" width="84" height="10" rx="4" fill="#c98b4b"/><rect x="16" y="40" width="9" height="48" rx="3" fill="#a86f39"/><rect x="75" y="40" width="9" height="48" rx="3" fill="#a86f39"/><rect x="20" y="44" width="6" height="40" fill="#b87c42"/><rect x="74" y="44" width="6" height="40" fill="#b87c42"/><rect x="30" y="46" width="40" height="6" rx="2" fill="#e0b07a"/></svg>', word:'桌子', anim:'pulse'},
  '椅': {py:'yǐ',    emoji:'🪑', word:'椅子',   anim:'pulse'},
  '柜': {py:'guì',   emoji:'🗄️', word:'柜子',   anim:'pulse'},
  '箱': {py:'xiāng', emoji:'📦', word:'箱子',   anim:'pulse'},
  '包': {py:'bāo',   emoji:'👜', word:'包包',   anim:'pulse'},
  '纸': {py:'zhǐ',   emoji:'📄', word:'白纸',   anim:'float'},
  '板': {py:'bǎn',   emoji:'🪵', word:'木板',   anim:'pulse'},
  '滑': {py:'huá',   emoji:'⛸️', word:'滑冰',   anim:'drive'},
  /* —— 军工 —— */
 '炮': {py:'pào', svg:'<svg class="pic-svg" viewBox="0 0 100 100"> <path d="M24 58L72 40l6 12-48 18z" fill="#5b6472"/> <path d="M72 40l6 12 8-3-6-12z" fill="#3f4754"/> <path d="M24 58l6 12 8-3-6-12z" fill="#8b93a1"/> <path d="M22 66l46-17 6 13-46 17z" fill="#8b93a1"/> <circle cx="34" cy="78" r="11" fill="#3f4754"/><circle cx="34" cy="78" r="4.2" fill="#b9c0c9"/> <circle cx="62" cy="70" r="10" fill="#3f4754"/><circle cx="62" cy="70" r="3.8" fill="#b9c0c9"/> </svg>', word:'大炮', anim:'shake'},
  '铁': {py:'tiě', emoji:'🔩', word:'铁块', anim:'pulse'},
  '轮': {py:'lún', emoji:'🛞', word:'车轮', anim:'drive'},
  '锚': {py:'máo', emoji:'⚓', word:'铁锚', anim:'sink'},
  '泡': {py:'pào', emoji:'🫧', word:'泡泡', anim:'float'},
  '旗': {py:'qí',    emoji:'🚩', word:'红旗',   anim:'swing'},
  '舰': {py:'jiàn',  svg:'<svg class="pic-svg" viewBox="4 22 92 62"><path d="M10 54h80l-8 22H18z" fill="#8b93a1"/><path d="M10 54h80v4H10z" fill="#6f7683"/><rect x="26" y="41" width="24" height="13" rx="3" fill="#a7aeb9"/><rect x="32" y="28" width="12" height="13" fill="#a7aeb9"/><rect x="56" y="45" width="26" height="6" rx="3" fill="#6f7683"/><path d="M14 61h72" stroke="#fff" stroke-width="2" opacity=".45"/></svg>', word:'军舰', anim:'float'},
  '艇': {py:'tǐng',  emoji:'🚤', word:'快艇',   anim:'drive'},
  '潜': {py:'qián',  emoji:'🤿', word:'潜水',   anim:'sink'},
  /* —— 恐龙世界 —— */
  '剑': {py:'jiàn', emoji:'🗡️', word:'宝剑', anim:'swing'},
  '刺': {py:'cì',   emoji:'🌵', word:'刺儿', anim:'shake'},
  '背': {py:'bèi',  emoji:'🎒', word:'背包', anim:'pulse'},
  '翼': {py:'yì',   emoji:'🪽', word:'翼龙', anim:'swing'},
  '翔': {py:'xiáng',emoji:'🕊️', word:'飞翔', anim:'float'},
  '落': {py:'luò',  emoji:'🍂', word:'落叶', anim:'drop'},
 '猛': {py:'měng', emoji:'🦁', word:'猛兽', anim:'grow'},
 '冲': {py:'chōng', emoji:'💨', word:'冲刺', anim:'sink'},
  '舌': {py:'shé',  emoji:'👅', word:'舌头', anim:'swing'},
  '凶': {py:'xiōng',emoji:'😠', word:'凶猛', anim:'shake'},
  '恐': {py:'kǒng',  emoji:'🦖', word:'恐龙',   anim:'shake'},
  '龙': {py:'lóng',  emoji:'🐉', word:'龙年',   anim:'sway'},
  '古': {py:'gǔ',    emoji:'🗿', word:'古老',   anim:'pulse'},
  '骨': {py:'gǔ',    emoji:'🦴', word:'骨头',   anim:'pulse'},
  '甲': {py:'jiǎ',   emoji:'🛡️', word:'甲壳',   anim:'pulse'},
  '爪': {py:'zhuǎ',  emoji:'🐾', word:'爪子',   anim:'swing'},
 '尾': {py:'wěi', svg:'<svg class="pic-svg" viewBox="0 0 100 100"><path d="M14 78c26 6 48-2 56-22 4-10 12-16 20-14" fill="none" stroke="#d9915a" stroke-width="12" stroke-linecap="round"/><path d="M76 44c8-2 16 0 20 6-8 2-16 1-20-6z" fill="#b96f3c"/></svg>', word:'尾巴', anim:'swing'},
  '巨': {py:'jù',    emoji:'🦣', word:'巨大',   anim:'grow'},
  '角': {py:'jiǎo',  emoji:'🐏', word:'羊角',   anim:'pulse'},
 '吼': {py:'hǒu', emoji:'📢', word:'吼叫', anim:'shake'},
  '爬': {py:'pá',    emoji:'🦎', word:'爬行',   anim:'drive'},
  '跳': {py:'tiào',  emoji:'🦘', word:'跳高',   anim:'bounce'},
  '毛': {py:'máo',   emoji:'🧶', word:'毛线',   anim:'float'},
 '皮': {py:'pí',    svg:'<svg class="pic-svg" viewBox="0 0 100 100"> <path d="M50 20q9 8 7 20-1 11-10 15-4-9-2-19 1-9 5-16z" fill="#f7d95e"/> <path d="M50 20q4 8 3 18-1 9-5 14 4-14 2-32z" fill="#eec93f"/> <path d="M45 54q-13 9-16 27 10 0 16-13 3-7 0-14z" fill="#f0cd4a"/> <path d="M55 52q13 9 16 27-10 0-16-13-3-7 0-14z" fill="#e3bd38"/> <path d="M50 56q-4 13 0 28 4-15 0-28z" fill="#d9b02f"/> <path d="M50 20l-2-8" stroke="#8a6a3f" stroke-width="5" stroke-linecap="round"/> </svg>', word:'香蕉皮', anim:'pulse'},
  '龟': {py:'guī',   emoji:'🐢', word:'乌龟',   anim:'drive'},
  '蛇': {py:'shé',   emoji:'🐍', word:'小蛇',   anim:'sway'},
  '洞': {py:'dòng',  emoji:'🕳️', word:'山洞',   anim:'pulse'},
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
  {id:'dig', name:'挖掘机', chars:['挖','土','石'],
   svg:'<svg class="car-svg" viewBox="4 24 92 64"> <rect x="10" y="68" width="56" height="16" rx="8" fill="#454a52"/> <circle cx="22" cy="76" r="4" fill="#6a707a"/><circle cx="36" cy="76" r="4" fill="#6a707a"/> <circle cx="50" cy="76" r="4" fill="#6a707a"/> <rect x="34" y="56" width="34" height="12" rx="4" fill="#f2c14e"/> <rect x="40" y="34" width="26" height="24" rx="6" fill="#e0a43c"/> <rect x="45" y="39" width="16" height="12" rx="2" fill="#bfe3f5"/> <line x1="53" y1="39" x2="53" y2="51" stroke="#e0a43c" stroke-width="2"/> <path d="M66 52l14-13" stroke="#e0a43c" stroke-width="9" stroke-linecap="round"/> <path d="M80 39l8 9" stroke="#e0a43c" stroke-width="7" stroke-linecap="round"/> <circle cx="80" cy="39" r="4" fill="#c98c2c"/> <path d="M85 44l10-2-1 11-9 1z" fill="#8c8f96" stroke="#6f7379" stroke-width="1"/> <path d="M87 56l1 3M91 56v3M94 54l-1 3" stroke="#8c8f96" stroke-width="2"/> </svg>'},
  {id:'water', name:'洒水车', chars:['水','雨','雪'],
   svg:'<svg class="car-svg" viewBox="4 26 92 62"> <rect x="8" y="62" width="80" height="9" rx="4" fill="#4a4f58"/> <rect x="10" y="46" width="23" height="20" rx="5" fill="#f2c14e"/> <rect x="14" y="50" width="15" height="9" rx="2" fill="#bfe3f5"/> <rect x="32" y="38" width="54" height="28" rx="13" fill="#7fc4e8"/> <rect x="32" y="54" width="54" height="5" rx="2.5" fill="#5aa9d1"/> <circle cx="25" cy="74" r="7" fill="#454a52"/><circle cx="25" cy="74" r="2.6" fill="#9aa1ab"/> <circle cx="70" cy="74" r="7" fill="#454a52"/><circle cx="70" cy="74" r="2.6" fill="#9aa1ab"/> <path d="M83 50q7 4 7 11M88 42q9 7 9 19" stroke="#8ed0ee" stroke-width="3.4" stroke-linecap="round" fill="none"/> </svg>'},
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
  /* —— 时间 / 快慢 / 前后 —— */
  {id:'tram2',  name:'电车',    emoji:'🚎', chars:['早','晚','快']},
  {id:'skate',  name:'滑板车',  emoji:'🛴', chars:['板','滑','慢']},
  /* —— 身上 / 心情 —— */
  {id:'patrol', name:'巡逻车',  emoji:'🚔', chars:['腿','脚','脸']},
  {id:'ride',   name:'网约车',  emoji:'🚖', chars:['好','笑','哭']},
  /* —— 吃的 / 自然 —— */
  {id:'sedan',  name:'小轿车',  emoji:'🚘', chars:['面','肉','豆']},
  {id:'tram3',  name:'小电车',  emoji:'🚊', chars:['饼','桃','梨']},
  {id:'offroad',name:'踏板车',  emoji:'🛵', chars:['冰','沙','岛']},
  {id:'bullet', name:'高速列车',emoji:'🚅', chars:['雾','虹','芽']},
  /* —— 家里的 —— */
  {id:'metro',  name:'山地铁',  emoji:'🚞', chars:['桌','椅','柜']},
  {id:'wagon',  name:'老车厢',  emoji:'🚃', chars:['箱','包','纸']},
  /* —— 军工：没有现成 emoji 的三辆，手绘 SVG —— */
  {id:'tank',   name:'坦克',    kind:'army', chars:['炮','铁','轮'],
   svg:'<svg class="car-svg" viewBox="0 30 100 58"><rect x="5" y="56" width="90" height="26" rx="9" fill="#6b8f5e"/><rect x="30" y="43" width="40" height="15" rx="6" fill="#7da36e"/><rect x="66" y="47" width="27" height="7" rx="3.5" fill="#54764a"/><circle cx="21" cy="72" r="6.5" fill="#3f5a37"/><circle cx="41" cy="72" r="6.5" fill="#3f5a37"/><circle cx="61" cy="72" r="6.5" fill="#3f5a37"/><circle cx="81" cy="72" r="6.5" fill="#3f5a37"/></svg>'},
  {id:'warship',name:'军舰',    kind:'army', chars:['舰','旗','锚'],
   svg:'<svg class="car-svg" viewBox="0 24 100 58"><path d="M5 56h90l-9 22H15z" fill="#8b93a1"/><path d="M5 56h90v4H5z" fill="#6f7683"/><rect x="22" y="42" width="24" height="14" rx="3" fill="#a7aeb9"/><rect x="28" y="28" width="11" height="14" fill="#a7aeb9"/><rect x="52" y="47" width="28" height="6" rx="3" fill="#6f7683"/><path d="M9 63h82" stroke="#fff" stroke-width="2" opacity=".45"/></svg>'},
  {id:'sub',    name:'潜水艇',  kind:'army', chars:['潜','艇','泡'],
   svg:'<svg class="car-svg" viewBox="4 20 92 66"><ellipse cx="52" cy="58" rx="38" ry="15" fill="#e2b93b"/><rect x="36" y="37" width="18" height="13" rx="4" fill="#c9a12a"/><rect x="55" y="27" width="3" height="12" rx="1.5" fill="#8f6f12"/><circle cx="34" cy="58" r="4" fill="#b28c1f"/><circle cx="52" cy="58" r="4" fill="#b28c1f"/><circle cx="70" cy="58" r="4" fill="#b28c1f"/><path d="M14 79c6-4 12-4 18 0s12 4 18 0" stroke="#7cc4e8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'},
  /* —— 恐龙 —— */
  {id:'dino1',  name:'长颈龙',  emoji:'🦕', chars:['恐','龙','古'], kind:'dino'},
  {id:'dino2',  name:'霸王龙',  emoji:'🦖', chars:['骨','甲','爪'], kind:'dino'},
  {id:'dino3', name:'飞龙', kind:'dino', chars:['尾','巨','吼'],
   svg:'<svg class="car-svg" viewBox="2 16 96 70"> <path d="M50 42L10 28q6 20 24 26z" fill="#f0a05a"/> <path d="M50 42l40-14q-6 20-24 26z" fill="#f0a05a"/> <path d="M50 42L10 28q16 6 40 14z" fill="#d9803c"/> <path d="M50 42l40-14q-16 6-40 14z" fill="#d9803c"/> <ellipse cx="50" cy="56" rx="10" ry="12" fill="#d96a4a"/> <path d="M46 45l-3-9" stroke="#d96a4a" stroke-width="6" stroke-linecap="round"/> <ellipse cx="41" cy="35" rx="7" ry="6" fill="#d96a4a"/> <polygon points="44,30 52,20 47,32" fill="#f0c15a"/> <circle cx="39" cy="34" r="1.6" fill="#3d4a38"/> <path d="M50 66q2 14 10 16 8 2 6-6" stroke="#d96a4a" stroke-width="5" stroke-linecap="round" fill="none"/> <polygon points="66,70 72,72 70,64" fill="#f0c15a"/> </svg>'},
  {id:'dino4', name:'鳄龙', kind:'dino', chars:['爬','跳','凶'],
   svg:'<svg class="car-svg" viewBox="2 16 96 70"> <path d="M30 58q6-26 17-27 11-1 17 27z" fill="#d1694a"/> <path d="M34 52q5-18 13-19 8-1 13 19" fill="none" stroke="#e88a6a" stroke-width="2"/> <ellipse cx="50" cy="64" rx="26" ry="12" fill="#7f9e6a"/> <path d="M24 62l-18-2 3 8 16 1z" fill="#7f9e6a"/> <path d="M6 66l16 2" stroke="#5e7a52" stroke-width="1.6"/> <circle cx="24" cy="58" r="1.6" fill="#3d4a38"/> <path d="M74 66q12 2 16-3" stroke="#7f9e6a" stroke-width="6" stroke-linecap="round" fill="none"/> <rect x="34" y="70" width="9" height="14" rx="4" fill="#64805a"/> <rect x="46" y="71" width="9" height="14" rx="4" fill="#718c66"/> <rect x="58" y="71" width="9" height="14" rx="4" fill="#64805a"/> <rect x="68" y="70" width="9" height="14" rx="4" fill="#718c66"/> </svg>'},
  {id:'dino5', name:'蜥蜴龙', kind:'dino', chars:['毛','皮','舌'],
   svg:'<svg class="car-svg" viewBox="6 20 90 68"> <path d="M56 58q16 4 26-4" stroke="#b7cf7a" stroke-width="8" stroke-linecap="round" fill="none"/> <ellipse cx="46" cy="54" rx="15" ry="11" fill="#b7cf7a"/> <path d="M40 44q-2-10 6-12l4 10z" fill="#b7cf7a"/> <ellipse cx="34" cy="38" rx="10" ry="7" fill="#c6dc8c"/> <polygon points="26,40 8,44 26,46" fill="#c6dc8c"/> <circle cx="31" cy="36" r="1.8" fill="#3d4a38"/> <path d="M39 30l3-7" stroke="#8fae5a" stroke-width="3" stroke-linecap="round"/> <path d="M40 56l-4 10" stroke="#a8c46a" stroke-width="4" stroke-linecap="round"/> <path d="M52 62l-2 12M59 66l-4 10" stroke="#a8c46a" stroke-width="6" stroke-linecap="round"/> </svg>'},
  {id:'dino6', name:'甲龙', kind:'dino', chars:['龟','蛇','洞'],
   svg:'<svg class="car-svg" viewBox="2 26 96 62"> <path d="M78 64q10 2 13 7" stroke="#8a6a3f" stroke-width="7" stroke-linecap="round" fill="none"/> <circle cx="93" cy="73" r="9" fill="#8a6a3f"/> <circle cx="93" cy="64" r="3" fill="#8a6a3f"/><circle cx="100" cy="73" r="3" fill="#8a6a3f"/> <circle cx="93" cy="82" r="3" fill="#8a6a3f"/><circle cx="86" cy="73" r="3" fill="#8a6a3f"/> <path d="M22 76q2-18 18-23 14-4 26 1 12 5 14 22z" fill="#8a9e6e"/> <path d="M34 54l4-7 4 7M48 51l4-8 4 8M62 53l4-7 4 7" fill="#6f8560"/> <circle cx="36" cy="62" r="3" fill="#5f7549"/><circle cx="48" cy="59" r="3" fill="#5f7549"/> <circle cx="60" cy="59" r="3" fill="#5f7549"/><circle cx="70" cy="62" r="2.8" fill="#5f7549"/> <ellipse cx="19" cy="64" rx="10" ry="7.5" fill="#9db184"/> <path d="M10 66l6-2 -5 5z" fill="#7d9370"/> <circle cx="17" cy="61" r="1.8" fill="#3d4a38"/> <rect x="26" y="70" width="9" height="12" rx="4" fill="#6f8560"/> <rect x="40" y="71" width="9" height="12" rx="4" fill="#7d9370"/> <rect x="56" y="71" width="9" height="12" rx="4" fill="#6f8560"/> <rect x="68" y="70" width="9" height="12" rx="4" fill="#7d9370"/> </svg>'},
  {id:'dino7', name:'三角龙', kind:'dino', chars:['角','猛','冲'],
   svg:'<svg class="car-svg" viewBox="4 18 96 68"> <path d="M74 60q10-1 13-8" stroke="#5f8f4e" stroke-width="6" stroke-linecap="round" fill="none"/> <ellipse cx="52" cy="64" rx="26" ry="13" fill="#7fb069"/> <rect x="34" y="70" width="10" height="16" rx="4" fill="#5f8f4e"/> <rect x="47" y="71" width="10" height="16" rx="4" fill="#6b9457"/> <rect x="59" y="70" width="10" height="16" rx="4" fill="#5f8f4e"/> <rect x="70" y="71" width="10" height="16" rx="4" fill="#6b9457"/> <ellipse cx="20" cy="52" rx="16" ry="16" fill="#e08a5f"/> <ellipse cx="26" cy="57" rx="12" ry="10" fill="#8ab873"/> <path d="M20 47l-4-13" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/> <path d="M27 45l1-13" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/> <path d="M13 53l-7-7" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/> <circle cx="29" cy="55" r="1.8" fill="#3d4a38"/> </svg>'},
  {id:'dino8', name:'剑龙', kind:'dino', chars:['剑','刺','背'],
   svg:'<svg class="car-svg" viewBox="2 18 96 68"> <path d="M16 76q0-20 18-25 16-4 28 4 12 8 15 21z" fill="#8aa86b"/> <polygon points="27,55 33,37 39,55" fill="#e0a43c"/> <polygon points="38,51 45,32 52,51" fill="#e0a43c"/> <polygon points="51,50 58,33 65,52" fill="#e0a43c"/> <polygon points="62,53 68,40 74,55" fill="#e0a43c"/> <ellipse cx="15" cy="65" rx="12" ry="8.5" fill="#9cbb7d"/> <path d="M6 68q6 3 12 1" stroke="#7d9b60" stroke-width="1.6" stroke-linecap="round" fill="none"/> <circle cx="13" cy="62" r="2" fill="#3d4a38"/> <path d="M76 70q12 3 16-2" stroke="#8aa86b" stroke-width="7" stroke-linecap="round" fill="none"/> <path d="M88 62l5-5M92 68l6-4" stroke="#f6f1e3" stroke-width="3" stroke-linecap="round"/> <rect x="24" y="70" width="10" height="14" rx="4" fill="#6f8d55"/> <rect x="38" y="71" width="10" height="14" rx="4" fill="#7d9b60"/> <rect x="54" y="71" width="10" height="14" rx="4" fill="#6f8d55"/> <rect x="66" y="70" width="10" height="14" rx="4" fill="#7d9b60"/> </svg>'},
  {id:'dino9', name:'翼龙', kind:'dino', chars:['翼','翔','落'],
   svg:'<svg class="car-svg" viewBox="2 14 96 72"> <path d="M50 44L8 30q8 20 26 26z" fill="#a58fd8"/> <path d="M50 44l42-14q-8 20-26 26z" fill="#a58fd8"/> <path d="M50 44L8 30q16 6 42 14z" fill="#8a74c4"/> <path d="M50 44l42-14q-16 6-42 14z" fill="#8a74c4"/> <ellipse cx="50" cy="56" rx="9" ry="12" fill="#b9a3e8"/> <path d="M44 44l-4-10" stroke="#b9a3e8" stroke-width="6" stroke-linecap="round"/> <ellipse cx="38" cy="34" rx="8" ry="6" fill="#b9a3e8"/> <polygon points="34,36 10,42 34,42" fill="#e3c96a"/> <polygon points="41,30 50,20 44,32" fill="#e06a4f"/> <circle cx="40" cy="33" r="1.5" fill="#3d4a38"/> <path d="M46 68l3 10M53 68l-2 10" stroke="#9a86cf" stroke-width="5" stroke-linecap="round"/> </svg>'},
];

const PROBE_POOL = ['大','小','人','口','手','车','门','天','山','水','火','牛','羊','米','日','月','木','石','一','二','三','爸','妈','花'];

const ALL_CHARS = Object.keys(CHARS);

/* ---- 字的难易（笔画粗分三档）----
   只用来排"一局里的三个字谁先谁后"：一局按 易 → 难 → 中 走，孩子不会连着啃三个一样重的字。
   值是按笔画粗分（1 = ≤4 画，2 = 5–8 画，3 = ≥9 画）的手写近似值，差一画不影响排序。
   和 web/index.html 里那份要一致，static.test.mjs 会比对。 */
const DIFF1 = '一二三五七六八九十大小人口手牙心上下土水火日月天云风山木牛马车门书勺开飞爪巨凶毛';
const DIFF3 = '眼鼻家高挖雪星海草猪猫鸭蛋糖菜窗笔帽鞋球碗钟路桥船黄蓝黑跑看喝睡晚滑慢腿脚脸笑哭面饼桃梨雾虹桌椅箱炮铁舰旗锚潜艇恐骨跳蛇洞猛剑背翼翔落';
for (const c of ALL_CHARS) {
  if (!CHARS[c]) continue;
  CHARS[c].d = DIFF1.indexOf(c) >= 0 ? 1 : (DIFF3.indexOf(c) >= 0 ? 3 : 2);
}

module.exports = { CHARS, CARS, PROBE_POOL, ALL_CHARS };
