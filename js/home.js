/* 「我们的家」：可以左右走动参观的屋子
   - 底部左右箭头：按住让他走；点屋里的物品：他会走过去并互动
   - 走到她身边：随机触发一种互动
   场景画在一半分辨率的离屏画布上再放大 2 倍；角色、文字、按钮画在原分辨率上 */
(function () {
  // ================= 文字都在这里，改这里就行 =================
  const TEXT = {
    welcome: '欢迎回家~\n按左右箭头走走看，\n点点屋里的东西吧',
    allFound: '全部都发现啦！\n圣诞快乐，老公 ♥',
    // 树下的礼物：点一次就显示这段话，礼物不消失
    gift: '给你准备的礼物\n不知道你会不会喜欢',
    // 靠近她时，她随机说的话
    girl: ['今天也超级喜欢你', '老公圣诞快乐！', '手好冰，给你暖暖', '明年圣诞\n也要一起过哦', '我爱你♥'],
    hug: '抱抱~',
    // 第一次槲寄生垂下来时的说明；之后再遇到只说短的那句
    mistletoe: '槲寄生垂下来啦！\n站在槲寄生下的两个人\n要亲吻哦~',
    mistletoeShort: '槲寄生下要亲亲哦',
    items: {
      door: '电子烟花！\n明年一起去迪士尼看烟花吧~',   // 点门：出门和雪人一起看烟花
      rack: '笨蛋老公\n出门总是穿那么少\n要注意身体呀',
      sofa: '喜欢和你窝在一起看电影\n不对\n是和你一起做的任何事情\n我都喜欢',
      stocking: '袜子里塞了一张小纸条：\n「永远永远永远~爱你」',
      juice: '老公的拿手小果汁儿~',
      window: '今晚的月亮好圆\n一起许个愿吧~',
      recordOn: '圣诞节就要听圣诞歌',
      recordOff: '嘘！快听我的心跳\n它在说我好喜欢你~',
      bed: '该上床睡觉啦\n今晚你的床上有没有我在呀',
      lampOff: '关了灯才能做羞羞的事情\n嘿嘿~',
      lampOn: '开灯~',
      crab: ['坏了吗？', '没坏吧？', '坏了吗？', '没坏吧？'],   // 冰箱：看着螃蟹时心里想的话，依次出现
      masterpiece: '我的大作',          // 装饰画：画完拿给她看时说的话
      wardrobeSpill: '哎呀！',          // 衣柜：衣服掉出来时他说的话
      wardrobeDone: '呼~ 收好啦',       // 衣柜：全部塞回去后他说的话
    },
  };

  // ================= 布局（世界坐标，半分辨率像素） =================
  const WORLD = 464, GIRL_X = 188, TREE_X = 164, SPEED = 34, BTN = 40, FEET = 3;
  const ROOMS = [
    { x0: 0, x1: 98, wall: '#efe0c2', pat: '#e2cda6' },                 // 玄关
    { x0: 98, x1: 240, wall: '#f1e2c6', pat: '#e7d2ae' },               // 客厅
    { x0: 240, x1: 320, wall: '#dcefe4', pat: '#c6e2d2', kitchen: true }, // 餐厅
    { x0: 320, x1: 464, wall: '#f5dede', pat: '#ecc8c8' },              // 卧室
  ];
  // 挂在衣架上的外套（按参考图还原）：歪着的弯钩、随意垂下来的蓝外套、里面的白衬衫
  const COAT_ROWS = [
    '.........hhh..........',
    '........h...h.........',
    '............h.........',
    '............h.........',
    '...........h..........',
    '.........hhh..........',
    '......kkkSSSk.........',
    '....kkckbhhhbkkk......',
    '....kkckbkkhbkkdkk....',
    '...kclckhkkkhbdlkk....',
    '...kllcdkdddkkdllck...',
    '..kclllkbkkkkdllllck..',
    '..kllclckkkkdclllllk..',
    '..kllclckkSkkclllllk..',
    '..kllkllkSSkkllclllk..',
    '.kclcdllkSSkcllklllck.',
    '.kllkcllkSSklllkclllk.',
    '.kllkcllkSSklllcklllk.',
    '.kllkcllkSSklllcklllk.',
    'kclckcllkSSklllckcllk.',
    'kllckcclkSSklllckcllck',
    '.kkkkcllkSSkllcccklllk',
    '....klllkksklllcckllck',
    '....klllkkbklllccklcck',
    '....kclckkkklllllkkkk.',
    '.....kkk...kclllck....',
    '............kkkkk.....',
  ];
  const COAT_PAL = { k: '#1a2238', c: '#4a7fc0', l: '#6a9ad6', d: '#2f5a96', s: '#f8f6f0', S: '#d6d2c8', b: '#a0662f', h: '#7a4a2a' };
  let coatSpr = null;
  const COAT = () => coatSpr || (coatSpr = G.makeSprite(COAT_ROWS, COAT_PAL));
  // 侧坐的小柴犬：竖耳朵、红项圈和小铃铛、奶白色胸口、大卷尾巴
  const DOG_ROWS = [
    '...k....k.........',
    '..kok..kok........',
    '..kdokkodk........',
    '..kdlllldk...kkk..',
    '.kolllllook.kowok.',
    '.kooeooeookkooowok',
    '.knnwoooookkooowwk',
    '.kwwwwwoook.kwwook',
    '..kpwwwwokk.koook.',
    '...krryrrllkoook..',
    '...kowwwoolllook..',
    '...kowwwwoollkk...',
    '...kowwwwooodddk..',
    '...koowwwooooddk..',
    '...kooooooooook...',
    '...kwwkwwkkoook...',
    '....kk.kk..kkk....',
  ];
  // 跑起来的小柴犬（朝左）：身体 + 两帧腿
  const DOG_RUN = [
    '...k....k.............',
    '..kok..kok.......kkk..',
    '..kdokkodk......kowok.',
    '..kdlllldk......koowk.',
    '.kolllllookkkkkkkkook.',
    '.kooeooeooooooooooook.',
    '.knnwooooorooooooolok.',
    '.kwwwwwooyroooooollk..',
    '..kkwwwwwoooooolllok..',
    '....kkwwwwwwwwwwoook..',
  ];
  const DOG_LEGS = [[
    '...kook.kwkkkkkkkoook.',
    '..kowk.kowk...kook.kok',
    '..kkk..kkk....kkk..kkk',
  ], [
    '.....kwookkkkkkook....',
    '.....kookwk..kowkok...',
    '......kkkkk...kkkkk...',
  ]];
  const DOG_X = 126, DOG_STAND = 144, BALL_X = 72;   // 小狗坐的位置（中心）、他扔球站的位置、球落地的位置
  let dogSpr = null, dogRunSpr = null;
  const DOG_PAL = { k: '#2a1a0e', o: '#e0904a', l: '#f2c07a', d: '#a0552a', w: '#fbe9cf', r: '#c0392b', y: '#ffd23f', e: '#1b1209', n: '#1b1209', p: '#ff7a8a' };
  const DOG = () => dogSpr || (dogSpr = G.makeSprite(DOG_ROWS, DOG_PAL));
  const DOG_RUNNING = i => (dogRunSpr || (dogRunSpr = DOG_LEGS.map(legs => G.makeSprite(DOG_RUN.concat(legs), DOG_PAL))))[i];
  const FAIRY = [326, 334, 342, 350, 358, 366, 374, 382, 390, 398, 406, 414, 422, 430, 438, 446, 454];   // 卧室墙上小星星灯的 x

  // 衣柜里会掉出来的衣服：x 为落在地上的位置，y 为离地面线的距离
  const SHIRT = ['...kk.kk...', '.kkcckcckk.', 'kccdcccdcck', 'kckcccccckk', '.k.kccccck.', '...kddddk..', '...kkkkkk..'];
  const PANTS = ['.kkkkkkk.', '.kcccccdk', '.kcckccdk', 'kccdkkcck', 'kcdk.kcdk', 'kkkk.kkkk'];
  const SCARF = ['.kkkk...kkk.', 'kccddkkkcddk', 'kkkccddccdk.', '..kkkkkkkk..'];
  const CLOTHES = [
    { rows: SHIRT, c: '#e23b4b', d: '#ffd9dd', x: 434, y: 3 },
    { rows: PANTS, c: '#4a78c8', d: '#345a9e', x: 451, y: 6 },
    { rows: SCARF, c: '#ffd23f', d: '#ffffff', x: 416, y: 7 },
    { rows: SHIRT, c: '#2f9e5e', d: '#c8f0d4', x: 404, y: 2 },
    { rows: SHIRT, c: '#b388ff', d: '#ffffff', x: 391, y: 6 },
  ];
  const FIRE_X = 212, FIRE_STAND = 224;
  // 玄关的柜子和上面的瓶瓶罐罐：[离柜子左边的距离, 宽, 高, 瓶身颜色, 瓶盖颜色]，第一瓶是他拿来喷的香水
  const CAB_X = 69, CAB_W = 25, CAB_H = 17, CAB_STAND = 63;
  const BOTTLES = [[1, 3, 4, '#f3e0c0', '#a89070'], [5, 2, 6, '#b9c0c4', '#5a5a64'], [8, 4, 3, '#fffaf0', '#a89070'], [13, 2, 5, '#6e4630', '#2a1a14'], [16, 3, 3, '#b9c0c4', '#5a5a64'], [20, 2, 7, '#8a5a3c', '#3a2418'], [22, 2, 4, '#fffaf0', '#a89070']];
  const EASEL_X = 205, PAINT_STAND = 218, SHOW_X = 206;
  // 他画的大作（26x20）：按下笔顺序排列的色块 [x, y, 宽, 高, 颜色]
  const ART_W = 26, ART_H = 20;
  const MASTERPIECE = [
    ...[0, 2, 4, 6, 8, 10, 12].map(y => [0, y, 26, 2, '#bfe6ff']),                       // 天空
    ...[14, 16, 18].map(y => [0, y, 26, 2, '#8fd16a']),                                  // 草地
    [22, 0, 4, 4, '#ffd23f'], [20, 1, 1, 2, '#ffd23f'], [23, 5, 2, 1, '#ffd23f'],        // 太阳
    [5, 6, 6, 6, '#4a2c1c'], [6, 7, 4, 4, '#ffdcc9'], [7, 8, 1, 1, '#1b1433'], [9, 8, 1, 1, '#1b1433'],   // 她
    [7, 11, 2, 1, '#ffdcc9'], [6, 12, 4, 2, '#ff7aa2'], [5, 14, 6, 2, '#ff7aa2'], [6, 16, 1, 2, '#1b1433'], [9, 16, 1, 2, '#1b1433'],
    [15, 5, 6, 3, '#e23b4b'], [16, 7, 4, 4, '#ffdcc9'], [16, 8, 1, 1, '#1b1433'], [18, 8, 1, 1, '#1b1433'],   // 他
    [17, 11, 2, 1, '#ffdcc9'], [16, 12, 4, 4, '#4a78c8'], [16, 16, 1, 2, '#1b1433'], [19, 16, 1, 2, '#1b1433'],
    [10, 13, 6, 1, '#ffdcc9'],                                                           // 牵手
    [11, 2, 2, 2, '#e23b4b'], [14, 2, 2, 2, '#e23b4b'], [11, 3, 5, 2, '#e23b4b'], [12, 5, 3, 1, '#e23b4b'], [13, 6, 1, 1, '#e23b4b'],   // 爱心
  ];
  const FRIDGE_X = 272, FRIDGE_STAND = 264;
  // 螃蟹（两帧：钳子一张一合）
  const CRAB = ['.kk.........kk.', 'krrk.......krrk', 'kr.k.w...w.k.rk', 'krrk.k...k.krrk', '.krkkkkkkkkkrk.', '..krrrrrrrrrk..', '..krorrrrorrk..', '..krrrkkkrrrk..', '...krrrrrrrk...', '..k.kkkkkkk.k..', '.k..k.....k..k.'];
  const CRAB2 = CRAB.map((row, i) => (i === 2 ? 'krrk.w...w.krrk' : i === 10 ? '..k.k.....k.k..' : row));
  let crabSpr = null;
  const crabImg = i => (crabSpr || (crabSpr = [CRAB, CRAB2].map(rows => G.makeSprite(rows, { k: '#5a1420', r: '#e8503a', o: '#ffb08a', w: '#1b1433' }))))[i];
  const WARD_X = 428, WARD_W = 28, WARD_H = 44, WARD_STAND = 425;

  G.Home = function () {
    const A = G.audio, ART = G.ART, P = ART.sprites();
    const S = {
      t: 0, parts: [], floats: [], hops: {}, bubbles: {}, timers: [], queue: [],
      boy: { x: 24, flip: false, target: null, pending: null, walking: false, stepT: 0 },
      hold: {}, dialog: null, found: new Set(),
      near: false, lastInter: '', lock: 0, lampOff: false,
      mistle: -99, wag: -99, kiss: -99, kissExplained: false, shoot: -99, allShown: false,
      // 衣柜：door 门开到多少 0~1；clothes 每件的状态 in 柜里 / fly 飞着 / floor 地上 / carry 抱着
      ward: { door: 0, open: false, carried: [] }, task: null,
      // 扔球：dog 小狗中心的 x，to 它要跑到哪，flip 朝右；ball '' 没球 / hand 他手里 / fly 飞着 / ground 地上 / mouth 狗叼着 / drop 放在他脚边
      fetch: { dog: DOG_X, to: DOG_X, flip: false, ball: '', t0: 0 }, focus: null, focusTo: null,
      // 香水：on 手里拿着香水瓶；at 最近一次喷的时刻
      perfume: { on: false, at: -99 },
      // 画画：mode '' 没画 / easel 在画架前画 / hold 举着大作；prog 画到几成
      paint: { mode: '', prog: 0 },
      // 冰箱：door 门开到多少 0~1；crab 螃蟹在不在外面，k 为从冰箱到手里的进度 0~1
      fridge: { open: false, door: 0, out: false, k: 0 },
      // 壁炉：pile 旁边剩几根柴；heat 火势（每加一根涨一点，慢慢回落）；hold 手里拿着柴；fly 扔出去的柴飞到哪了 0~1
      fire: { pile: 3, heat: 0, hold: false, fly: -1, until: 0 },
      // 灶台：apron 围裙状态 '' 没穿 / up 举过头顶 / drop 往下套 / on 穿好；cook 是否在颠勺
      chef: { apron: '', t0: 0, cook: false, toss: -99, big: false },
      clothes: CLOTHES.map(o => ({ o, spr: G.makeSprite(o.rows, { k: '#1b1433', c: o.c, d: o.d }), st: 'in' })),
    };
    let wb = null;
    const dims = () => { const H2 = Math.ceil(G.H / 2); return { W2: G.W / 2, H2, gy: Math.round(H2 * 0.72) }; };
    const camOf = () => G.clamp(Math.round(S.focus === null ? S.boy.x : S.focus) - Math.round(G.W / 4), 0, WORLD - G.W / 2);
    const ceilOf = gy => Math.max(12, gy - 72);   // 天花板的 y

    // ---------- 小工具 ----------
    const part = o => S.parts.push(Object.assign({ vx: 0, vy: 0, g: 0, s: 1 }, o));
    const float = (text, x, y, c = '#ffffff') => S.floats.push({ text, x, y, c, life: 1.2 });
    const later = (sec, fn) => S.timers.push({ at: S.t + sec, fn });
    const hop = (who, dur, h) => { S.hops[who] = { t0: S.t, dur, h }; };
    const hopY = who => {
      const h = S.hops[who];
      if (!h || S.t - h.t0 > h.dur) return 0;
      return -Math.round(Math.sin((S.t - h.t0) / h.dur * Math.PI) * h.h);
    };
    const say = (who, text, life = 2.2, think = false) => { S.bubbles[who] = { text, life, think }; };
    function hearts(x, y, n) {
      for (let i = 0; i < n; i++) {
        part({ spr: G.SPR.heartS, x: x + G.rand(-4, 4), y, vx: G.rand(-10, 10), vy: G.rand(-30, -14), life: 1.4 });
      }
    }
    function sparkles(x, y, n, spread = 14) {
      for (let i = 0; i < n; i++) {
        part({ x: x + G.rand(-spread, spread), y: y + G.rand(-spread, spread), vy: -8, life: G.rand(0.4, 0.9), c: G.pick(['#ffffff', '#ffd23f', '#fff6d0']) });
      }
    }
    // 文字自动换行（\n 强制换行）
    function wrap(s, maxW) {
      const lines = [];
      for (const para of s.split('\n')) {
        let cur = '';
        for (const ch of para) {
          if (cur && G.textWidth(cur + ch) > maxW) { lines.push(cur); cur = ch; } else cur += ch;
        }
        lines.push(cur);
      }
      return lines;
    }
    function dialog(text) {
      if (S.dialog) { S.queue.push(text); return; }
      S.dialog = { lines: wrap(text, Math.min(G.W, 260) - 24), age: 0 };
    }
    function closeDialog() {
      S.dialog = null;
      if (S.queue.length) dialog(S.queue.shift());
    }
    function discover(id) {
      S.found.add(id);
      if (S.found.size === items(dims().gy).length && !S.allShown) {
        S.allShown = true;
        later(1.5, () => { dialog(TEXT.allFound); G.flash = 0.3; hearts(GIRL_X, dims().gy - 22, 10); A.play('sparkle'); });
      }
    }

    // ---------- 和她的随机互动 ----------
    function girlInteract() {
      const { gy } = dims(), b = S.boy;
      const type = G.pick(['talk', 'hug', 'kiss', 'dance'].filter(x => x !== S.lastInter));
      S.lastInter = type;
      discover('girl');
      if (type === 'talk') {
        A.play('talk');
        say('girl', G.pick(TEXT.girl));
        hearts(GIRL_X, gy - 22, 4);
      } else if (type === 'hug') {
        b.x = GIRL_X - 11; b.flip = false; S.lock = 1.2;
        A.play('love');
        hop('girl', 0.35, 6); hop('boy', 0.35, 6);
        say('girl', TEXT.hug);
        later(0.3, () => hearts((b.x + GIRL_X) / 2, gy - 24, 8));
      } else if (type === 'kiss') {
        // 槲寄生垂下 → 两人靠近、身体倾斜贴在一起 → 「啾~」冒爱心 → 分开
        b.x = GIRL_X - 13; b.flip = false; S.lock = 2.6;
        S.mistle = S.t; S.kiss = S.t;
        later(0.3, () => {
          if (!S.kissExplained) { S.kissExplained = true; dialog(TEXT.mistletoe); }
          else say('girl', TEXT.mistletoeShort, 1.4);
        });
        later(0.9, () => {
          A.play('ding', 10);
          float('啾~', (b.x + GIRL_X) / 2, gy - 32, '#ff4d6d');
          hearts((b.x + GIRL_X) / 2, gy - 26, 12);
        });
      } else {
        S.lock = 1.6;
        A.play('sparkle');
        for (let i = 0; i < 6; i++) {
          later(i * 0.25, () => {
            hop(i % 2 ? 'boy' : 'girl', 0.22, 6);
            part({ spr: G.SPR.noteS, x: (b.x + GIRL_X) / 2 + G.rand(-10, 10), y: gy - 22, vy: -20, vx: G.rand(-6, 6), life: 1 });
          });
        }
      }
    }

    // ---------- 衣柜：开门 → 衣服散落一地 → 他一件件捡起来塞回去 ----------
    // 用生成器写成一步步的剧本：yield 秒数 = 等待，yield { x } = 走到那里
    function* wardrobeTask() {
      const w = S.ward, b = S.boy, cx = WARD_X + WARD_W / 2, T = TEXT.items;
      const fly = (c, x1, y1, dur, next) => Object.assign(c, { st: 'fly', x1, y1, dur, p: 0, next });
      b.flip = false;
      w.open = true;
      A.play('blip');
      yield 0.4;
      A.play('thud');
      G.shake = 3;
      hop('boy', 0.4, 10);
      say('boy', T.wardrobeSpill, 1.6);
      S.clothes.forEach((c, i) => {
        Object.assign(c, { x0: cx, y0: -14 - i * 4 });
        fly(c, c.o.x, c.o.y, 0.5 + i * 0.12, 'floor');
      });
      yield 1.7;
      for (const c of S.clothes) {
        yield { x: c.o.x };
        c.st = 'carry';
        w.carried.push(c);
        hop('boy', 0.2, 3);
        A.play('jump');
        yield 0.3;
      }
      yield { x: WARD_STAND };
      b.flip = false;
      yield 0.2;
      while (w.carried.length) {
        const c = w.carried.pop();
        Object.assign(c, { x0: b.x + 5, y0: -9 - w.carried.length * 3 });
        fly(c, cx, -18, 0.3, 'in');
        A.play('pop');
        hop('boy', 0.2, 4);
        yield 0.38;
      }
      w.open = false;
      yield 0.3;
      A.play('chop');
      G.shake = 2;
      const { gy } = dims();
      sparkles(cx, gy - 24, 14, 14);
      A.play('sparkle');
      say('boy', T.wardrobeDone);
      yield 0.6;
    }
    // ---------- 壁炉：从柴堆拿一根 → 转身扔进火里 → 火变旺，一共三根 ----------
    function* fireTask() {
      const f = S.fire, b = S.boy;
      f.pile = 3;
      for (let i = 0; i < 3; i++) {
        b.flip = false;
        yield 0.15;
        hop('boy', 0.3, -3);          // 弯腰捡柴
        A.play('crunch');
        yield 0.2;
        f.pile--; f.hold = true;
        yield 0.25;
        b.flip = true;                // 转身对着壁炉
        yield 0.2;
        hop('boy', 0.25, 5);
        A.play('jump');
        f.hold = false; f.fly = 0;
        yield 0.4;
        f.fly = -1;
        f.heat = i + 1; f.until = S.t + 5;
        G.shake = 1;
        A.play('chop');
        later(0.12, () => A.play('crunch'));
        const { gy } = dims();
        for (let k = 0; k < 10 + i * 5; k++) {
          part({ x: FIRE_X + G.rand(-6, 6), y: gy - G.rand(4, 9), vx: G.rand(-9, 9), vy: G.rand(-30, -12), life: G.rand(0.5, 1), c: G.pick(['#ffd23f', '#ff9f1c', '#ff5a36']) });
        }
        yield 0.4;
      }
      A.play('sparkle');
      hearts(FIRE_X, dims().gy - 14, 3);
      yield 0.4;
    }

    // ---------- 小狗：往左扔球 → 小狗跑去叼回来 ----------
    function* fetchTask() {
      const f = S.fetch, b = S.boy, { gy } = dims();
      b.flip = true;
      f.ball = 'hand';
      A.play('blip');
      S.wag = S.t;                       // 看到球开心地蹦
      float('汪~', DOG_X, gy - 18);
      yield 0.7;
      S.focus = b.x; S.focusTo = 108;    // 镜头往左移一点，让他和球都在画面里
      hop('boy', 0.35, 8);
      A.play('launch');
      f.ball = 'fly'; f.t0 = S.t;
      yield 0.3;
      A.play('woof');
      f.flip = false; f.to = BALL_X + 6;
      yield 0.6;
      f.ball = 'ground';
      while (f.dog !== f.to) yield 0;
      f.ball = 'mouth';
      A.play('pop');
      yield 0.25;
      f.flip = true; f.to = DOG_X;       // 叼着跑回来
      while (f.dog !== f.to) yield 0;
      f.ball = 'drop';
      A.play('step');
      yield 0.25;
      A.play('woof');
      S.wag = S.t;
      hop('boy', 0.35, 6);
      float('汪~', DOG_X, gy - 18);
      hearts(DOG_X, gy - 14, 5);
      S.focusTo = b.x;
      yield 1.2;
      f.ball = '';
      f.flip = false;
      A.play('pop');
      S.focus = S.focusTo = null;
    }

    // ---------- 玄关柜子：拿起香水喷四下 ----------
    function* perfumeTask() {
      const p = S.perfume, b = S.boy, { gy } = dims();
      b.flip = false;
      hop('boy', 0.25, 4);
      A.play('ding', 6);
      yield 0.35;
      p.on = true;
      yield 0.4;
      for (let i = 0; i < 4; i++) {   // 左边、右边轮流喷
        b.flip = i % 2 === 1;
        yield 0.25;
        p.at = S.t;
        A.play('spray');
        yield 0.55;
      }
      b.flip = false;
      yield 0.2;
      p.on = false;
      A.play('sparkle');
      sparkles(b.x, gy - 8, 14, 9);
      hearts(b.x, gy - 20, 2);
      hop('boy', 0.35, 6);
      yield 0.5;
    }

    // ---------- 装饰画：支起画板 → 画画 → 拿给她看 ----------
    function* paintTask() {
      const p = S.paint, b = S.boy, { gy } = dims();
      b.flip = true;
      p.prog = 0; p.mode = 'easel';
      A.play('pop');
      sparkles(EASEL_X, gy - 8, 10, 8);
      hop('boy', 0.3, 5);
      yield 0.7;
      for (let i = 1; i <= 20; i++) {
        p.prog = i / 20;
        if (i % 2) A.play('step');
        if (i % 7 === 0) hop('boy', 0.2, 3);
        yield 0.2;
      }
      A.play('sparkle');
      sparkles(EASEL_X, gy - 10, 14, 10);
      yield 0.7;
      p.mode = 'hold';
      A.play('coin');
      hop('boy', 0.3, 6);
      yield 0.4;
      yield { x: SHOW_X };
      b.flip = true;
      say('boy', TEXT.items.masterpiece, 2.4);
      A.play('talk');
      hop('boy', 0.35, 6);
      yield 1;
      A.play('love');
      hop('girl', 0.35, 8);
      hearts(GIRL_X, gy - 22, 8);
      yield 0.5;
      hop('girl', 0.35, 8);
      yield 1.2;
      p.mode = '';
      A.play('pop');
    }

    // ---------- 冰箱：开门 → 拿出螃蟹 → 纠结坏没坏 → 放回去 ----------
    function* fridgeTask() {
      const f = S.fridge, b = S.boy;
      b.flip = false;
      f.open = true;
      A.play('blip');
      yield 0.6;
      f.out = true;
      A.play('pop');
      hop('boy', 0.25, 4);
      yield 0.6;
      for (const [i, text] of TEXT.items.crab.entries()) {
        b.flip = i % 2 === 1;         // 左看看右看看
        say('boy', text, 1.4, true);
        A.play('talk');
        hop('boy', 0.2, 2);
        yield 1.5;
      }
      b.flip = false;
      yield 0.2;
      hop('boy', 0.25, 4);
      A.play('jump');
      f.out = false;
      yield 0.5;
      f.open = false;
      yield 0.25;
      A.play('chop');
      yield 0.4;
    }

    // ---------- 灶台：穿围裙 → 颠勺 → 开饭 ----------
    const TOSS = 0.8;   // 颠一次的时长
    function* cookTask() {
      const ch = S.chef, b = S.boy;
      b.flip = false;
      ch.apron = 'up';
      A.play('blip');
      hop('boy', 0.3, 5);
      yield 0.25;
      ch.apron = 'drop'; ch.t0 = S.t;
      A.play('jump');
      yield 0.35;
      ch.apron = 'on';
      for (let i = 0; i < 4; i++) {   // 左右扭一扭，系好带子
        b.flip = i % 2 === 0;
        A.play('crunch');
        yield 0.16;
      }
      b.flip = false;
      hop('boy', 0.3, 5);
      sparkles(b.x, dims().gy - 10, 12, 10);
      A.play('sparkle');
      yield 0.5;
      ch.cook = true;
      A.play('ding', 4);
      yield 0.6;
      for (let i = 0; i < 8; i++) {
        ch.toss = S.t; ch.big = i % 3 === 2;   // 每第三下是大力颠勺，锅里蹿火
        A.play(ch.big ? 'launch' : 'crunch');
        if (ch.big) hop('boy', 0.3, 5);
        later(TOSS * 0.65, () => A.play('crunch'));
        yield TOSS;
      }
      ch.cook = false;
      A.play('ding', 8);
      hop('boy', 0.4, 8);
      hearts(b.x, dims().gy - 20, 6);
      yield 1.6;
      ch.apron = '';
      A.play('pop');
      sparkles(b.x, dims().gy - 8, 8, 8);
    }
    function startTask(gen) {
      if (S.task) return;
      S.hold = {};
      S.task = { gen, wait: 0, x: null };
    }
    function stepTask(dt) {
      const k = S.task, b = S.boy;
      if (k.wait > 0) { k.wait -= dt; return; }
      if (k.x !== null) {
        const dx = k.x - b.x;
        if (Math.abs(dx) > 1) {
          b.x += Math.sign(dx) * Math.min(Math.abs(dx), SPEED * 1.4 * dt);
          b.flip = dx < 0;
          return;
        }
        k.x = null;
      }
      const step = k.gen.next();
      if (step.done) S.task = null;
      else if (typeof step.value === 'number') k.wait = step.value;
      else k.x = step.value.x;
    }

    // ---------- 屋里可以点的东西 ----------
    // r: 点击区域（世界坐标），stand: 他走到哪里互动
    let itemCache = null, itemGy = -1;
    function items(gy) {
      if (itemCache && itemGy === gy) return itemCache;
      const T = TEXT.items;
      itemGy = gy;
      itemCache = [
        // 树下的礼物：三个算一个，点一次就显示文字，礼物不消失（放在最前面：礼物画在最上层，和沙发、小狗重叠的地方也算点礼物）
        {
          id: 'gift', r: [TREE_X - 15, gy - 7, 30, 12], stand: TREE_X,
          act() {
            A.play('pop');
            GIFTS.forEach(([gx, gw]) => sparkles(TREE_X + gx + (gw >> 1), gy, 10, 6));
            G.flash = 0.3;
            hearts(TREE_X, gy - 10, 10);
            dialog(TEXT.gift);
          },
        },
        {
          id: 'door', r: [10, gy - 30, 24, 30], stand: 22, act() {
            A.play('blip');
            S.hold = {};
            later(0.2, () => G.transition(() => G.Fireworks(scene, T.door)));
          },
        },
        { id: 'rack', r: [37, gy - 46, 22, 46], stand: 48, act() { dialog(T.rack); A.play('blip'); hop('boy', 0.3, 5); } },
        { id: 'perfume', r: [CAB_X, gy - CAB_H - 9, CAB_W, CAB_H + 9], stand: CAB_STAND, act() { startTask(perfumeTask()); } },
        { id: 'dog', r: [DOG_X - 9, gy - 15, 19, 18], stand: DOG_STAND, act() { startTask(fetchTask()); } },
        { id: 'sofa', r: [102, gy - 18, 36, 18], stand: 120, act() { dialog(T.sofa); A.play('jump'); hop('boy', 0.4, 8); } },
        { id: 'girl', r: [GIRL_X - 8, gy - 21, 16, 24], stand: GIRL_X - 12, act() { S.near = true; girlInteract(); } },
        { id: 'painting', r: [200, gy - 53, 24, 20], stand: PAINT_STAND, act() { startTask(paintTask()); } },
        { id: 'stocking', r: [201, gy - 21, 22, 11], stand: 212, act() { dialog(T.stocking); A.play('coin'); float('♥', 212, gy - 24, '#ff4d6d'); } },
        { id: 'fireplace', r: [202, gy - 10, 20, 10], stand: FIRE_STAND, act() { startTask(fireTask()); } },
        { id: 'stove', r: [243, gy - 16, 24, 16], stand: 250, act() { startTask(cookTask()); } },
        { id: 'fridge', r: [FRIDGE_X, gy - 36, 14, 36], stand: FRIDGE_STAND, act() { startTask(fridgeTask()); } },
        { id: 'juice', r: [294, gy - 21, 22, 21], stand: 305, act() { dialog(T.juice); A.play('ding', 3); hearts(305, gy - 18, 3); } },
        { id: 'window', r: [325, gy - 54, 24, 24], stand: 336, act() { dialog(T.window); S.shoot = S.t; A.play('sparkle'); } },
        {
          id: 'record', r: [323, gy - 18, 16, 18], stand: 330, act() {
            A.toggleBgm();
            dialog(A.bgmOn ? T.recordOn : T.recordOff);
            A.play('blip');
          },
        },
        {
          // 电视游戏机：进入「圣诞礼物方块」小游戏
          id: 'game', r: [344, gy - 28, 22, 28], stand: 355, act() {
            A.play('coin');
            S.hold = {};
            later(0.3, () => G.transition(() => G.BlockGame(scene)));
          },
        },
        { id: 'bed', r: [372, gy - 15, 37, 15], stand: 388, act() { dialog(T.bed); A.play('jump'); hop('boy', 0.4, 8); } },
        {
          id: 'lamp', r: [409, gy - 28, 14, 28], stand: 412, act() {
            S.lampOff = !S.lampOff;
            dialog(S.lampOff ? T.lampOff : T.lampOn);
            A.play('blip');
          },
        },
        { id: 'wardrobe', r: [WARD_X, gy - WARD_H - 3, WARD_W, WARD_H + 3], stand: WARD_STAND, act() { startTask(wardrobeTask()); } },
      ];
      return itemCache;
    }

    // ---------- 画场景 ----------
    function drawRoom(r, cam, d) {
      const { H2, gy } = d, x0 = r.x0 - cam, w = r.x1 - r.x0;
      if (x0 > d.W2 || x0 + w < 0) return;
      G.rect(x0, 0, w, gy, r.wall);
      for (let y = 6, row = 0; y < gy - 20; y += 7, row++) {
        for (let x = r.x0 + (row % 2) * 4 + 2; x < r.x1 - 2; x += 8) {
          G.rect(x + 1 - cam, y, 1, 1, r.pat);
          G.rect(x - cam, y + 1, 3, 1, r.pat);
          G.rect(x + 1 - cam, y + 2, 1, 1, r.pat);
        }
      }
      if (r.kitchen) {
        // 白瓷砖墙 + 格子地板
        G.rect(x0, gy - 32, w, 32, '#ffffff');
        for (let y = gy - 32; y < gy; y += 4) G.rect(x0, y, w, 1, '#c6e2d2');
        for (let x = r.x0; x < r.x1; x += 5) G.rect(x - cam, gy - 32, 1, 32, '#c6e2d2');
        for (let y = gy, j = 0; y < H2; y += 3, j++) {
          for (let x = r.x0, i = 0; x < r.x1; x += 3, i++) G.rect(x - cam, y, 3, 3, (i + j) % 2 ? '#efe6d4' : '#d9cdb5');
        }
      } else {
        G.rect(x0, gy - 17, w, 14, '#c08a5a');
        for (let x = r.x0 + 2; x < r.x1 - 10; x += 14) {
          G.rect(x - cam, gy - 14, 11, 9, '#b07a4c');
          G.rect(x - cam, gy - 6, 11, 1, '#d09a68');
        }
        G.rect(x0, gy - 18, w, 2, '#d09a68');
        G.rect(x0, gy - 18, w, 1, '#ecc08c');
        G.rect(x0, gy - 3, w, 3, '#8a5a3c');
        G.rect(x0, gy, w, H2 - gy, '#c48a58');
        for (let y = gy + 5, n = 0; y < H2; y += 6, n++) {
          G.rect(x0, y, w, 1, '#b07848');
          for (let x = r.x0 + (n % 2) * 9; x < r.x1; x += 18) G.rect(x - cam, y - 5, 1, 5, '#b07848');
        }
      }
    }

    function drawWindow(wx, wy, ww, wh, moon) {
      G.rect(wx - 1, wy - 1, ww + 2, wh + 2, '#a06a46');
      G.rect(wx, wy, ww, wh, '#1a1f4f');
      G.rect(wx, wy, ww, 4, '#22285e');
      if (moon) G.circle(wx + ww - 6, wy + 5, 3, '#fff3b0');
      for (let i = 0; i < 6; i++) G.rect(wx + 1 + (i * 5 + wx) % (ww - 2), wy + Math.floor((G.t * 7 + i * 6) % (wh - 1)), 1, 1, '#ffffff');
      G.rect(wx + (ww >> 1) - 1, wy, 2, wh, '#a06a46');
      G.rect(wx, wy + (wh >> 1), ww, 1, '#a06a46');
      G.rect(wx, wy + wh - 2, ww, 2, '#ffffff');
      for (const cx of [wx - 4, wx + ww]) {
        G.rect(cx, wy - 2, 4, wh + 4, '#2f8a55');
        G.rect(cx + (cx < wx ? 3 : 0), wy - 2, 1, wh + 4, '#1f6a43');
        G.rect(cx, wy + (wh >> 1) + 1, 4, 1, '#c22f40');
      }
      G.rect(wx - 5, wy - 4, ww + 10, 3, '#2f8a55');
      G.rect(wx - 5, wy - 2, ww + 10, 1, '#d8b04a');
    }

    function drawWorld(cam, d) {
      const { W2, gy } = d, X = x => x - cam, flick = Math.floor(G.t * 10);
      ROOMS.forEach(r => drawRoom(r, cam, d));
      // 房间之间的柱子 + 顶上的木梁
      for (const bx of [98, 240, 320]) {
        G.rect(X(bx) - 2, 0, 4, gy, '#b07a4c');
        G.rect(X(bx) - 2, 0, 1, gy, '#d09a68');
      }
      // 天花板：木板 + 横梁 + 收边
      const ceil = ceilOf(gy);
      G.rect(0, 0, W2, ceil, '#8a5a3c');
      for (let y = 2; y < ceil; y += 5) G.rect(0, y, W2, 1, '#7a4e34');
      for (let x = -(cam % 24); x < W2; x += 24) G.rect(x, 0, 2, ceil, '#6e4630');
      G.rect(0, ceil - 2, W2, 2, '#d09a68');
      G.rect(0, ceil, W2, 1, '#a06a46');
      // 吊灯：玄关一盏小灯笼，餐厅一盏绿色吊灯
      for (const [lx, len, shade] of [[58, 10, '#2b2b3a'], [305, 14, '#2f8a55']]) {
        G.rect(X(lx), ceil, 1, len, '#3a2a1e');
        G.rect(X(lx) - 3, ceil + len, 7, 3, shade);
        G.rect(X(lx) - 1, ceil + len + 3, 3, 1, (flick % 7) ? '#ffd23f' : '#ffb347');
      }

      // ===== 玄关 =====
      G.circle(X(36), gy - 48, 5, '#a06a46');
      G.circle(X(36), gy - 48, 4, '#ffffff');
      G.rect(X(36), gy - 51, 1, 3, '#1b1433');
      G.rect(X(36), gy - 48, 2, 1, '#1b1433');
      G.rect(X(10), gy - 31, 24, 31, '#f3e6c8');
      G.rect(X(12), gy - 29, 20, 29, '#8a4a2c');
      G.rect(X(14), gy - 18, 7, 14, '#7a3e24');
      G.rect(X(23), gy - 18, 7, 14, '#7a3e24');
      G.rect(X(16), gy - 27, 12, 5, '#1a1f4f');
      G.rect(X(16 + (Math.floor(G.t * 3) % 10)), gy - 26, 1, 1, '#ffffff');
      G.rect(X(29), gy - 14, 2, 2, '#ffd23f');
      G.circle(X(22), gy - 19, 4, '#2f9e5e');
      G.circle(X(22), gy - 19, 2, '#8a4a2c');
      G.rect(X(20), gy - 16, 4, 2, '#e23b4b');
      G.rect(X(12), gy, 20, 2, '#a8283a');
      // 衣帽架：顶上挂圣诞帽，钩子上挂着外套
      G.rect(X(48), gy - 41, 2, 41, '#6e4630');
      G.rect(X(44), gy - 2, 10, 2, '#6e4630');
      G.rect(X(46), gy - 45, 6, 3, '#e23b4b');
      G.rect(X(45), gy - 42, 8, 1, '#ffffff');
      G.rect(X(52), gy - 46, 2, 2, '#ffffff');
      G.draw(COAT(), X(37), gy - 41);
      G.rect(X(56), gy - 2, 4, 2, '#5a3d2b');
      G.rect(X(61), gy - 2, 4, 2, '#5a3d2b');

      // 柜子 + 瓶瓶罐罐（和衣柜同一套木色）
      const qx = X(CAB_X), qy = gy - CAB_H;
      G.rect(qx, qy, CAB_W, CAB_H, '#5a3d2b');
      G.rect(qx + 1, qy, CAB_W - 2, CAB_H - 2, '#a06a46');
      G.rect(qx - 1, qy - 1, CAB_W + 2, 3, '#5a3d2b');
      G.rect(qx - 1, qy - 1, CAB_W + 2, 2, '#c08a5a');
      G.rect(qx + 2, qy + 3, CAB_W - 4, 4, '#8a5a3c');
      G.rect(qx + 3, qy + 4, CAB_W - 6, 2, '#b07a4c');
      G.rect(qx + 12, qy + 4, 1, 2, '#ffd23f');
      for (const dx of [2, 13]) {
        G.rect(qx + dx, qy + 8, 10, 6, '#8a5a3c');
        G.rect(qx + dx + 1, qy + 9, 8, 4, '#b07a4c');
      }
      G.rect(qx + 10, qy + 10, 1, 2, '#ffd23f');
      G.rect(qx + 14, qy + 10, 1, 2, '#ffd23f');
      BOTTLES.forEach(([dx, w, h, c, cap], i) => {
        if (i === 0 && S.perfume.on) return;
        G.rect(qx + dx, qy - 1 - h, w, h, c);
        G.rect(qx + dx, qy - 1 - h, 1, h, '#ffffff66');
        G.rect(qx + dx + (w > 2 ? 1 : 0), qy - 2 - h, w > 2 ? w - 2 : 1, 1, cap);
      });

      // ===== 客厅 =====
      drawWindow(X(108), gy - 52, 18, 18, false);
      // 墙顶松枝花环 + 小暖灯
      for (let x = 102; x < 236; x++) {
        const y = ceil + 2 + Math.round(Math.sin((x - 102) / 26.8 * Math.PI) ** 2 * 4);
        G.rect(X(x), y, 1, 3, '#1f6a43');
        if (x % 2) G.rect(X(x), y, 1, 1, '#4fae6c');
        if (x % 5 === 2) G.rect(X(x), y + 3, 1, 1, (x + Math.floor(G.t * 2)) % 3 ? (x % 2 ? '#ffd23f' : '#fff6d0') : '#7a4e34');
      }
      // 沙发：深色描边、靠背、两块坐垫、扶手、抱枕；右扶手上搭着一条格子毯
      const SO = '#4a1420';
      const sofa = [
        [105, gy - 19, 30, 10, '#c22f40'],
        [102, gy - 14, 6, 11, '#a8283a'],
        [132, gy - 14, 6, 11, '#a8283a'],
        [107, gy - 10, 26, 5, '#d23a4c'],
        [107, gy - 5, 26, 3, '#8e2232'],
      ];
      sofa.forEach(([x, y, w, h]) => G.rect(X(x) - 1, y - 1, w + 2, h + 2, SO));
      sofa.forEach(([x, y, w, h, c]) => G.rect(X(x), y, w, h, c));
      G.rect(X(106), gy - 18, 28, 1, '#e05566');
      G.rect(X(120), gy - 18, 1, 8, '#a8283a');
      G.rect(X(120), gy - 10, 1, 5, '#a8283a');
      G.rect(X(108), gy - 10, 24, 1, '#e86070');
      G.rect(X(103), gy - 14, 4, 1, '#c84050');
      G.rect(X(133), gy - 14, 4, 1, '#c84050');
      G.rect(X(104), gy - 2, 2, 2, '#5a3d2b');
      G.rect(X(134), gy - 2, 2, 2, '#5a3d2b');
      G.rect(X(109), gy - 16, 7, 6, SO);
      G.rect(X(110), gy - 15, 5, 4, '#f3e6c8');
      G.rect(X(119), gy - 16, 7, 6, SO);
      G.rect(X(120), gy - 15, 5, 4, '#2f8a55');
      G.rect(X(121), gy - 14, 1, 1, '#ff4d6d');
      G.rect(X(123), gy - 14, 1, 1, '#ff4d6d');
      G.rect(X(122), gy - 13, 1, 1, '#ff4d6d');
      G.rect(X(129), gy - 16, 9, 14, SO);
      G.rect(X(130), gy - 15, 7, 12, '#f3e6c8');
      for (let i = 0; i < 7; i += 3) G.rect(X(130 + i), gy - 15, 1, 12, '#c22f40');
      for (let j = 1; j < 12; j += 3) G.rect(X(130), gy - 15 + j, 7, 1, '#2f8a55');
      G.rect(X(130), gy - 15, 7, 1, '#ffffff');
      for (let x = 130; x < 137; x += 2) G.rect(X(x), gy - 2, 1, 1, '#c22f40');
      // 圆地毯
      for (let dy = -3; dy <= 3; dy++) {
        const hw = Math.round(30 * Math.sqrt(1 - (dy / 3.6) ** 2)), y = gy + 4 + dy;
        G.rect(X(TREE_X + 4) - hw, y, hw * 2, 1, '#8e2232');
        if (Math.abs(dy) < 3) {
          G.rect(X(TREE_X + 4) - hw + 3, y, hw * 2 - 6, 1, '#a8283a');
        }
      }
      // 圣诞树（树下的礼物画在人物前面，见 drawGifts）
      const tr = ART.fancyTree(Math.min(ART.treeH(gy), gy - ceil - 14));
      ART.drawTree(tr, X(TREE_X), gy, { orn: 99, tinsel: 1, lightsT: 99, star: true });
      // 壁炉（加了柴火会变旺）
      const fx = X(198);
      G.rect(fx, gy - 20, 28, 20, '#8a80a8');
      for (let y = gy - 16; y < gy; y += 4) G.rect(fx, y, 28, 1, '#6b5f8a');
      G.rect(fx + 6, gy - 13, 16, 13, '#1b1433');
      for (let i = 0; i < 6; i++) {
        const heat = Math.round(S.fire.heat), h = Math.min(12, 3 + heat * 2 + ((flick + i * 3) % 4));
        const hx = fx + 7 + Math.round(i * 2.4);
        if (heat) G.rect(hx - 1, gy - h - 1, 3, h, '#ff5a36');
        G.rect(hx, gy - h + heat - 1, 2, h - heat, i % 2 ? '#ff9f1c' : '#ffd23f');
      }
      if (S.fire.heat > 0.3) {   // 火旺时映在地板上的暖光
        G.rect(fx + 2, gy, 24, 2, 'rgba(255,190,90,0.35)');
        G.rect(fx + 5, gy + 2, 18, 2, 'rgba(255,190,90,0.2)');
      }
      G.rect(fx + 7, gy - 2, 14, 2, '#5a3d2b');
      G.rect(fx - 2, gy - 23, 32, 3, '#a06a46');
      G.rect(fx - 2, gy - 24, 32, 2, '#2f6e4a');
      for (let x = 0; x < 32; x += 4) G.rect(fx - 1 + x, gy - 23, 1, 1, '#e23b4b');
      for (const cx of [fx + 1, fx + 26]) {
        G.rect(cx, gy - 29, 2, 5, '#fff6d0');
        G.rect(cx, gy - 30, 1, 1, (flick + cx) % 3 ? '#ffd23f' : '#ff9f1c');
      }
      for (const sx of [fx + 4, fx + 17]) {
        G.rect(sx, gy - 21, 6, 2, '#ffffff');
        G.rect(sx + 1, gy - 19, 4, 6, '#e23b4b');
        G.rect(sx + 1, gy - 14, 6, 2, '#e23b4b');
      }
      // 壁炉上方的装饰画：星月夜
      const ax = X(201), ay = gy - 52;
      G.rect(ax - 1, ay - 1, 24, 19, '#b08a64');
      G.rect(ax, ay, 22, 17, '#fdf8ee');
      G.rect(ax, ay, 22, 1, '#ffffff');
      G.rect(ax + 2, ay + 2, 18, 13, '#2b4a8c');
      for (const [x, y, w] of [[2, 4, 5], [5, 5, 6], [10, 4, 4], [12, 6, 5], [4, 8, 7], [9, 9, 6]]) G.rect(ax + x, ay + y, w, 1, '#5b8fd0');
      G.rect(ax + 16, ay + 3, 3, 3, '#ffd23f');
      G.rect(ax + 16, ay + 3, 1, 1, '#fff6d0');
      for (const [x, y] of [[8, 3], [12, 3], [10, 7], [17, 8]]) G.rect(ax + x, ay + y, 1, 1, '#fff3b0');
      G.rect(ax + 2, ay + 11, 18, 4, '#1f3566');
      G.rect(ax + 12, ay + 10, 8, 2, '#1f3566');
      for (const x of [9, 12, 15]) G.rect(ax + x, ay + 13, 1, 1, '#ffd23f');
      G.rect(ax + 4, ay + 6, 2, 9, '#14301f');
      G.rect(ax + 4, ay + 4, 1, 2, '#14301f');
      // 沙发旁坐着的小柴犬（点它：扔球给它捡）
      const jump = S.t - S.wag < 0.6 && Math.floor(S.t * 8) % 2 ? 2 : 0;
      const fe = S.fetch;
      if (fe.dog !== fe.to || fe.dog !== DOG_X) {
        const run = fe.dog !== fe.to, fr = run ? Math.floor(S.t * 10) % 2 : 1;
        G.draw(DOG_RUNNING(fr), X(Math.round(fe.dog) - 11), gy - 11 - (run ? fr : 0), 1, fe.flip);
      } else G.draw(DOG(), X(DOG_X - 9), gy - 15 - jump, 1, fe.flip);

      // ===== 餐厅（240~320） =====
      G.rect(X(244), gy - 58, 44, 14, '#f3e6c8');
      for (const x of [244, 255, 266, 277]) G.rect(X(x), gy - 58, 1, 14, '#c8b48a');
      for (const x of [253, 264, 275, 286]) G.rect(X(x), gy - 52, 1, 2, '#a06a46');
      G.rect(X(244), gy - 45, 44, 1, '#c8b48a');
      G.rect(X(296), gy - 40, 20, 2, '#a06a46');
      for (const [x, c] of [[298, '#e23b4b'], [302, '#ffd23f'], [306, '#2f8a55'], [310, '#5bc0eb']]) G.rect(X(x), gy - 44, 3, 4, c);
      // 料理台 + 烤箱
      G.rect(X(244), gy - 14, 22, 14, '#c08a5a');
      G.rect(X(243), gy - 15, 24, 2, '#e8e0d0');
      G.rect(X(247), gy - 12, 14, 10, '#4a4a5a');
      G.rect(X(249), gy - 10, 10, 5, S.chef.cook && flick % 2 ? '#ffb347' : '#ff9f1c');
      for (const x of [250, 253, 256]) G.rect(X(x), gy - 8, 2, 2, '#8a4a2c');
      G.rect(X(249), gy - 12, 10, 1, '#d0d0d8');
      // 冰箱
      G.rect(X(272), gy - 35, 14, 35, '#1b1433');
      G.rect(X(273), gy - 34, 12, 34, '#e8eef4');
      G.rect(X(273), gy - 22, 12, 1, '#b8c4d0');
      G.rect(X(283), gy - 31, 1, 6, '#b8c4d0');
      G.rect(X(283), gy - 19, 1, 8, '#b8c4d0');
      G.rect(X(275), gy - 31, 6, 5, '#ffffff');
      G.rect(X(275), gy - 31, 6, 1, '#e23b4b');
      G.rect(X(277), gy - 29, 2, 2, '#ff7aa2');
      for (const [x, y, c] of [[276, gy - 18, '#5bc0eb'], [279, gy - 15, '#ffd23f'], [276, gy - 12, '#7bd389']]) G.rect(X(x), y, 2, 2, c);
      // 冰箱门打开：露出亮着灯的里面，门翻到右边
      const fd = S.fridge.door;
      if (fd > 0) {
        const ix = X(FRIDGE_X + 1), iw = Math.round(12 * fd), dw = Math.round(6 * fd);
        G.rect(ix, gy - 34, iw, 33, '#fffbe0');
        for (const y of [26, 18, 10]) G.rect(ix, gy - y, iw, 1, '#b8c4d0');
        if (fd === 1) {
          G.rect(ix + 1, gy - 31, 3, 5, '#6fcf3f'); G.rect(ix + 6, gy - 30, 4, 4, '#ff9f1c');
          G.rect(ix + 2, gy - 22, 3, 4, '#ffffff'); G.rect(ix + 2, gy - 22, 3, 1, '#5bc0eb'); G.rect(ix + 7, gy - 21, 4, 3, '#e23b4b');
          G.rect(ix + 1, gy - 5, 4, 4, '#b388ff'); G.rect(ix + 7, gy - 6, 4, 5, '#7bd389');
        }
        G.rect(X(FRIDGE_X + 14), gy - 35, dw, 35, '#1b1433');
        if (dw > 2) G.rect(X(FRIDGE_X + 14), gy - 34, dw - 1, 33, '#d0dae6');
      }
      // 餐桌 + 两把椅子 + 两杯绿色果汁（插着吸管）
      for (const [sx, back] of [[290, 290], [314, 318]]) {
        G.rect(X(back), gy - 18, 1, 11, '#a06a46');
        G.rect(X(sx), gy - 9, 5, 2, '#c08a5a');
        G.rect(X(sx), gy - 7, 1, 7, '#8a5a3c');
        G.rect(X(sx + 4), gy - 7, 1, 7, '#8a5a3c');
      }
      G.rect(X(296), gy - 12, 18, 2, '#a06a46');
      G.rect(X(296), gy - 12, 18, 1, '#c08a5a');
      G.rect(X(297), gy - 10, 1, 10, '#8a5a3c');
      G.rect(X(312), gy - 10, 1, 10, '#8a5a3c');
      for (const x of [299, 307]) {
        G.rect(X(x), gy - 18, 5, 6, '#2e7d3a');       // 杯子描边
        G.rect(X(x + 1), gy - 18, 3, 5, '#6fcf3f');   // 绿色果汁
        G.rect(X(x + 1), gy - 18, 3, 1, '#c8f59a');   // 液面
        G.rect(X(x + 1), gy - 16, 1, 2, '#b4ec7d');   // 高光
        G.rect(X(x + 3), gy - 20, 1, 2, '#e23b4b');   // 吸管
        G.rect(X(x + 4), gy - 21, 1, 1, '#e23b4b');
      }

      // ===== 卧室（320~464） =====
      drawWindow(X(326), gy - 53, 20, 20, true);
      if (S.t - S.shoot < 0.8) {
        const p = (S.t - S.shoot) / 0.8;
        G.rect(X(328 + Math.round(p * 14)), gy - 50 + Math.round(p * 8), 2, 1, '#ffffff');
      }
      G.rect(X(322), ceil + 4, 138, 1, '#c8a0a0');
      FAIRY.forEach((x, i) => G.rect(X(x), ceil + 5 + (i % 2), 1, 1, (i + Math.floor(G.t * 2)) % 3 ? '#ffd23f' : '#fff6d0'));
      // 矮柜 + 唱片机（放歌时唱片转、冒音符）
      G.rect(X(323), gy - 12, 15, 12, '#a06a46');
      G.rect(X(323), gy - 12, 15, 1, '#c08a5a');
      G.rect(X(325), gy - 7, 11, 1, '#8a5a3c');
      G.rect(X(324), gy - 17, 13, 5, '#3a2a2a');
      G.rect(X(325), gy - 18, 8, 1, '#1b1433');
      G.rect(X(328 + (A.bgmOn ? Math.floor(G.t * 8) % 3 : 0)), gy - 18, 1, 1, '#e23b4b');
      G.rect(X(334), gy - 19, 1, 2, '#d0d0d8');
      // 电视柜 + 电视（屏幕里一直在掉小方块）+ 游戏机 + 手柄
      G.rect(X(344), gy - 9, 22, 9, '#a06a46');
      G.rect(X(344), gy - 9, 22, 1, '#c08a5a');
      G.rect(X(355), gy - 7, 1, 7, '#8a5a3c');
      G.rect(X(350), gy - 10, 10, 1, '#3a2a2a');
      G.rect(X(345), gy - 27, 20, 17, '#1b1433');
      G.rect(X(346), gy - 26, 18, 14, '#141432');
      const tvc = ['#e23b4b', '#ffd23f', '#2f9e5e', '#5bc0eb', '#b388ff'];
      for (let i = 0; i < 9; i++) G.rect(X(346 + i * 2), gy - 14, 2, 2, tvc[i % 5]);
      for (let i = 0; i < 5; i++) G.rect(X(348 + i * 2), gy - 16, 2, 2, tvc[(i + 2) % 5]);
      const fy = Math.floor(G.t * 4) % 6, fc = tvc[Math.floor(G.t * 4 / 6) % 5];
      G.rect(X(354), gy - 26 + fy * 2, 4, 2, fc);
      G.rect(X(356), gy - 24 + fy * 2, 2, 2, fc);
      G.rect(X(346), gy - 26, 18, 1, '#2a2a5a');
      G.rect(X(347), gy - 6, 6, 3, '#e8e8f0');
      G.rect(X(348), gy - 5, 1, 1, '#e23b4b');
      G.rect(X(351), gy - 5, 1, 1, '#5bc0eb');
      G.rect(X(358), gy - 4, 5, 2, '#5a5a6a');
      G.rect(X(353), gy - 5, 5, 1, '#3a3a4a');
      // 床（两个枕头）
      G.rect(X(405), gy - 20, 4, 20, '#a06a46');
      G.rect(X(372), gy - 20, 3, 20, '#a06a46');
      G.rect(X(374), gy - 11, 32, 6, '#f3e6c8');
      G.rect(X(374), gy - 13, 22, 8, '#e88aa0');
      for (let x = 375; x < 396; x += 4) G.rect(X(x), gy - 12, 2, 1, '#ffffff');
      G.rect(X(395), gy - 14, 9, 3, '#ffffff');
      G.rect(X(396), gy - 16, 8, 2, '#f3e6c8');
      G.rect(X(374), gy - 5, 32, 2, '#a06a46');
      // 床头柜 + 台灯
      G.rect(X(410), gy - 10, 12, 10, '#a06a46');
      G.rect(X(410), gy - 10, 12, 1, '#c08a5a');
      G.rect(X(415), gy - 18, 2, 8, '#6e4630');
      G.rect(X(411), gy - 26, 10, 8, S.lampOff ? '#c8b48a' : '#ffd27a');
      G.rect(X(411), gy - 26, 10, 1, S.lampOff ? '#a8946a' : '#fff6d0');
    }

    function drawWardrobe(cam, gy) {
      const x = WARD_X - cam, y = gy - WARD_H, p = S.ward.door, half = WARD_W / 2 - 2;
      G.rect(x - 1, y - 3, WARD_W + 2, 4, '#5a3d2b');
      G.rect(x, y - 2, WARD_W, 2, '#c08a5a');
      G.rect(x, y, WARD_W, WARD_H, '#5a3d2b');
      G.rect(x + 1, y + 1, WARD_W - 2, WARD_H - 3, '#8a5a3c');
      // 柜子里：暗色背板、挂衣杆、没掉出来的衣服
      G.rect(x + 2, y + 2, WARD_W - 4, WARD_H - 6, '#2e1c14');
      if (p > 0) {
        G.rect(x + 2, y + 5, WARD_W - 4, 1, '#d0d0d8');
        S.clothes.forEach((c, i) => {
          if (c.st !== 'in') return;
          const hx = x + 3 + i * 5;
          G.rect(hx, y + 6, 3, 1, '#9aa5b8');
          G.rect(hx, y + 7, 4, 14 + (i % 2) * 3, c.o.c);
          G.rect(hx, y + 7, 1, 14 + (i % 2) * 3, c.o.d);
        });
      }
      // 两扇门：关着时盖住柜子，打开时翻到两边
      const inW = Math.round(half * (1 - p)), outW = Math.round(7 * p), dh = WARD_H - 6;
      for (const side of [0, 1]) {
        if (inW > 0) {
          const dx = side ? x + WARD_W - 2 - inW : x + 2;
          G.rect(dx, y + 2, inW, dh, '#a06a46');
          G.rect(dx, y + 2, inW, 1, '#c08a5a');
          if (inW > 6) {
            G.rect(dx + 2, y + 5, inW - 4, 13, '#8a5a3c');
            G.rect(dx + 3, y + 6, inW - 5, 12, '#b07a4c');
            G.rect(dx + 2, y + 21, inW - 4, 15, '#8a5a3c');
            G.rect(dx + 3, y + 22, inW - 5, 14, '#b07a4c');
          }
          G.rect(side ? dx : dx + inW - 1, y + 2, 1, dh, '#6e4630');
          if (inW > 3) G.rect(side ? dx + 1 : dx + inW - 2, y + 18, 1, 4, '#ffd23f');
        }
        if (outW > 0) {
          const dx = side ? x + WARD_W : x - outW;
          G.rect(dx, y + 1, outW, WARD_H - 2, '#5a3d2b');
          if (outW > 2) G.rect(dx + 1, y + 2, outW - 2, WARD_H - 4, '#b07a4c');
        }
      }
    }
    // 散落在地上 / 飞在空中的衣服
    function drawClothes(cam, gy) {
      for (const c of S.clothes) {
        let x, y;
        if (c.st === 'floor') { x = c.o.x; y = c.o.y; }
        else if (c.st === 'fly') {
          x = c.x0 + (c.x1 - c.x0) * c.p;
          y = c.y0 + (c.y1 - c.y0) * c.p - Math.sin(c.p * Math.PI) * 10;
        } else continue;
        G.draw(c.spr, Math.round(x - c.spr.width / 2) - cam, Math.round(gy + y));
      }
    }

    // 扔给小狗的球（原分辨率）
    function drawBall(cam, gy, boyY) {
      const f = S.fetch;
      let x, y;   // 世界坐标
      if (!f.ball) return;
      if (f.ball === 'hand') { x = S.boy.x - 7; y = gy - 8 + boyY / 2; }
      else if (f.ball === 'fly') {
        const p = Math.min(1, (S.t - f.t0) / 0.6), q = G.clamp((S.t - f.t0 - 0.6) / 0.3, 0, 1);
        x = S.boy.x - 7 + (BALL_X + 6 - S.boy.x + 7) * p - 6 * q;
        y = gy - 8 + 9 * p - Math.sin(p * Math.PI) * 26 - Math.sin(q * Math.PI) * 6;   // 一大一小两下弹跳
      } else if (f.ball === 'ground') { x = BALL_X; y = gy + 1; }
      else if (f.ball === 'mouth') { x = f.dog + (f.flip ? 10 : -10); y = gy - 4; }
      else { x = DOG_X + 11; y = gy + 2; }
      const sx = Math.round((x - cam) * 2), sy = Math.round(y * 2);
      G.circle(sx, sy, 4, '#3a4a14');
      G.circle(sx, sy, 3, '#c8e83c');
      G.rect(sx - 2, sy - 2, 2, 1, '#f4ffb0');
      G.rect(sx - 2, sy + 1, 4, 1, '#ffffff');
    }

    // 壁炉右边的柴堆 + 正在飞进火里的柴（画在原分辨率上，描边只有 1 像素）
    function drawLogs(cam, gy) {
      [[227, 3], [232, 3], [229.5, -1]].slice(0, S.fire.pile).forEach(([x, y]) => {
        const sx = (x - cam) * 2, sy = (gy + y) * 2 - 1;
        G.box(sx, sy, 11, 9, '#d8a878', '#5a3826');
        G.rect(sx + 1, sy + 1, 9, 1, '#ecc49a');
        G.rect(sx + 3, sy + 3, 5, 3, '#b07a4c');
        G.rect(sx + 4, sy + 4, 3, 1, '#d8a878');
      });
      if (S.fire.fly >= 0) {
        const p = S.fire.fly, x = (FIRE_STAND - 5 + (FIRE_X - FIRE_STAND + 5) * p - cam) * 2, y = (gy - 6 + 2 * p - Math.sin(p * Math.PI) * 8) * 2;
        const w = Math.floor(p * 4) % 2 ? 7 : 16, h = 23 - w;   // 一横一竖地翻滚
        G.box(x - w / 2, y - h / 2, w, h, '#b07a4c', '#5a3826');
      }
    }

    // 树下的礼物：放在地毯前面、画在人物之上，他走过去时不会把礼物挡住
    const GIFTS = [[-15, 9, 7, '#5bc0eb', '#ffffff'], [-6, 11, 9, '#e23b4b', '#ffd23f'], [6, 9, 6, '#b388ff', '#ffffff']];
    function drawGifts(cam, gy) {
      const c = G.ctx;
      c.save();
      c.scale(2, 2);   // 和场景一样按半分辨率的像素来画
      GIFTS.forEach(([gx, gw, gh, c1, c2]) => {
        const x = TREE_X + gx - cam, y = gy + 5 - gh;
        G.rect(x - 1, y - 1, gw + 2, gh + 1, '#1b1433');
        G.rect(x, y, gw, gh, c1);
        G.rect(x, y, gw, 1, '#ffffff');
        G.rect(x + (gw >> 1), y, 1, gh, c2);
        G.rect(x, y + (gh >> 1), gw, 1, c2);
        G.rect(x + (gw >> 1) - 2, y - 2, 2, 2, c2);
        G.rect(x + (gw >> 1) + 1, y - 2, 2, 2, c2);
      });
      c.restore();
    }

    // ---------- 角色、气泡、按钮、对话框（原分辨率） ----------
    // ang：以脚底为支点的倾斜角度（亲亲时两人往中间靠）
    function drawAvatar(img, sx, ground, flip, dy, walk, ang = 0) {
      if (img.complete === false || img.naturalWidth === 0) return;
      const bob = walk ? -(Math.floor(S.t * 4) % 2) : 0;
      if (!ang) { G.draw(img, Math.round(sx) - 16, ground - 41 + bob + dy, 1, flip); return; }
      const c = G.ctx;
      c.save();
      c.translate(Math.round(sx), ground + dy);
      c.rotate(ang);
      if (flip) c.scale(-1, 1);
      c.drawImage(img, -16, -41);
      c.restore();
    }

    // 围裙：和人物图一样大（32x41），直接叠在人物身上
    let apronCv = null, chefCv = null;
    function apronImg() {
      if (apronCv) return apronCv;
      apronCv = G.makeCanvas(32, 41);
      const x = apronCv.getContext('2d');
      x.translate(0, 1);
      const R = (a, b, w, h, c) => G.rect(a, b, w, h, c, x);
      R(13, 27, 1, 1, '#d9487a'); R(18, 27, 1, 1, '#d9487a');   // 挂脖带
      R(12, 28, 8, 4, '#8e2750'); R(13, 28, 6, 3, '#ff8fb3');   // 上半片
      R(11, 32, 10, 5, '#8e2750'); R(12, 32, 8, 5, '#ff8fb3');  // 下摆
      R(11, 31, 10, 1, '#d9487a');                              // 腰带
      for (let i = 12; i < 20; i += 2) { R(i, 37, 1, 1, '#ffffff'); R(i + 1, 36, 1, 1, '#ffffff'); }
      R(14, 33, 1, 1, '#ffffff'); R(17, 33, 1, 1, '#ffffff');   // 小爱心
      R(14, 34, 4, 1, '#ffffff'); R(15, 35, 2, 1, '#ffffff');
      return apronCv;
    }
    // 颠勺时的他：穿着围裙，右边垂着的手臂擦掉（另外画一只端锅的手臂）
    function chefImg() {
      if (chefCv) return chefCv;
      chefCv = G.makeCanvas(32, 41);
      const x = chefCv.getContext('2d');
      x.drawImage(P.boy, 0, 0);
      x.clearRect(21, 27, 8, 8);
      G.rect(20, 30, 1, 2, K, x);
      x.drawImage(apronImg(), 0, 0);
      return chefCv;
    }
    // 画画时的他：靠近画板的那只手臂擦掉（另外画一只拿画笔的手臂）
    let artistCv = null;
    function artistImg() {
      if (artistCv) return artistCv;
      artistCv = G.makeCanvas(32, 41);
      const x = artistCv.getContext('2d');
      x.drawImage(P.boy, 0, 0);
      x.clearRect(21, 27, 8, 8);
      G.rect(20, 30, 1, 2, K, x);
      return artistCv;
    }
    function drawMasterpiece(x, y, prog) {
      G.rect(x - 1, y - 1, ART_W + 2, ART_H + 2, '#5a3826');
      G.rect(x, y, ART_W, ART_H, '#fffaf0');
      MASTERPIECE.slice(0, Math.floor(MASTERPIECE.length * prog)).forEach(([rx, ry, w, h, c]) => G.rect(x + rx, y + ry, w, h, c));
    }
    function drawEasel(cam, feet) {
      const cx = (EASEL_X - cam) * 2;
      for (let i = 0; i < 13; i++) {   // 两条斜着的架腿
        G.rect(cx - 7 - Math.round(i / 3), feet - 13 + i, 2, 1, '#8a5a3c');
        G.rect(cx + 5 + Math.round(i / 3), feet - 13 + i, 2, 1, '#8a5a3c');
      }
      G.rect(cx - 1, feet - 40, 2, 6, '#8a5a3c');
      G.rect(cx - 15, feet - 14, 30, 2, '#a06a46');
      drawMasterpiece(cx - ART_W / 2, feet - 34, S.paint.prog);
    }
    const K = '#161422', B = '#7592ab', B2 = '#607a95', B3 = '#4a627b', SK = '#ffe2cc', SS = '#ffb89a';   // 描边、毛衣三档蓝、皮肤两档
    const ARM_UP = [[26, 6, [K, K]], [27, 5, [K, SS, SK, K]], [28, 5, [B2, B3, SK, K]], [29, 4, [B2, B, B, K]], [30, 4, [B, B, K]], [31, 5, [K]]];
    // 拿画笔的手臂：从肩膀往旁边伸出去（在脸的下方），手不动，画笔在画布上来回涂
    const ARM_OUT = [[27, 7, [K, K]], [28, 5, [K, K, SK, SK, K]], [29, 4, [B2, B, B, SS, K]], [30, 4, [B, B2, B3, K]], [31, 4, [K, K, K]]];
    function drawBrush(cx, y0, flip) {
      const R = (x, y, w, h, c) => G.rect(flip ? cx - x - w : cx + x, y0 + y, w, h, c);
      const tx = 15 + Math.round(Math.sin(S.t * 5) * 2), ty = 22 + Math.round(Math.sin(S.t * 8) * 4);
      for (let k = 0; k <= 8; k++) R(8 + Math.round((tx - 8) * k / 8), 28 + Math.round((ty - 28) * k / 8), 1, 1, '#6e4630');
      R(tx, ty - 1, 3, 3, ['#e23b4b', '#ffd23f', '#4a78c8', '#6fcf3f'][Math.floor(S.t * 1.5) % 4]);
      ARM_OUT.forEach(([y, x, cols]) => cols.forEach((c, n) => R(x + n, y, 1, 1, c)));
    }
    // 举着香水瓶的手臂（在脸旁边），x0/y0 为人物图左上角
    function drawPerfume(cx, y0, flip) {
      const d = flip ? -1 : 1, R = (x, y, w, h, c) => G.rect(d > 0 ? cx + x : cx - x - w, y0 + y, w, h, c);
      // 原图垂着的手臂上下翻转过来：袖子从肩膀斜着往上，手停在脸颊旁边
      ARM_UP.forEach(([y, x, cols]) => cols.forEach((c, k) => R(x + k, y, 1, 1, c)));
      const press = S.t - S.perfume.at < 0.15 ? 1 : 0;           // 按下喷头
      R(7, 20, 6, 7, '#8a7a68'); R(8, 21, 4, 5, '#fff6e4'); R(8, 23, 4, 3, '#f3e0c0'); R(8, 21, 1, 4, '#ffffff');
      R(8, 17 + press, 3, 3 - press, '#b09a7c'); R(6, 17 + press, 2, 1, '#b09a7c');
      R(7, 26, 2, 1, SK);                                 // 握着瓶子的手指
      // 喷出来的香雾：从喷头往脸的方向散开，画在人物上面
      const age = (S.t - S.perfume.at) / 0.6;
      if (age >= 0 && age < 1) {
        for (let i = 0; i < 18; i++) {
          if (age > 0.6 && (i + Math.floor(S.t * 20)) % 2) continue;
          const reach = (8 + (i * 7) % 22) * Math.sqrt(age), ang = ((i * 5) % 18 - 9) * 0.11;
          R(5 - Math.round(reach * Math.cos(ang)), 17 + Math.round(reach * Math.sin(ang)) - Math.round(age * 4), i % 3 ? 2 : 3, i % 3 ? 2 : 3, ['#ffffff', '#ffb3cc', '#b8e4ff'][i % 3]);
        }
      }
    }
    const FOOD = ['#ffd23f', '#e23b4b', '#6fcf3f', '#fff6d0', '#ff9f1c', '#6fcf3f', '#fff6d0'];
    function drawPan(x0, y0) {
      const ch = S.chef, p = (S.t - ch.toss) / TOSS, air = p >= 0 && p < 0.65 ? p / 0.65 : -1;
      // 手臂带着锅：起手往上一扬，接住时往下一沉
      const dy = air >= 0 && air < 0.3 ? -3 : p >= 0.65 && p < 0.8 ? 2 : Math.floor(S.t * 6) % 2;
      const y = y0 + 30 + dy, px = x0 + 31;
      G.rect(x0 + 20, y - 1, 6, 4, '#1a1929');
      G.rect(x0 + 20, y, 5, 2, B);
      G.rect(x0 + 25, y - 1, 3, 4, '#1a1929');
      G.rect(x0 + 25, y, 2, 2, SK);
      G.rect(x0 + 28, y, 5, 1, '#6e4630');          // 锅柄
      // 大力颠勺时锅里蹿起的火
      if (ch.big && air >= 0) {
        for (let i = 0; i < 8; i++) {
          const h = Math.round((6 + ((Math.floor(S.t * 14) + i * 5) % 9)) * Math.sin(air * Math.PI));
          G.rect(px + 2 + i * 2, y - h, 2, h, i % 2 ? '#ff9f1c' : '#ff5a36');
          G.rect(px + 2 + i * 2, y - (h >> 1), 2, h >> 1, '#ffd23f');
        }
      }
      // 锅里的菜
      FOOD.forEach((c, i) => {
        let fx = px + 3 + i * 2, fy = y - 1 - (i % 2);
        if (air >= 0) {
          const k = Math.sin(air * Math.PI);
          fy = y0 + 29 - Math.round(k * ((ch.big ? 30 : 17) + (i * 5) % 9));
          fx += Math.round(Math.sin(air * Math.PI * 2) * (i % 2 ? 3 : -2));
        }
        if (fy < y - 8) G.rect(fx - 1, fy - 1, 5, 5, '#1b1433');   // 描边，飞起来时看得清
        G.rect(fx, fy, 3, 3, c);
      });
      G.rect(px, y, 20, 1, '#8a8a9a');              // 锅沿
      G.rect(px + 1, y + 1, 18, 2, '#3a3a4a');
      G.rect(px + 3, y + 3, 14, 1, '#1a1929');
      // 热气
      for (let i = 0; i < 3; i++) {
        const q = (S.t * 0.7 + i / 3) % 1;
        if (q < 0.8) G.rect(px + 5 + i * 5 + Math.round(Math.sin(q * 7 + i) * 2), y - 6 - Math.round(q * 18), 2, 2, 'rgba(255,255,255,0.7)');
      }
    }

    // think：思考气泡（云朵形状，尾巴是两个小圆点）
    function drawBubble(text, sx, headY, think) {
      const lines = wrap(text, 104);
      const w = Math.max(...lines.map(l => G.textWidth(l))) + 10, h = lines.length * 14 + 6;
      const px = Math.round(sx), bx = G.clamp(px - Math.round(w / 2), 2, G.W - w - 2), by = Math.round(headY) - h - (think ? 12 : 6);
      if (think) {
        // 先画一圈深色圆包，再画一圈小一号的白色圆包，拼成云朵
        for (const [grow, col] of [[1, '#1b1433'], [0, '#ffffff']]) {
          for (let x = bx + 2; x <= bx + w - 2; x += 8) { G.circle(x, by + 3, 4 + grow, col); G.circle(x, by + h - 3, 4 + grow, col); }
          G.circle(bx + w - 2, by + 3, 4 + grow, col); G.circle(bx + w - 2, by + h - 3, 4 + grow, col);
          G.circle(bx, by + (h >> 1), 4 + grow, col); G.circle(bx + w, by + (h >> 1), 4 + grow, col);
        }
        G.rect(bx, by + 2, w, h - 4, '#ffffff');
        G.box(px + 4, by + h + 4, 6, 5, '#ffffff', '#1b1433');
        G.box(px + 1, by + h + 9, 4, 4, '#ffffff', '#1b1433');
        lines.forEach((ln, i) => G.text(ln, bx + 5, by + 6 + i * 14, { color: '#1b1433' }));
        return;
      }
      G.box(bx, by, w, h, '#ffffff', '#1b1433');
      G.rect(px - 1, by + h - 1, 2, 1, '#ffffff');
      G.rect(px - 2, by + h, 1, 1, '#1b1433');
      G.rect(px - 1, by + h, 2, 1, '#ffffff');
      G.rect(px + 1, by + h, 1, 1, '#1b1433');
      G.rect(px - 1, by + h + 1, 2, 1, '#1b1433');
      lines.forEach((ln, i) => G.text(ln, bx + 5, by + 6 + i * 14, { color: '#1b1433' }));
    }

    function arrowBtn(x, y, dir, pressed) {
      const off = pressed ? 2 : 0, col = pressed ? '#1b1433' : '#ffffff';
      G.box(x, y + 3, BTN, BTN, '#120d24', '#0b0b1a');
      G.box(x, y + off, BTN, BTN, pressed ? '#ffd23f' : '#2e2366', '#0b0b1a');
      G.rect(x + 2, y + off + 1, BTN - 4, 1, pressed ? '#ffffff' : '#4b3a8c');
      const cx = x + BTN / 2, cy = y + off + BTN / 2;
      for (let i = 0; i < 8; i++) {
        const h = 2 + i * 2, xx = dir < 0 ? cx - 7 + i : cx + 6 - i;
        G.rect(xx, cy - h / 2, 1, h, col);
      }
      G.rect(dir < 0 ? cx + 1 : cx - 8, cy - 3, 7, 6, col);
    }
    const btnRects = () => ({ L: [8, G.H - BTN - 11], R: [G.W - BTN - 8, G.H - BTN - 11] });

    function drawDialog() {
      const dg = S.dialog;
      if (!dg) return;
      const w = Math.min(G.W, 260) - 8, h = dg.lines.length * 14 + 14, x = Math.round((G.W - w) / 2), y = 22;
      G.box(x, y, w, h, '#1b1433', '#ffffff');
      let n = Math.floor(dg.age * 24);
      dg.lines.forEach((ln, i) => {
        const shown = Array.from(ln).slice(0, Math.max(0, n)).join('');
        n -= Array.from(ln).length;
        G.text(shown, x + 8, y + 10 + i * 14, { color: '#ffffff' });
      });
      if (n >= 0 && Math.floor(G.t * 3) % 2) {
        const tx = x + w - 12, ty = y + h - 8;
        G.rect(tx, ty, 5, 1, '#ffd23f');
        G.rect(tx + 1, ty + 1, 3, 1, '#ffd23f');
        G.rect(tx + 2, ty + 2, 1, 1, '#ffd23f');
      }
    }
    const dialogDone = () => S.dialog && Math.floor(S.dialog.age * 24) >= S.dialog.lines.join('').length;

    later(0.6, () => dialog(TEXT.welcome));

    const scene = {
      update(dt) {
        S.t += dt;
        const { gy } = dims(), b = S.boy;
        S.timers = S.timers.filter(tm => (tm.at <= S.t ? (tm.fn(), false) : true));

        // ---- 他的移动：按住箭头 > 自动走向目标 ----
        const holds = Object.values(S.hold);
        const dir = holds.includes('L') ? -1 : holds.includes('R') ? 1 : 0;
        const x0 = b.x;
        if (S.task) stepTask(dt);
        else if (S.lock > 0) S.lock -= dt;
        else if (dir) {
          b.target = null; b.pending = null;
          b.x += dir * SPEED * dt;
          b.flip = dir < 0;
        } else if (b.target !== null) {
          const dx = b.target - b.x;
          if (Math.abs(dx) <= 1) {
            b.x = b.target;
            const it = b.pending;
            b.target = null; b.pending = null;
            if (it) { it.act(); discover(it.id); }
          } else {
            b.x += Math.sign(dx) * Math.min(Math.abs(dx), SPEED * dt);
            b.flip = dx < 0;
          }
        }
        b.x = G.clamp(b.x, 8, WORLD - 8);
        b.walking = Math.abs(b.x - x0) > 0.01;
        if (b.walking && (b.stepT -= dt) <= 0) { b.stepT = 0.3; A.play('step'); }

        // ---- 走到她身边：随机互动 ----
        const dist = Math.abs(b.x - GIRL_X);
        if (dist < 14 && !S.near && S.lock <= 0) { S.near = true; girlInteract(); }
        if (dist > 26) S.near = false;

        // ---- 小狗跑动、镜头平移 ----
        const fe = S.fetch;
        if (fe.dog !== fe.to) {
          const dx = fe.to - fe.dog;
          fe.dog = Math.abs(dx) <= 62 * dt ? fe.to : fe.dog + Math.sign(dx) * 62 * dt;
        }
        if (S.focusTo !== null) S.focus += (S.focusTo - S.focus) * Math.min(1, dt * 5);
        // ---- 冰箱门和螃蟹 ----
        const fg = S.fridge;
        fg.door = G.clamp(fg.door + (fg.open ? dt : -dt) * 5, 0, 1);
        fg.k = G.clamp(fg.k + (fg.out ? dt : -dt) * 3, 0, 1);
        // ---- 壁炉：柴飞进去；过一会儿火慢慢变小，柴堆补满 ----
        const fr = S.fire;
        if (fr.fly >= 0) fr.fly = Math.min(1, fr.fly + dt / 0.4);
        if (S.t > fr.until && fr.heat > 0) {
          fr.heat = Math.max(0, fr.heat - dt * 0.8);
          if (!fr.heat) fr.pile = 3;
        }
        // ---- 衣柜门和飞着的衣服 ----
        S.ward.door = G.clamp(S.ward.door + (S.ward.open ? dt : -dt) * 4, 0, 1);
        for (const c of S.clothes) {
          if (c.st === 'fly' && (c.p += dt / c.dur) >= 1) { c.st = c.next; A.play('step'); }
        }

        for (const p of S.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
        S.parts = S.parts.filter(p => p.life > 0);
        for (const f of S.floats) { f.y -= 12 * dt; f.life -= dt; }
        S.floats = S.floats.filter(f => f.life > 0);
        for (const k in S.bubbles) if ((S.bubbles[k].life -= dt) <= 0) delete S.bubbles[k];
        if (S.dialog) S.dialog.age += dt;
        if (A.bgmOn && Math.random() < dt * 1.5) {
          part({ spr: G.SPR.noteS, x: 330 + G.rand(-3, 3), y: gy - 20, vy: -14, vx: G.rand(-4, 4), life: 1.4 });
        }
      },

      draw(ctx) {
        const d = dims(), { gy } = d, cam = camOf(), b = S.boy;
        if (!wb || wb.width !== d.W2 || wb.height !== d.H2) wb = G.makeCanvas(d.W2, d.H2);
        const main = G.ctx;
        G.ctx = wb.getContext('2d');
        G.ctx.imageSmoothingEnabled = false;
        drawWorld(cam, d);
        drawWardrobe(cam, gy);
        drawClothes(cam, gy);
        // 亲亲时从天花板垂下来的槲寄生
        const mt = S.t - S.mistle;
        if (mt < 2.6) {
          const mx = Math.round((b.x + GIRL_X) / 2) - cam, k = Math.min(1, mt / 0.5, (2.6 - mt) / 0.4);
          const ceil = ceilOf(gy), my = ceil + Math.round((gy - 28 - ceil) * k);
          G.rect(mx, ceil, 1, my - ceil, '#d8b04a');
          G.rect(mx - 2, my - 2, 2, 2, '#e23b4b');
          G.rect(mx + 1, my - 2, 2, 2, '#e23b4b');
          G.rect(mx - 5, my, 5, 2, '#2f9e5e');
          G.rect(mx + 1, my, 5, 2, '#2f9e5e');
          G.rect(mx - 1, my + 1, 1, 1, '#ffffff');
          G.rect(mx + 1, my + 2, 1, 1, '#ffffff');
        }
        for (const p of S.parts) {
          if (p.life < 0.2 && Math.floor(G.t * 20) % 2) continue;
          if (p.spr) G.draw(p.spr, p.x - cam - 2, p.y - 2);
          else G.rect(p.x - cam, p.y, p.s, p.s, p.c);
        }
        G.ctx = main;
        ctx.drawImage(wb, 0, 0, d.W2 * 2, d.H2 * 2);

        const feet = (gy + FEET) * 2, bx = Math.round(b.x);
        const kt = S.t - S.kiss;
        const lean = kt < 0.5 ? 0 : kt < 0.8 ? (kt - 0.5) / 0.3 : kt < 1.9 ? 1 : kt < 2.2 ? (2.2 - kt) / 0.3 : 0;
        drawLogs(cam, gy);
        drawAvatar(P.girl, (GIRL_X - cam) * 2 - Math.round(lean * 4), feet, b.x > GIRL_X, hopY('girl') - Math.round(lean * 2), false, -0.12 * lean);
        const painting = S.paint.mode === 'easel' && S.paint.prog > 0 && S.paint.prog < 1 && P.boy.complete && P.boy.naturalWidth;
        if (S.paint.mode === 'easel') drawEasel(cam, feet);
        const ch = S.chef, dressed = ch.apron === 'on' && P.boy.complete && P.boy.naturalWidth;
        const spraying = S.perfume.on && P.boy.complete && P.boy.naturalWidth;
        drawAvatar(painting || spraying ? artistImg() : ch.cook && dressed ? chefImg() : P.boy, (bx - cam) * 2 + Math.round(lean * 4), feet, b.flip, hopY('boy'), b.walking, 0.12 * lean);
        if (ch.apron) {
          const ax = (bx - cam) * 2 - 16, ay = feet - 41 + hopY('boy');
          const k = ch.apron === 'up' ? 0 : ch.apron === 'drop' ? G.clamp((S.t - ch.t0) / 0.3, 0, 1) : 1;
          if (!ch.cook) G.draw(apronImg(), ax, ay - Math.round(38 * (1 - k)), 1, b.flip);
          else if (dressed) drawPan(ax, ay);
        }
        if (painting) drawBrush((bx - cam) * 2, feet - 41 + hopY('boy'), b.flip);
        if (spraying) drawPerfume((bx - cam) * 2, feet - 41 + hopY('boy'), b.flip);
        // 把大作举过头顶
        const artUp = S.paint.mode === 'hold';
        if (artUp) drawMasterpiece((bx - cam) * 2 - 13, feet - 39 - ART_H + hopY('boy'), 1);
        // 螃蟹：在冰箱隔层上 ↔ 捧在胸前
        if (S.fridge.door === 1) {
          const k = S.fridge.k, hx = (bx - cam) * 2 + (b.flip ? -3 : 3), hy = feet - 18 + hopY('boy');
          const ix = (FRIDGE_X + 7 - cam) * 2, iy = (gy - 10) * 2 - 11;
          const cx = ix + (hx - ix) * k, cy = iy + (hy - iy) * k - Math.sin(k * Math.PI) * 10;
          G.draw(crabImg(Math.floor(S.t * 4) % 2), cx - 7, cy);
        }
        drawBall(cam, gy, hopY('boy'));
        // 手里的柴
        if (S.fire.hold) {
          const x = (bx - cam) * 2 + (b.flip ? -14 : -2), y = feet - 17 + hopY('boy');
          G.box(x, y, 16, 7, '#b07a4c', '#5a3826');
          G.rect(x + 2, y + 2, 9, 1, '#8a5a3c');
          G.rect(x + 12, y + 1, 3, 5, '#d8a878');
        }
        // 抱在怀里的一摞衣服
        S.ward.carried.forEach((c, i) => {
          const w = 18, x = (bx - cam) * 2 + (b.flip ? -9 : 9) - w / 2 + (i % 2), y = feet - 18 - i * 6 + hopY('boy');
          G.box(x, y, w, 7, c.o.c, '#1b1433');
          G.rect(x + 2, y + 2, w - 6, 1, c.o.d);
        });
        drawGifts(cam, gy);

        // 关灯后的卧室：变暗，只剩小星星灯亮着
        if (S.lampOff) {
          const x0 = (320 - cam) * 2, x1 = (WORLD - cam) * 2;
          if (x1 > 0 && x0 < G.W) {
            ctx.fillStyle = 'rgba(20,16,50,0.6)';
            ctx.fillRect(Math.max(0, x0), 0, Math.min(G.W, x1) - Math.max(0, x0), G.H);
            FAIRY.forEach((x, i) => {
              const sx = (x - cam) * 2, sy = (ceilOf(gy) + 5 + (i % 2)) * 2, on = (i + Math.floor(G.t * 2)) % 3;
              G.rect(sx - 2, sy, 6, 2, on ? '#ffd23f' : '#fff6d0');
              G.rect(sx, sy - 2, 2, 6, on ? '#ffd23f' : '#fff6d0');
            });
          }
        }

        // 还没互动过的东西头上有一颗小星星提示
        const blink = Math.floor(G.t * 2.5) % 2;
        items(gy).forEach(it => {
          if (S.found.has(it.id)) return;
          const sx = (it.r[0] + it.r[2] / 2 - cam) * 2, sy = it.r[1] * 2 - 8 + (blink ? -2 : 0);
          if (sx < -4 || sx > G.W + 4) return;
          G.rect(sx - 3, sy, 7, 1, '#ffd23f');
          G.rect(sx, sy - 3, 1, 7, '#ffd23f');
          G.rect(sx, sy, 1, 1, '#ffffff');
        });

        for (const f of S.floats) G.text(f.text, (f.x - cam) * 2, f.y * 2, { color: f.c, align: 'center', shadow: '#1b1433' });
        const head = feet - 40;
        if (S.bubbles.girl) drawBubble(S.bubbles.girl.text, (GIRL_X - cam) * 2, head + hopY('girl'));
        if (S.bubbles.boy) drawBubble(S.bubbles.boy.text, (bx - cam) * 2, head + hopY('boy') - (artUp ? ART_H + 2 : 0), S.bubbles.boy.think);

        // 顶栏
        G.rect(0, 0, G.W, 17, '#1b1433');
        G.text('我们的家', 6, 6, { color: '#ffd23f' });
        G.text('发现 ' + S.found.size + '/' + items(gy).length, G.W - 26, 6, { color: '#ffffff', align: 'right' });
        G.draw(A.muted ? G.SPR.soundOff : G.SPR.soundOn, G.W - 15, 5);

        const br = btnRects(), holds = Object.values(S.hold);
        arrowBtn(br.L[0], br.L[1], -1, holds.includes('L'));
        arrowBtn(br.R[0], br.R[1], 1, holds.includes('R'));
        drawDialog();
      },

      down(x, y, id) {
        // 对话框打开时：先显示完整，再点一下关闭
        if (S.dialog) {
          if (!dialogDone()) S.dialog.age = 99; else closeDialog();
          return;
        }
        if (y < 17) {
          if (x > G.W - 22) { A.setMuted(!A.muted); if (!A.muted) A.play('blip'); }
          return;
        }
        if (S.task) return;   // 收拾衣服时先不听指挥
        const br = btnRects();
        for (const k of ['L', 'R']) {
          const [bx, by] = br[k];
          if (x >= bx - 4 && x < bx + BTN + 4 && y >= by - 4 && y < by + BTN + 6) { S.hold[id] = k; return; }
        }
        // 点屋里：先看是不是点到了物品，否则就走过去
        const { gy } = dims(), cam = camOf(), wx = x / 2 + cam, wy = y / 2;
        const it = items(gy).find(o => wx >= o.r[0] && wx < o.r[0] + o.r[2] && wy >= o.r[1] && wy < o.r[1] + o.r[3]);
        if (S.lock > 0) return;
        if (it) { S.boy.target = it.stand; S.boy.pending = it; A.play('blip'); }
        else if (wy > gy - 20) { S.boy.target = G.clamp(wx, 8, WORLD - 8); S.boy.pending = null; }
      },

      up(x, y, id) { delete S.hold[id]; },

      _state: S,   // 调试用
    };
    return scene;
  };
})();
