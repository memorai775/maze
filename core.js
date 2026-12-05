// maze.0 — ステージ・地形・進行管理（ブラウザとサーバーで共通）
(function (root) {
  // 凡例（1マス = 2m）
  //  #  壁                .  床
  //  1  あか の開始        2  あお の開始
  //  E  出口（ふたりとも出口に立てばクリア）
  //  x y z w  感圧板 — 誰かが乗っている間、同じ文字の大文字の扉が開く
  //  X Y Z W  扉
  //  R  あかの結界（あかだけ通れる）   B  あおの結界（あおだけ通れる）
  //  l  レバー（触れるたびに L の柵を開閉）   L  柵
  //  k  鍵（ふたりで共有）              D  鍵の扉（近づくと鍵を1つ使って開く）
  //  _  穴（落ちると直前の足場に戻る）
  //  =  細い平均台（穴の上に架かる）
  //  h  段差（高さ0.7m。ひとりで跳び乗れる）
  //  H  高い足場（高さ2m。相方を踏み台にしないと届かない）
  //  u  中段（高さ1.4m。低い段 h から跳べば乗れる。中段から高い足場へも跳べる）
  //  t  跳躍台（乗ると高く跳ね上がる。屈んでいれば跳ねない）
  //  c  崩れる床（乗って 0.7 秒で崩れ、3.5 秒後に戻る）
  //  v  起動板（踏むと V の時限扉が 10 秒間開く）   V  時限扉
  //  m  動く床（同じ列か行に続く穴の上を往復する）
  const LEVELS = [
    {
      name: '交代',
      hint: '感圧板に乗っている間のみ、同じ印の扉が開く。一人では通過できない。',
      tips: [
        'あかが左室の X 板に乗り、あおを X の扉から通す。',
        '中央室では、あおが X 板に乗り、あかを通す。',
        'Y の扉も同様。一人が板に乗り、もう一人を通す。',
      ],
      map: [
        '###################',
        '#.....#.....#.....#',
        '#.1...X.....Y...E.#',
        '#.....#.....#.....#',
        '#.x...#.x.y.#.y.E.#',
        '#.2...#.....#.....#',
        '###################',
      ],
    },
    {
      name: '跳躍',
      hint: '穴は助走をつけて跳び越える。平均台は踏み外すな。段差は跳び乗れる。',
      tips: [
        '上の通路の X 板にあかが乗ると、下の通路の X の扉が開く。',
        '先に出口の部屋へ入ったあおが Y 板に乗れば、あかも入れる。',
        '平均台では速度を落とせ。落下しても直前の足場から再開する。',
      ],
      map: [
        '####################',
        '#1.._..h..=..x.Y.E.#',
        '################..y#',
        '#2.._..h..=....X.E.#',
        '####################',
      ],
    },
    {
      name: '踏み台',
      hint: '高い足場には一人では届かない。相方を屈ませ、その背に乗れ。',
      tips: [
        'あかが高い足場の手前で屈む。あおがその背に跳び乗る。',
        'あかが立ち上がれば、あおは持ち上がる。そこから高い足場へ跳ぶ。',
        '奥の部屋のレバーで下の柵が開く。帰路は X の扉を開けてもらうこと。',
      ],
      map: [
        '#################',
        '#.......#.......#',
        '#.1.....X..x....#',
        '#.x.....#.......#',
        '#.2.....H....l..#',
        '#.......#.......#',
        '#####L###########',
        '####E.E##########',
        '#################',
      ],
    },
    {
      name: '可動床',
      hint: '大穴は跳び越えられない。可動床の到来を待ち、機を見て乗れ。',
      tips: [
        '一人が X 板に乗り、もう一人が X の扉の先へ進む。',
        '可動床で対岸へ渡り、鍵とレバーを確保せよ。',
        'レバーで下の通路の柵が開く。鍵で出口の扉を開け、二人で脱出せよ。',
      ],
      map: [
        '#####################',
        '#......#_________..k#',
        '#.1..x.Xm________...#',
        '#.2....#_________..l#',
        '#......###########.##',
        '#......L...........##',
        '####D################',
        '###E.E###############',
        '#####################',
      ],
    },
    {
      name: '大迷宮',
      hint: 'すべての仕掛けが待ち受ける。役割を先に決めよ。',
      tips: [
        'あかが X 板に乗り、あおを通す。あおは堀を跳ぶか平均台を渡り、Z 板に乗ってあかを通す。',
        '二人で高い足場の前へ。踏み台を使い、一人が奥の部屋へ入る。',
        '可動床で鍵とレバーを確保せよ。レバーで柵が、鍵で出口の扉が開く。',
      ],
      map: [
        '#######################',
        '#.....#._...#.._____.k#',
        '#.1...X._...H.._____..#',
        '#..x..#._...#..m____..#',
        '#.2...Z.=...L.._____..#',
        '#.....#._.z.#.._____Bl#',
        '##############D########',
        '#############E.E#######',
        '#######################',
      ],
    },
    {
      name: '奈落回廊',
      hint: '広大な回廊。飛び石、崩れる橋、塔、跳躍台、可動床、時限扉が続く。止まるな、だが急ぎすぎるな。',
      tips: [
        '上段：板で交互に鉄格子を抜け、飛び石を跳び継ぐ。崩れる橋は止まらず一人ずつ渡れ。塔は低い段→中段→高台の順に登る。',
        '中段：跳躍台で高台へ跳び上がり、二つの可動床を乗り継ぐ。起動板を踏むと時限扉が 10 秒だけ開く。',
        '結界の先は二手に分かれる。あかは穴を跳び、あおは崩れる床を駆け抜けて合流する。',
        '下段：レバーで柵を開け、跳躍台で高台の壁を越える。曲がりくねった崩れる床の先、回廊の奥に鍵がある。',
      ],
      map: [
        '#########################################',
        '#......#.________._________.____________#',
        '#......#.___._.__._________.___HHH_HHH__#',
        '#.1....#.________._________.___H_____H__#',
        '#......X._._._.__._________.___H_____H__#',
        '#.2....#.________._________..._H_____u..#',
        '#...x..#x_____._..ccccccccc..huH_____h..#',
        '#......#.________._________...______....#',
        '######################################.##',
        '#._.##.....######v____________.HHH......#',
        '#.#._R.....######.____________.HHH......#',
        '#.####.....##___#.____..______.HHH......#',
        '#.####.....V.h.=..___m.._____m.HHHt.....#',
        '#.####.....##___#.____..______.HHH......#',
        '#.cccB.....######.____________.HHH......#',
        '#.####.....######.____________.HHH......#',
        '#.#######################################',
        '#......#####H#________###################',
        '#......#....H.__cccc__.......#..#.......#',
        '#......#....H.__c__c__.##.##.#..#.__.E..#',
        '#......L...tH.ccc__ccc.##k##.D....==....#',
        '#......#....H.________.#####.#..#.__.E..#',
        '#....l.#....H.________.......#..#.......#',
        '#......#####H#________###################',
        '#########################################',
      ],
    },
  ];

  const TILE = 2;
  const VTIME = 10, CR_FALL = 0.7, CR_BACK = 3.5;   // 時限扉の秒数・崩れる床の猶予と復帰
  const PLATES = 'xyzw', GATES = 'XYZW';
  const NAMES = ['あか', 'あお'];

  function parse(level) {
    const rows = level.map;
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const grid = [], starts = [], exits = [], keys = [], doors = [], lanes = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        let c = rows[y][x] || '#';
        if (c === '1' || c === '2') { starts[+c - 1] = { x, y }; c = '.'; }
        if (c === 'E') exits.push({ x, y });
        if (c === 'k') keys.push({ x, y });
        if (c === 'D') doors.push({ x, y });
        row.push(c);
      }
      grid.push(row);
    }
    const isPit = (x, y) => grid[y] && (grid[y][x] === '_' || grid[y][x] === 'm');
    // 動く床の通り道: m から穴が続く方向へ
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (grid[y][x] !== 'm') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let n = 0; while (isPit(x + dx * (n + 1), y + dy * (n + 1))) n++;
        if (n >= 2) { lanes.push({ x, y, dx, dy, n }); break; }
      }
    }
    return { w, h, grid, starts, exits, keys, doors, lanes, name: level.name, hint: level.hint, tips: level.tips || [] };
  }

  // 動く床の位置（マス単位の中心座標）。t は秒。
  function platformPos(lane, t) {
    const speed = 1.25;                 // マス/秒
    const travel = lane.n / speed, pause = 1.2, period = 2 * (travel + pause);
    let u = ((t % period) + period) % period, f;
    if (u < pause) f = 0;
    else if (u < pause + travel) f = (u - pause) / travel;
    else if (u < 2 * pause + travel) f = 1;
    else f = 1 - (u - 2 * pause - travel) / travel;
    const s = f * f * (3 - 2 * f) * lane.n;
    return { x: lane.x + .5 + lane.dx * s, y: lane.y + .5 + lane.dy * s };
  }

  // 扉が開いているか（world: 進行状態、pl: ふたりの位置[メートル]）
  function plateHeld(L, world, letter) { return world.held.includes(letter); }
  function occupied(pl, cx, cy) {
    return pl.some(p => p && Math.abs(p.x / TILE - (cx + .5)) < .5 + .16 && Math.abs(p.z / TILE - (cy + .5)) < .5 + .16);
  }
  function isOpen(L, world, pl, c, x, y) {
    if (GATES.includes(c)) return plateHeld(L, world, c.toLowerCase()) || occupied(pl, x, y);
    if (c === 'L') return world.lever || occupied(pl, x, y);
    if (c === 'V') return !!world.vopen || occupied(pl, x, y);
    if (c === 'D') { const i = L.doors.findIndex(d => d.x === x && d.y === y); return !!(world.opened & (1 << i)); }
    return true;
  }

  // 地形の高さ（メートル）。+Infinity は通れない、-Infinity は足場なし
  function tileTop(L, world, pl, who, x, y) {
    if (y < 0 || x < 0 || y >= L.h || x >= L.w) return Infinity;
    const c = L.grid[y][x];
    if (c === '#') return Infinity;
    if ('XYZWLDV'.includes(c)) return isOpen(L, world, pl, c, x, y) ? 0 : Infinity;
    if (c === 'R') return who === 0 ? 0 : Infinity;
    if (c === 'B') return who === 1 ? 0 : Infinity;
    if (c === '_' || c === 'm' || c === '=') return -Infinity;
    if (c === 'h') return 0.7;
    if (c === 'u') return 1.4;
    if (c === 'H') return 2.0;
    if (c === 'c') return world.fallen && world.fallen.includes(y * L.w + x) ? -Infinity : 0;
    return 0;
  }
  // 平均台の向き: 'x' 東西 / 'z' 南北
  function beamAxis(L, x, y) {
    const solid = (a, b) => !L.grid[b] || L.grid[b][a] === undefined || L.grid[b][a] === '#';
    return (!solid(x - 1, y) && !solid(x + 1, y)) ? 'x' : 'z';
  }

  // ---------- 進行管理（サーバー・ホスト・ローカルが持つ） ----------
  class World {
    constructor(li) { this.evId = 0; this.ev = []; this.epoch = 0; this.load(li || 0); }
    load(i, now) {
      i = Math.max(0, Math.min(LEVELS.length - 1, i | 0));
      this.li = i; this.L = parse(LEVELS[i]);
      this.got = 0; this.opened = 0; this.keys = 0; this.lever = false; this.held = [];
      this.vEnd = 0; this.vopen = false; this.crumble = {}; this.fallen = [];
      this.cleared = false; this.clearTime = 0; this.t0 = now || Date.now();
      this.pl = this.L.starts.map(s => ({ x: (s.x + .5) * TILE, y: 0, z: (s.y + .5) * TILE, yaw: 0, cr: 0, mv: 0, air: 0 }));
      this.lastTile = [null, null]; this.lockMsg = [0, 0];
      this.epoch++; this.ver = (this.ver || 0) + 1;
    }
    say(to, text) { this.ev.push({ id: ++this.evId, to, text }); if (this.ev.length > 6) this.ev.shift(); this.ver++; }
    act(who, a) {
      if (typeof a !== 'string') return;
      if (a.startsWith('lv:')) { this.load(+a.slice(3)); this.say(-1, `第${this.li + 1}層「${this.L.name}」`); }
      else if (a === 'next') { this.load((this.li + 1) % LEVELS.length); this.say(-1, `第${this.li + 1}層「${this.L.name}」`); }
      else if (a === 'reset') { this.load(this.li); this.say(-1, `${NAMES[who]}がやり直しを選択した`); }
    }
    // プレイヤーの位置を受け取り、仕掛けを更新する
    setPlayer(who, p, now) {
      if (who !== 0 && who !== 1 || !p) return;
      const num = v => (typeof v === 'number' && isFinite(v)) ? v : 0;
      this.pl[who] = { x: num(p.x), y: num(p.y), z: num(p.z), yaw: num(p.yaw), cr: p.cr ? 1 : 0, mv: p.mv ? 1 : 0, air: p.air ? 1 : 0 };
      this.update(now || Date.now());
    }
    update(now) {
      const L = this.L, before = JSON.stringify([this.got, this.opened, this.keys, this.lever, this.held, this.cleared, this.vopen, this.fallen, Object.keys(this.crumble)]);
      const tiles = this.pl.map(p => ({ x: Math.floor(p.x / TILE), y: Math.floor(p.z / TILE), ground: p.y < 0.35 && !p.air }));
      const at = t => (L.grid[t.y] && L.grid[t.y][t.x]) || '#';
      this.held = [];
      tiles.forEach((t, who) => {
        const c = at(t);
        if (PLATES.includes(c) && t.ground && !this.held.includes(c)) this.held.push(c);
        const key = t.x + ',' + t.y, entered = this.lastTile[who] !== key;
        this.lastTile[who] = key;
        if (c === 'k') {
          const i = L.keys.findIndex(k => k.x === t.x && k.y === t.y);
          if (!(this.got & (1 << i))) { this.got |= 1 << i; this.keys++; this.say(-1, `${NAMES[who]}が鍵を入手した（二人で共有）`); }
        }
        // 起動板：踏むたびに時限扉を 10 秒開ける
        if (c === 'v' && entered) {
          if (!this.vopen) this.say(-1, '時限扉が開いた。残り 10 秒');
          this.vEnd = now + VTIME * 1000; this.vopen = true;
        }
        // 崩れる床：乗った瞬間から崩れ始める
        if (c === 'c' && t.ground) {
          const i = t.y * L.w + t.x, st = this.crumble[i];
          if (st === undefined || now >= st + (CR_FALL + CR_BACK) * 1000) this.crumble[i] = now;
        }
        if (c === 'l' && entered) { this.lever = !this.lever; this.say(-1, this.lever ? '──どこかで柵が開いた' : '──どこかで柵が閉じた'); }
        // 鍵の扉: 隣接して近づいたら開く
        L.doors.forEach((d, i) => {
          if (this.opened & (1 << i)) return;
          const p = this.pl[who], dx = p.x / TILE - (d.x + .5), dz = p.z / TILE - (d.y + .5);
          const near = (Math.abs(dx) < .5 && Math.abs(dz) < .78) || (Math.abs(dz) < .5 && Math.abs(dx) < .78);
          if (!near) return;
          if (this.keys > 0) { this.keys--; this.opened |= 1 << i; this.say(-1, `${NAMES[who]}が鍵で扉を開けた`); }
          else if (now - this.lockMsg[who] > 4000) { this.lockMsg[who] = now; this.say(who, '施錠されている。鍵が要る'); }
        });
      });
      if (this.vopen && now >= this.vEnd) {
        const inGate = tiles.some(t => at(t) === 'V');
        if (!inGate) { this.vopen = false; this.say(-1, '時限扉が閉じた'); }
      }
      const fallen = [];
      for (const k in this.crumble) {
        const st = this.crumble[k];
        if (now >= st + (CR_FALL + CR_BACK) * 1000) delete this.crumble[k];
        else if (now >= st + CR_FALL * 1000) fallen.push(+k);
      }
      this.fallen = fallen.sort((a, b) => a - b);
      if (!this.cleared && tiles.every(t => at(t) === 'E' && t.ground)) {
        this.cleared = true; this.clearTime = now - this.t0; this.say(-1, '脱出成功');
      }
      const after = JSON.stringify([this.got, this.opened, this.keys, this.lever, this.held, this.cleared, this.vopen, this.fallen, Object.keys(this.crumble)]);
      if (before !== after) this.ver++;
    }
    snapshot(now) {
      const r = v => Math.round(v * 100) / 100;
      return {
        li: this.li, epoch: this.epoch, t0: this.t0, now: now || Date.now(), ver: this.ver,
        got: this.got, opened: this.opened, keys: this.keys, lever: this.lever, held: this.held,
        cleared: this.cleared, clearTime: this.clearTime, ev: this.ev,
        vopen: this.vopen, vEnd: (this.vEnd - this.t0) / 1000, fallen: this.fallen,
        crumble: Object.keys(this.crumble).map(k => [+k, (this.crumble[k] - this.t0) / 1000]),
        pl: this.pl.map(p => ({ x: r(p.x), y: r(p.y), z: r(p.z), yaw: r(p.yaw), cr: p.cr, mv: p.mv, air: p.air })),
      };
    }
  }

  // 崩れる床の状態（t 秒時点で崩れている床の番号）。画面側が滑らかに判定するために使う
  function fallenAt(crumble, t) { return (crumble || []).filter(([, st]) => t >= st + CR_FALL && t < st + CR_FALL + CR_BACK).map(([i]) => i); }
  const api = { LEVELS, TILE, NAMES, parse, platformPos, isOpen, tileTop, beamAxis, fallenAt, VTIME, CR_FALL, CR_BACK, World };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Maze = api;
})(this);
