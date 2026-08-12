import shopHotpot from '@/assets/images/shop-hotpot.svg';
import shopSpicy from '@/assets/images/shop-spicy.svg';
import shopBbq from '@/assets/images/shop-bbq.svg';
import shopDessert from '@/assets/images/shop-dessert.svg';
import dishLamb from '@/assets/images/dish-lamb.svg';
import dishShrimp from '@/assets/images/dish-shrimp.svg';
import dishGarlic from '@/assets/images/dish-garlic.svg';
import dishTripe from '@/assets/images/dish-tripe.svg';
import dishHuanghou from '@/assets/images/dish-huanghou.svg';
import dishBingfen from '@/assets/images/dish-bingfen.svg';
import dishBeef from '@/assets/images/dish-beef.svg';
import dishCorn from '@/assets/images/dish-corn.svg';
import dishIcecream from '@/assets/images/dish-icecream.svg';
import dishTart from '@/assets/images/dish-tart.svg';
import dishCoffee from '@/assets/images/dish-coffee.svg';
import dishCroissant from '@/assets/images/dish-croissant.svg';
import commentHotpot1 from '@/assets/images/comment-hotpot-1.svg';
import commentHotpot2 from '@/assets/images/comment-hotpot-2.svg';
import commentHotpot3 from '@/assets/images/comment-hotpot-3.svg';
import commentDessert1 from '@/assets/images/comment-dessert-1.svg';

const demoShopCovers = {
  food: '/demo-shops/food.svg',
  ktv: '/demo-shops/ktv.svg',
  hair: '/demo-shops/hair.svg',
  fitness: '/demo-shops/fitness.svg',
  massage: '/demo-shops/massage.svg',
  spa: '/demo-shops/spa.svg',
  kids: '/demo-shops/kids.svg',
  bar: '/demo-shops/bar.svg',
  party: '/demo-shops/party.svg',
  nail: '/demo-shops/nail.svg'
};

export const categoryList = [
  { id: 1, name: '美食', icon: '🍜', description: '火锅烤肉日料' },
  { id: 2, name: 'KTV', icon: '🎤', description: '欢唱包厢聚会' },
  { id: 3, name: '丽人·美发', icon: '💇', description: '造型染烫护理' },
  { id: 10, name: '美睫·美甲', icon: '💅', description: '精致美甲美睫' },
  { id: 5, name: '按摩·足疗', icon: '🦶', description: '足疗推拿放松' },
  { id: 6, name: '美容SPA', icon: '🧖', description: '护理香薰SPA' },
  { id: 7, name: '亲子游乐', icon: '🧸', description: '亲子乐园手作' },
  { id: 8, name: '酒吧', icon: '🍹', description: '微醺音乐夜生活' },
  { id: 9, name: '轰趴馆', icon: '🎲', description: '团建派对桌游' },
  { id: 4, name: '健身运动', icon: '💪', description: '健身瑜伽球馆' }
];

export const shops = [
  {
    id: 1,
    typeId: 1,
    category: 'food',
    name: '京味铜锅涮肉',
    score: 4.8,
    price: 108,
    distance: '1.2km',
    tags: ['朝阳区', '老北京火锅', '排队王'],
    cover: shopHotpot,
    status: '营业中',
    phone: '010-88886666',
    address: '北京市朝阳区三里屯太古里北街18号',
    recommendText: '手切鲜羊肉和麻酱小料很稳，适合朋友聚餐。',
    dishes: [
      { name: '手切鲜羊肉', price: 58, desc: '肉质细嫩，锅开即涮', image: dishLamb },
      { name: '手工虾滑', price: 36, desc: '弹嫩爽滑，推荐必点', image: dishShrimp },
      { name: '老北京糖蒜', price: 12, desc: '解腻小菜，铜锅灵魂搭子', image: dishGarlic }
    ],
    offers: ['新客团购 88 元双人餐', '夜宵档 21:00 后啤酒买一送一'],
    comments: [
      {
        id: 101,
        user: '爱吃火锅的Mina',
        avatar: 'https://dummyimage.com/80x80/f4c27a/ffffff&text=M',
        score: 5,
        content: '羊肉新鲜，麻酱香而不腻，服务员会主动帮忙调料。',
        images: [commentHotpot1, commentHotpot2]
      },
      {
        id: 102,
        user: '周末探店局',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=Z',
        score: 4,
        content: '环境有点吵但味道不错，排队时间较长，建议早点到。',
        images: [commentHotpot3]
      }
    ]
  },
  {
    id: 2,
    typeId: 1,
    category: 'food',
    name: '川渝九宫格火锅',
    score: 4.7,
    price: 122,
    distance: '850m',
    tags: ['朝阳区', '重庆火锅', '辣度在线'],
    cover: shopSpicy,
    status: '营业中',
    phone: '010-87654321',
    address: '北京市朝阳区百子湾路22号院',
    recommendText: '锅底够香，毛肚黄喉很脆，辣口爱好者会很上头。',
    dishes: [
      { name: '鲜毛肚', price: 42, desc: '七上八下口感最佳', image: dishTripe },
      { name: '黄喉', price: 28, desc: '脆爽弹牙，越煮越香', image: dishHuanghou },
      { name: '冰粉', price: 15, desc: '餐后解辣，清爽收尾', image: dishBingfen }
    ],
    offers: ['学生认证送酸梅汤', '工作日午市 7.8 折'],
    comments: [
      {
        id: 103,
        user: '朝阳吃辣冠军',
        avatar: 'https://dummyimage.com/80x80/f09090/ffffff&text=C',
        score: 5,
        content: '牛油锅底非常香，服务速度快，黄喉太绝了。',
        images: [commentHotpot2]
      }
    ]
  },
  {
    id: 3,
    typeId: 1,
    category: 'food',
    name: '炙烤日式烧肉屋',
    score: 4.6,
    price: 146,
    distance: '2.4km',
    tags: ['望京', '日式烧肉', '情侣约会'],
    cover: shopBbq,
    status: '营业中',
    phone: '010-66778899',
    address: '北京市朝阳区望京SOHO塔2裙楼',
    recommendText: '和牛品质稳定，适合约会，包间氛围不错。',
    dishes: [
      { name: '雪花牛小排', price: 88, desc: '肉香浓郁，烤到微焦最好吃', image: dishBeef },
      { name: '芝士玉米', price: 22, desc: '小朋友也爱吃', image: dishCorn },
      { name: '海盐冰淇淋', price: 18, desc: '餐后解腻很加分', image: dishIcecream }
    ],
    offers: ['双人和牛套餐 268 元', '生日当月赠甜品拼盘'],
    comments: [
      {
        id: 104,
        user: '东京胃口',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=T',
        score: 4,
        content: '牛小排很香，环境有氛围，服务员会帮忙代烤。',
        images: []
      }
    ]
  },
  {
    id: 4,
    typeId: 1,
    category: 'dessert',
    name: '橙意烘焙研究所',
    score: 4.9,
    price: 45,
    distance: '650m',
    tags: ['国贸', '甜品', '打卡拍照'],
    cover: shopDessert,
    status: '营业中',
    phone: '010-99887766',
    address: '北京市朝阳区国贸商城南区3层',
    recommendText: '法式甜点颜值高，下午茶拍照很出片。',
    dishes: [
      { name: '流心芝士塔', price: 26, desc: '奶香浓郁，入口绵密', image: dishTart },
      { name: '生椰拿铁', price: 28, desc: '椰香和咖啡平衡感好', image: dishCoffee },
      { name: '开心果可颂', price: 18, desc: '酥脆层次感很足', image: dishCroissant }
    ],
    offers: ['第二杯饮品半价', '会员积分可换切片蛋糕'],
    comments: [
      {
        id: 105,
        user: '甜口星人',
        avatar: 'https://dummyimage.com/80x80/ffc1e3/ffffff&text=S',
        score: 5,
        content: '生椰拿铁很好喝，店内装修很适合拍照。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1011,
    typeId: 1,
    category: 'food',
    name: '北京城市烟火小馆',
    score: 4.7,
    price: 82,
    distance: '1.0km',
    tags: ['朝阳区', '家常菜', '朋友聚餐'],
    cover: demoShopCovers.food,
    status: '营业中',
    phone: '010-62010111',
    address: '北京市朝阳区街区美食中心A座',
    recommendText: '家常热炒、砂锅和手作点心都稳，适合想吃得舒服的一餐。',
    dishes: [
      { name: '招牌砂锅牛腩', price: 48, desc: '牛腩软烂入味，汤汁适合拌饭', image: dishBeef },
      { name: '葱油手撕鸡', price: 36, desc: '清爽开胃，适合两三人分食', image: dishCorn },
      { name: '桂花小圆子', price: 18, desc: '餐后甜口，温热不腻', image: dishBingfen }
    ],
    offers: ['工作日午市套餐 58 元起', '双人热炒套餐立减 20 元'],
    comments: [
      {
        id: 1111,
        user: '城市散步者',
        avatar: 'https://dummyimage.com/80x80/f4c27a/ffffff&text=C',
        score: 5,
        content: '菜品口味很家常，出餐快，晚饭临时约朋友也不容易踩雷。',
        images: [commentHotpot1]
      }
    ]
  },
  {
    id: 1012,
    typeId: 1,
    category: 'food',
    name: '北京巷口牛肉粉小炒',
    score: 4.6,
    price: 54,
    distance: '1.4km',
    tags: ['朝阳区', '粉面小炒', '一人食'],
    cover: demoShopCovers.food,
    status: '营业中',
    phone: '010-62010112',
    address: '北京市朝阳区街区美食中心B座',
    recommendText: '牛肉粉和快手小炒人气高，适合午餐、夜宵和一人食。',
    dishes: [
      { name: '红汤牛肉粉', price: 32, desc: '汤底鲜辣，牛肉给得足', image: dishBeef },
      { name: '青椒小炒肉', price: 38, desc: '锅气明显，配米饭正好', image: dishCorn },
      { name: '冰粉小碗', price: 12, desc: '解辣清爽，分量刚好', image: dishBingfen }
    ],
    offers: ['粉面加小吃套餐 39 元', '夜宵 21:00 后小菜第二份半价'],
    comments: [
      {
        id: 1112,
        user: '午饭雷达',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=L',
        score: 4,
        content: '中午翻台很快，牛肉粉比预期香，适合附近上班族。',
        images: [commentHotpot2]
      }
    ]
  },
  {
    id: 1021,
    typeId: 2,
    category: 'ktv',
    name: '北京星声量贩KTV',
    score: 4.6,
    price: 96,
    distance: '1.8km',
    tags: ['朝阳区', '欢唱包厢', '朋友聚会'],
    cover: demoShopCovers.ktv,
    status: '营业中',
    phone: '010-62010211',
    address: '北京市朝阳区潮流娱乐广场4层',
    recommendText: '曲库更新快，小中大包间都有，适合下班聚会和生日局。',
    dishes: [
      { name: '三小时欢唱套餐', price: 168, desc: '含基础果盘和茶水，适合 4 人以内', image: dishIcecream },
      { name: '生日派对布置', price: 99, desc: '含灯牌、气球和麦克风套', image: dishTart },
      { name: '夜宵小食拼盘', price: 58, desc: '炸物和小吃组合，唱歌不空腹', image: dishCorn }
    ],
    offers: ['工作日下午场 6 折', '生日当月赠送 30 分钟'],
    comments: [
      {
        id: 1121,
        user: '周五开麦',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=K',
        score: 5,
        content: '音响效果比想象好，包间干净，朋友聚会很省心。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1022,
    typeId: 2,
    category: 'ktv',
    name: '北京夜光麦霸K歌馆',
    score: 4.5,
    price: 78,
    distance: '2.1km',
    tags: ['朝阳区', '夜场', '性价比'],
    cover: demoShopCovers.ktv,
    status: '营业中',
    phone: '010-62010212',
    address: '北京市朝阳区夜娱街区B1层',
    recommendText: '夜场价格友好，适合临时续摊，包间灯光氛围比较放松。',
    dishes: [
      { name: '双人夜场欢唱', price: 118, desc: '晚间两小时，适合饭后续摊', image: dishCoffee },
      { name: '麦霸畅饮套票', price: 68, desc: '含软饮续杯，轻松开唱', image: dishIcecream },
      { name: '炸物零食篮', price: 46, desc: '薯条、鸡块和坚果组合', image: dishCorn }
    ],
    offers: ['22:00 后包间价立减', '学生认证送饮品'],
    comments: [
      {
        id: 1122,
        user: '夜场不散',
        avatar: 'https://dummyimage.com/80x80/f09090/ffffff&text=N',
        score: 4,
        content: '位置好找，价格很适合临时唱两小时，服务响应也快。',
        images: []
      }
    ]
  },
  {
    id: 1031,
    typeId: 3,
    category: 'hair',
    name: '北京云剪造型沙龙',
    score: 4.8,
    price: 168,
    distance: '1.6km',
    tags: ['朝阳区', '剪发染烫', '造型设计'],
    cover: demoShopCovers.hair,
    status: '营业中',
    phone: '010-62010311',
    address: '北京市朝阳区生活美学街区12号',
    recommendText: '发型师会先沟通脸型和日常打理习惯，剪发和通勤造型比较稳。',
    dishes: [
      { name: '总监剪发', price: 128, desc: '含洗护、剪裁和简单造型', image: dishCroissant },
      { name: '雾感染发', price: 398, desc: '低饱和显白色系，适合通勤', image: dishCoffee },
      { name: '头皮舒缓护理', price: 168, desc: '清洁头皮，吹发后更蓬松', image: dishIcecream }
    ],
    offers: ['新客剪发 88 元', '染烫项目赠护理一次'],
    comments: [
      {
        id: 1131,
        user: '换发型小记',
        avatar: 'https://dummyimage.com/80x80/ffc1e3/ffffff&text=H',
        score: 5,
        content: '沟通很细，不会一上来就推项目，剪完自己也好打理。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1032,
    typeId: 3,
    category: 'hair',
    name: '北京一川Hair Lab',
    score: 4.7,
    price: 210,
    distance: '2.0km',
    tags: ['朝阳区', '日系层次', '预约制'],
    cover: demoShopCovers.hair,
    status: '营业中',
    phone: '010-62010312',
    address: '北京市朝阳区设计师工作室3层',
    recommendText: '擅长层次剪和自然卷处理，适合想换风格但不想太夸张的人。',
    dishes: [
      { name: '日系层次剪', price: 158, desc: '强调脸型修饰和日常蓬松感', image: dishCroissant },
      { name: '冷棕色染发', price: 428, desc: '低调自然，褪色也比较干净', image: dishCoffee },
      { name: '发质修护护理', price: 198, desc: '适合烫染后干枯发质', image: dishIcecream }
    ],
    offers: ['预约制免等位', '剪护组合价 238 元'],
    comments: [
      {
        id: 1132,
        user: '刘海救援队',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=A',
        score: 5,
        content: '老师很会看发量，剪完层次自然，不需要每天花很多时间吹。',
        images: []
      }
    ]
  },
  {
    id: 1041,
    typeId: 4,
    category: 'fitness',
    name: '北京ShapeLab健身工作室',
    score: 4.7,
    price: 188,
    distance: '2.2km',
    tags: ['朝阳区', '私教小班', '体态改善'],
    cover: demoShopCovers.fitness,
    status: '营业中',
    phone: '010-62010411',
    address: '北京市朝阳区运动中心B1层',
    recommendText: '器械区不拥挤，私教课偏体态和力量入门，适合规律训练。',
    dishes: [
      { name: '体态评估课', price: 99, desc: '评估圆肩、骨盆和基础动作模式', image: dishBeef },
      { name: '力量入门私教', price: 268, desc: '一对一动作纠正，适合新手', image: dishCorn },
      { name: '燃脂小团课', price: 88, desc: '45 分钟循环训练，强度可调', image: dishIcecream }
    ],
    offers: ['新客体验课 49 元', '月卡赠 2 次团课'],
    comments: [
      {
        id: 1141,
        user: '下班去举铁',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=F',
        score: 5,
        content: '教练纠动作很认真，不会强推课，训练计划也比较清楚。',
        images: [commentHotpot3]
      }
    ]
  },
  {
    id: 1042,
    typeId: 4,
    category: 'fitness',
    name: '北京FlowPlus瑜伽普拉提',
    score: 4.8,
    price: 198,
    distance: '1.7km',
    tags: ['朝阳区', '普拉提', '女性友好'],
    cover: demoShopCovers.fitness,
    status: '营业中',
    phone: '010-62010412',
    address: '北京市朝阳区阳光运动馆2层',
    recommendText: '小班课节奏舒服，核心训练和肩颈放松课很受欢迎。',
    dishes: [
      { name: '器械普拉提体验', price: 158, desc: '一对二小班，教练会调阻力', image: dishCroissant },
      { name: '肩颈舒展课', price: 88, desc: '适合久坐办公后放松', image: dishCoffee },
      { name: '核心稳定训练', price: 128, desc: '强度中等，适合入门进阶', image: dishCorn }
    ],
    offers: ['首节体验 99 元', '双人同行第二人半价'],
    comments: [
      {
        id: 1142,
        user: '普拉提新手',
        avatar: 'https://dummyimage.com/80x80/f4c27a/ffffff&text=P',
        score: 5,
        content: '老师会照顾新手，课后肩颈轻松很多，环境也干净。',
        images: []
      }
    ]
  },
  {
    id: 1051,
    typeId: 5,
    category: 'massage',
    name: '北京松间足道馆',
    score: 4.6,
    price: 139,
    distance: '1.9km',
    tags: ['朝阳区', '足疗推拿', '下班放松'],
    cover: demoShopCovers.massage,
    status: '营业中',
    phone: '010-62010511',
    address: '北京市朝阳区社区商业街2层',
    recommendText: '足疗房间安静，肩颈和小腿放松做得细，适合下班恢复。',
    dishes: [
      { name: '经典足疗 70 分钟', price: 128, desc: '热水泡脚、足底按压和小腿放松', image: dishCoffee },
      { name: '肩颈舒缓 45 分钟', price: 98, desc: '适合久坐和低头后酸胀', image: dishCroissant },
      { name: '草本热敷', price: 39, desc: '搭配推拿更放松', image: dishIcecream }
    ],
    offers: ['工作日 16:00 前 8.8 折', '双人足疗套餐 238 元'],
    comments: [
      {
        id: 1151,
        user: '肩颈报警器',
        avatar: 'https://dummyimage.com/80x80/ffc1e3/ffffff&text=M',
        score: 4,
        content: '师傅手法稳定，按完肩膀轻不少，休息区也比较安静。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1052,
    typeId: 5,
    category: 'massage',
    name: '北京归元推拿理疗',
    score: 4.7,
    price: 168,
    distance: '2.3km',
    tags: ['朝阳区', '中式推拿', '运动恢复'],
    cover: demoShopCovers.massage,
    status: '营业中',
    phone: '010-62010512',
    address: '北京市朝阳区健康生活馆1层',
    recommendText: '偏专业理疗风格，会先问酸痛位置，运动后恢复体验不错。',
    dishes: [
      { name: '全身推拿 60 分钟', price: 168, desc: '背部、腰腿和肩颈综合放松', image: dishCoffee },
      { name: '运动拉伸恢复', price: 138, desc: '适合跑步、健身后的紧绷感', image: dishCorn },
      { name: '热石舒缓', price: 58, desc: '温热放松背部肌肉', image: dishIcecream }
    ],
    offers: ['新客推拿立减 40 元', '三次卡享 8 折'],
    comments: [
      {
        id: 1152,
        user: '跑后恢复中',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=R',
        score: 5,
        content: '跑完腿紧去做了一次拉伸，第二天舒服很多。',
        images: []
      }
    ]
  },
  {
    id: 1061,
    typeId: 6,
    category: 'spa',
    name: '北京沐光美容SPA',
    score: 4.9,
    price: 298,
    distance: '2.6km',
    tags: ['朝阳区', '芳疗SPA', '皮肤管理'],
    cover: demoShopCovers.spa,
    status: '营业中',
    phone: '010-62010611',
    address: '北京市朝阳区城市会客厅3层',
    recommendText: '环境安静，芳疗和面部护理流程完整，适合周末给自己放个假。',
    dishes: [
      { name: '芳疗放松 90 分钟', price: 398, desc: '精油舒缓和背部放松组合', image: dishCoffee },
      { name: '补水亮肤护理', price: 298, desc: '清洁、补水和舒缓管理', image: dishIcecream },
      { name: '热敷肩颈护理', price: 168, desc: '适合熬夜和久坐后的紧绷感', image: dishCroissant }
    ],
    offers: ['新客面护 199 元', '芳疗项目赠眼周护理'],
    comments: [
      {
        id: 1161,
        user: '周末充电站',
        avatar: 'https://dummyimage.com/80x80/f09090/ffffff&text=S',
        score: 5,
        content: '房间香味很舒服，护理师动作轻，做完皮肤状态不错。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1062,
    typeId: 6,
    category: 'spa',
    name: '北京栖谷芳疗会所',
    score: 4.8,
    price: 358,
    distance: '2.9km',
    tags: ['朝阳区', '高端护理', '安静私密'],
    cover: demoShopCovers.spa,
    status: '营业中',
    phone: '010-62010612',
    address: '北京市朝阳区芳疗空间5层',
    recommendText: '房间私密性好，护理节奏慢，适合想安静休息的人。',
    dishes: [
      { name: '深睡舒缓SPA', price: 428, desc: '轻柔芳疗，主打放松睡眠', image: dishCoffee },
      { name: '海藻补水护理', price: 328, desc: '适合干燥和换季敏感', image: dishIcecream },
      { name: '身体磨砂护理', price: 258, desc: '清爽去角质，适合夏季', image: dishCroissant }
    ],
    offers: ['双人预约享包间升级', '会员充值赠护理时长'],
    comments: [
      {
        id: 1162,
        user: '今天慢下来',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=Q',
        score: 5,
        content: '比商场店安静很多，适合想彻底放空的下午。',
        images: []
      }
    ]
  },
  {
    id: 1071,
    typeId: 7,
    category: 'kids',
    name: '北京小星球亲子乐园',
    score: 4.8,
    price: 118,
    distance: '2.4km',
    tags: ['朝阳区', '亲子游乐', '周末遛娃'],
    cover: demoShopCovers.kids,
    status: '营业中',
    phone: '010-62010711',
    address: '北京市朝阳区亲子成长中心1层',
    recommendText: '淘气堡、积木区和阅读角都有，适合 3-8 岁孩子放电。',
    dishes: [
      { name: '单次畅玩票', price: 98, desc: '全天不限时，含防滑袜', image: dishIcecream },
      { name: '亲子手作课', price: 68, desc: '每周主题不同，适合亲子互动', image: dishTart },
      { name: '生日派对包场', price: 699, desc: '含场地、布置和小游戏主持', image: dishCroissant }
    ],
    offers: ['一大一小套票 118 元', '周三会员日第二娃半价'],
    comments: [
      {
        id: 1171,
        user: '遛娃地图',
        avatar: 'https://dummyimage.com/80x80/f4c27a/ffffff&text=K',
        score: 5,
        content: '区域分得清楚，小朋友玩两个小时不想走，家长休息位够用。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1072,
    typeId: 7,
    category: 'kids',
    name: '北京奇趣森林儿童馆',
    score: 4.7,
    price: 136,
    distance: '3.0km',
    tags: ['朝阳区', '儿童运动', '室内游乐'],
    cover: demoShopCovers.kids,
    status: '营业中',
    phone: '010-62010712',
    address: '北京市朝阳区森林主题馆2层',
    recommendText: '攀爬、蹦床和角色扮演区比较丰富，雨天遛娃很合适。',
    dishes: [
      { name: '森林畅玩票', price: 128, desc: '含攀爬区、蹦床区和角色区', image: dishIcecream },
      { name: '儿童体能课', price: 99, desc: '小班运动，训练平衡和协调', image: dishCorn },
      { name: '亲子绘本时段', price: 39, desc: '适合安静收尾和低龄孩子', image: dishCroissant }
    ],
    offers: ['雨天套票 99 元', '月卡赠 2 次手作课'],
    comments: [
      {
        id: 1172,
        user: '周末带娃中',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=W',
        score: 4,
        content: '场地挺大，工作人员会提醒安全，周末建议早点去。',
        images: []
      }
    ]
  },
  {
    id: 1081,
    typeId: 8,
    category: 'bar',
    name: '北京BlueHour音乐酒吧',
    score: 4.6,
    price: 156,
    distance: '3.0km',
    tags: ['朝阳区', '现场音乐', '微醺夜生活'],
    cover: demoShopCovers.bar,
    status: '营业中',
    phone: '010-62010811',
    address: '北京市朝阳区夜生活街区8号',
    recommendText: '晚间有驻唱，酒单易入口，适合饭后小酌和朋友聊天。',
    dishes: [
      { name: '招牌特调 Blue Hour', price: 68, desc: '柑橘香明显，酒感适中', image: dishCoffee },
      { name: '精酿试饮盘', price: 88, desc: '四款小杯，适合选择困难', image: dishIcecream },
      { name: '烟熏薯条拼盘', price: 48, desc: '咸香下酒，分量适中', image: dishCorn }
    ],
    offers: ['20:00 前特调第二杯半价', '驻唱日双人微醺套餐 188 元'],
    comments: [
      {
        id: 1181,
        user: '下班微醺',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=B',
        score: 4,
        content: '歌手声音好听，酒不烈，适合聊天放松。',
        images: [commentHotpot3]
      }
    ]
  },
  {
    id: 1082,
    typeId: 8,
    category: 'bar',
    name: '北京霓虹小酌精酿',
    score: 4.7,
    price: 138,
    distance: '2.7km',
    tags: ['朝阳区', '精酿啤酒', '朋友小聚'],
    cover: demoShopCovers.bar,
    status: '营业中',
    phone: '010-62010812',
    address: '北京市朝阳区霓虹巷16号',
    recommendText: '精酿口味选择多，店员会按口味推荐，轻松不拘束。',
    dishes: [
      { name: '果香 IPA', price: 58, desc: '香气明显，苦度适中', image: dishCoffee },
      { name: '小麦白啤', price: 52, desc: '入口清爽，适合初次尝试', image: dishIcecream },
      { name: '烤肠小食盘', price: 46, desc: '搭配啤酒很稳', image: dishBeef }
    ],
    offers: ['精酿买二送一', '四人小聚套餐 268 元'],
    comments: [
      {
        id: 1182,
        user: '精酿入门',
        avatar: 'https://dummyimage.com/80x80/f09090/ffffff&text=P',
        score: 5,
        content: '店员推荐很耐心，果香 IPA 很适合女生和新手。',
        images: []
      }
    ]
  },
  {
    id: 1091,
    typeId: 9,
    category: 'party',
    name: '北京盒子派对轰趴馆',
    score: 4.7,
    price: 228,
    distance: '3.4km',
    tags: ['朝阳区', '团建派对', '桌游电玩'],
    cover: demoShopCovers.party,
    status: '营业中',
    phone: '010-62010911',
    address: '北京市朝阳区团建派对空间5层',
    recommendText: '包间设备齐，桌游、电玩、投影都有，适合生日和小型团建。',
    dishes: [
      { name: '6 人轰趴套餐', price: 688, desc: '含场地 4 小时和基础桌游', image: dishIcecream },
      { name: 'Switch 电玩包', price: 88, desc: '热门派对游戏可选', image: dishCorn },
      { name: '生日布置套餐', price: 168, desc: '含气球、灯牌和拍照道具', image: dishTart }
    ],
    offers: ['工作日包场 7 折', '团建套餐赠饮品'],
    comments: [
      {
        id: 1191,
        user: '团建组织者',
        avatar: 'https://dummyimage.com/80x80/9bc1ff/ffffff&text=T',
        score: 5,
        content: '设备很全，大家不用转场，生日布置拍照也挺出片。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1092,
    typeId: 9,
    category: 'party',
    name: '北京屋顶剧本轰趴',
    score: 4.6,
    price: 258,
    distance: '3.1km',
    tags: ['朝阳区', '剧本杀', '露台派对'],
    cover: demoShopCovers.party,
    status: '营业中',
    phone: '010-62010912',
    address: '北京市朝阳区露台派对空间顶层',
    recommendText: '剧本房和露台空间都能用，适合想把桌游和聚餐放在一起的人。',
    dishes: [
      { name: '剧本杀包间', price: 198, desc: '含主持和基础道具', image: dishCroissant },
      { name: '露台烧烤套装', price: 328, desc: '适合 4-6 人边玩边吃', image: dishBeef },
      { name: '桌游畅玩票', price: 68, desc: '热门策略和派对桌游任选', image: dishCorn }
    ],
    offers: ['下午场剧本立减 50 元', '生日局免清洁费'],
    comments: [
      {
        id: 1192,
        user: '剧本局发起人',
        avatar: 'https://dummyimage.com/80x80/f4c27a/ffffff&text=J',
        score: 4,
        content: '主持节奏不错，露台很适合拍照，晚上风有点大。',
        images: []
      }
    ]
  },
  {
    id: 1101,
    typeId: 10,
    category: 'nail',
    name: '北京星月美甲美睫',
    score: 4.8,
    price: 126,
    distance: '1.5km',
    tags: ['朝阳区', '美甲美睫', '精致生活'],
    cover: demoShopCovers.nail,
    status: '营业中',
    phone: '010-62011011',
    address: '北京市朝阳区精致生活馆2层',
    recommendText: '款式沟通细致，通勤简约款和猫眼款都做得干净。',
    dishes: [
      { name: '通勤单色美甲', price: 98, desc: '甲面干净，适合日常工作', image: dishTart },
      { name: '猫眼款式美甲', price: 168, desc: '显手白，光泽感强', image: dishIcecream },
      { name: '自然款美睫', price: 198, desc: '轻盈不夸张，适合新手', image: dishCoffee }
    ],
    offers: ['新客美甲 78 元起', '美甲美睫同做立减 40 元'],
    comments: [
      {
        id: 1201,
        user: '猫眼收集者',
        avatar: 'https://dummyimage.com/80x80/ffc1e3/ffffff&text=N',
        score: 5,
        content: '修甲型很认真，颜色推荐也靠谱，做完很显手白。',
        images: [commentDessert1]
      }
    ]
  },
  {
    id: 1102,
    typeId: 10,
    category: 'nail',
    name: '北京光屿美睫手作',
    score: 4.7,
    price: 148,
    distance: '1.9km',
    tags: ['朝阳区', '美睫', '手绘款'],
    cover: demoShopCovers.nail,
    status: '营业中',
    phone: '010-62011012',
    address: '北京市朝阳区手作美学空间1层',
    recommendText: '美睫自然款评价高，手绘小图案很细，适合约会前整理状态。',
    dishes: [
      { name: '轻氧自然美睫', price: 188, desc: '存在感自然，不压眼', image: dishCoffee },
      { name: '手绘小花美甲', price: 198, desc: '适合春夏和旅行拍照', image: dishTart },
      { name: '卸甲养护', price: 68, desc: '温和卸除并做甲面护理', image: dishIcecream }
    ],
    offers: ['预约免排队', '卸甲养护组合 99 元'],
    comments: [
      {
        id: 1202,
        user: '约会前一站',
        avatar: 'https://dummyimage.com/80x80/6ab0ff/ffffff&text=G',
        score: 5,
        content: '睫毛做得很自然，不会扎眼，店里也很安静。',
        images: []
      }
    ]
  }
];

export const cityLocations = {
  北京: { x: 116.4074, y: 39.9042 },
  上海: { x: 121.4737, y: 31.2304 },
  广州: { x: 113.2644, y: 23.1291 },
  深圳: { x: 114.0579, y: 22.5431 },
  杭州: { x: 120.1551, y: 30.2741 }
};

export const cityOptions = Object.keys(cityLocations);

export const quickScenes = [
  '推荐附近美食',
  '推荐门店项目',
  '生成探店攻略',
  '路线规划建议',
  '天气用餐建议',
  '解答美食问题',
  '预订建议'
];

export const profileData = {
  menus: [
    { title: '我的收藏', value: 18 },
    { title: '我的订单', value: 6 },
    { title: '我的评论', value: 24 }
  ],
  entries: ['地址管理', '设置', '联系客服']
};
