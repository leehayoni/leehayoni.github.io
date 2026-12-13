#!/usr/bin/env bun
// ============================================================
// Hayeon Lee Portfolio — Figma Direct Draw via WebSocket
// Connects to cursor-talk-to-figma relay on ws://localhost:3055
// ============================================================

const CHANNEL = "fplp1qyn";
const WS_URL  = "ws://localhost:3055";

// ── Colors ───────────────────────────────────────────────────
const C = {
  white:       { r: 1.000, g: 1.000, b: 1.000, a: 1 },
  black:       { r: 0.039, g: 0.039, b: 0.039, a: 1 },
  accent:      { r: 0.353, g: 0.235, b: 0.980, a: 1 },
  accentLight: { r: 0.929, g: 0.914, b: 1.000, a: 1 },
  gray50:      { r: 0.980, g: 0.980, b: 0.980, a: 1 },
  gray100:     { r: 0.961, g: 0.961, b: 0.961, a: 1 },
  gray200:     { r: 0.910, g: 0.910, b: 0.910, a: 1 },
  gray400:     { r: 0.627, g: 0.627, b: 0.627, a: 1 },
  gray600:     { r: 0.353, g: 0.353, b: 0.353, a: 1 },
  green:       { r: 0.133, g: 0.773, b: 0.369, a: 1 },
  cardDark:    { r: 0.051, g: 0.106, b: 0.165, a: 1 },
  cardPurple:  { r: 0.353, g: 0.235, b: 0.980, a: 1 },
  cardBlack:   { r: 0.067, g: 0.067, b: 0.067, a: 1 },
  transparent: { r: 0, g: 0, b: 0, a: 0 },
} as const;

// ── Layout ───────────────────────────────────────────────────
const W   = 1440;
const PAD = 96;

// Page frames are placed side by side horizontally with a gap
const PAGE_GAP = 120;

// ── WebSocket client ─────────────────────────────────────────
const pending = new Map<string, { resolve: (v: any) => void; reject: (e: any) => void }>();
let   ws: WebSocket;
let   joined = false;

function uuid() {
  return crypto.randomUUID();
}

function sendRaw(obj: object) {
  ws.send(JSON.stringify(obj));
}

function cmd(command: string, params: Record<string, any> = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    const id = uuid();
    pending.set(id, { resolve, reject });
    sendRaw({
      id,
      type: "message",
      channel: CHANNEL,
      message: { id, command, params: { ...params, commandId: id } },
    });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`Timeout: ${command}`));
      }
    }, 15_000);
  });
}

async function connect(): Promise<void> {
  return new Promise((resolve, reject) => {
    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      // Join channel
      const id = uuid();
      sendRaw({ id, type: "join", channel: CHANNEL,
        message: { id, command: "join", params: { channel: CHANNEL, commandId: id } } });
    };

    ws.onmessage = (ev) => {
      let msg: any;
      try { msg = JSON.parse(ev.data as string); } catch { return; }

      // Join confirmation
      if (!joined && msg.type === "system") {
        const text = msg.message?.result ?? msg.message ?? "";
        if (String(text).includes("Connected to channel")) {
          joined = true;
          console.log("✓ Joined channel:", CHANNEL);
          resolve();
        }
        return;
      }

      // Command response
      const inner = msg.message;
      if (!inner?.id) return;
      const p = pending.get(inner.id);
      if (!p) return;
      pending.delete(inner.id);
      if (inner.error) p.reject(new Error(inner.error));
      else p.resolve(inner.result);
    };

    ws.onerror = (e) => reject(e);
    ws.onclose = () => { if (!joined) reject(new Error("WS closed")); };
  });
}

// ── Node helpers ──────────────────────────────────────────────
async function frame(name: string, x: number, y: number, w: number, h: number,
                     fill = C.white, parentId?: string) {
  const r = await cmd("create_frame", { name, x, y, width: w, height: h,
    fillColor: fill, ...(parentId ? { parentId } : {}) });
  return r?.id as string;
}

async function rect(name: string, x: number, y: number, w: number, h: number,
                    fill: typeof C.white, parentId?: string, cornerRadius = 0) {
  const r = await cmd("create_rectangle", { name, x, y, width: w, height: h,
    fillColor: fill, cornerRadius, ...(parentId ? { parentId } : {}) });
  return r?.id as string;
}

async function text(chars: string, x: number, y: number, size: number, weight: number,
                    color: typeof C.white, parentId?: string, name = "Text") {
  const r = await cmd("create_text", { name, x, y, text: chars, fontSize: size,
    fontWeight: weight, fontColor: color, ...(parentId ? { parentId } : {}) });
  return r?.id as string;
}

async function ellipse(name: string, x: number, y: number, w: number, h: number,
                       fill: typeof C.white, parentId?: string) {
  // create_ellipse not supported — use rounded rect instead
  const r = await cmd("create_rectangle", { name, x, y, width: w, height: h,
    fillColor: fill, cornerRadius: Math.min(w, h) / 2,
    ...(parentId ? { parentId } : {}) });
  return r?.id as string;
}

// ── Shared components ─────────────────────────────────────────
async function createNav(parentId: string, active?: string) {
  const nav = await frame("Navigation", 0, 0, W, 76, C.white, parentId);
  await text("HY.", PAD, 26, 22, 900, C.black, nav, "Logo");
  const links = ["Works", "About", "Contact"];
  let lx = W / 2 - 120;
  for (const lbl of links) {
    const isActive = lbl === active;
    await text(lbl, lx, 30, 14, isActive ? 700 : 500,
               isActive ? C.accent : C.gray600, nav, `Nav-${lbl}`);
    lx += 90;
  }
  await rect("CTA-bg", W - PAD - 148, 20, 148, 36, C.black, nav, 100);
  await text("Get in touch →", W - PAD - 136, 30, 13, 600, C.white, nav, "CTA-text");
  await rect("Nav-border", 0, 75, W, 1, C.gray200, nav);
  return 76;
}

async function createFooter(parentId: string, y: number) {
  const H = 260;
  const ft = await frame("Footer", 0, y, W, H, C.black, parentId);
  await rect("Sep", PAD, 188, W - PAD * 2, 1, { r:1,g:1,b:1,a:0.08 }, ft);
  await text("HY.", PAD, 52, 22, 900, C.white, ft, "Footer-logo");
  await text("Visual Designer based in Seoul", PAD, 84, 13, 400, { r:1,g:1,b:1,a:0.35 }, ft, "Footer-tag");
  let fx = W / 2 - 90;
  for (const lbl of ["Works","About","Contact"]) {
    await text(lbl, fx, 62, 14, 500, { r:1,g:1,b:1,a:0.5 }, ft, `FLink-${lbl}`);
    fx += 90;
  }
  let sx = W - PAD - 144;
  for (const s of ["Ig","Li","Dr"]) {
    await rect(`Soc-${s}`, sx, 54, 40, 40, { r:1,g:1,b:1,a:0.07 }, ft, 10);
    await text(s, sx + 13, 66, 12, 700, { r:1,g:1,b:1,a:0.6 }, ft, `Soc-txt-${s}`);
    sx += 48;
  }
  await text("© 2026 Hayeon Lee. All rights reserved.", PAD, 210, 12, 300, { r:1,g:1,b:1,a:0.25 }, ft);
  await text("arkly.onoff@gmail.com", W - PAD - 192, 210, 13, 600, { r:1,g:1,b:1,a:0.5 }, ft);
  return H;
}

async function createCtaBand(parentId: string, y: number) {
  const H = 320;
  const band = await frame("CTA-Band", 0, y, W, H, C.black, parentId);
  await text("새로운 프로젝트를", PAD, 72, 56, 900, C.white, band, "CTA-t1");
  await text("함께 시작해요", PAD, 136, 56, 900, C.accent, band, "CTA-t2");
  await text("좋은 디자인은 좋은 대화에서 시작됩니다. 언제든지 연락 주세요.", PAD, 208, 16, 400, { r:1,g:1,b:1,a:0.55 }, band, "CTA-sub");
  await rect("CTA-btn", PAD, 252, 176, 50, C.accent, band, 100);
  await text("Contact Me →", PAD + 26, 268, 15, 700, C.white, band, "CTA-btn-txt");
  return H;
}

async function workCard(parentId: string, x: number, y: number, w: number, h: number,
                        name: string, cat: string, year: string, bgColor: typeof C.white) {
  const card = await frame(name, x, y, w, h, bgColor, parentId);
  // Gradient overlay simulation (dark bottom)
  await rect("Overlay", 0, h - 140, w, 140, { r:0.039,g:0.039,b:0.039,a:0.85 }, card);
  await text(`${cat}  ·  ${year}`, 24, h - 100, 11, 700, { r:1,g:1,b:1,a:0.65 }, card, "Card-cat");
  await text(name, 24, h - 76, 20, 800, C.white, card, "Card-name");
  await text("View Project →", 24, h - 40, 13, 600, C.accent, card, "Card-cta");
  return card;
}

// ── PAGE: HOME ────────────────────────────────────────────────
async function buildHome(pageX: number): Promise<number> {
  console.log("  Building Home page...");
  const pageH = 4200;
  const page = await frame("Home", pageX, 0, W, pageH, C.white);
  let y = 0;

  // Nav
  y += await createNav(page);

  // Hero
  {
    const H = 860;
    const hero = await frame("Hero", 0, y, W, H, C.white, page);
    await rect("Tag-bg", PAD, 120, 168, 30, C.accentLight, hero, 100);
    await text("✦  Seoul, Korea", PAD + 14, 128, 12, 600, C.accent, hero, "Tag-txt");
    await text("VISUAL", PAD, 168, 140, 900, C.black, hero, "Hero-t1");
    await text("DESIGNER", PAD, 312, 140, 900, C.accent, hero, "Hero-t2");
    await text("PORTFOLIO", PAD, 456, 140, 900, C.gray200, hero, "Hero-t3");
    await text("UI/UX 디자인과 브랜드 아이덴티티를 중심으로,\n의미 있는 디지털 경험을 설계합니다.", PAD, 688, 16, 400, C.gray600, hero, "Hero-desc");
    await rect("Btn-bg", PAD, 756, 168, 50, C.black, hero, 100);
    await text("Works 보기 →", PAD + 22, 769, 15, 700, C.white, hero, "Btn-txt");
    await ellipse("Status-dot", W - PAD - 18, 765, 10, 10, C.green, hero);
    await text("프리랜서 가능", W - PAD - 116, 763, 13, 500, C.gray600, hero, "Status-txt");
    y += H;
  }

  // Ticker
  {
    const H = 68;
    const ticker = await frame("Ticker", 0, y, W, H, C.black, page);
    const items = ["UI/UX Design","Brand Identity","Web Design","Motion Design","Product Design","Visual Communication"];
    let tx = 40;
    for (const item of [...items, ...items.slice(0,3)]) {
      await text(`· ${item}`, tx, 24, 13, 700, C.white, ticker, `Tick-${tx}`);
      tx += item.length * 8 + 40;
    }
    y += H;
  }

  // Featured Works
  {
    const H = 920;
    const sec = await frame("Featured-Works", 0, y, W, H, C.white, page);
    await rect("Label-line", PAD, 86, 20, 2, C.accent, sec);
    await text("SELECTED WORKS", PAD + 30, 80, 11, 700, C.accent, sec, "Label");
    await text("최근 프로젝트", PAD, 112, 48, 900, C.black, sec, "Sec-title");
    await text("모든 작업 보기 →", W - PAD - 200, 130, 15, 600, C.black, sec, "View-all");

    const gY = 200;
    await workCard(sec, PAD, gY, 832, 440, "Enterprise Data Warehouse", "UX/UI Design", "2025", C.cardDark);
    await workCard(sec, PAD + 848, gY, 400, 440, "Arkly Studio", "Brand / Space", "2026", C.cardPurple);
    await workCard(sec, PAD, gY + 456, 616, 320, "GRmap", "UX/UI Design", "2026", { r:0.941,g:0.922,b:1.000,a:1 });
    await workCard(sec, PAD + 632, gY + 456, 616, 320, "C-TAS", "Motion Design", "2023", C.cardBlack);
    y += H;
  }

  // About Teaser
  {
    const H = 720;
    const sec = await frame("About-Teaser", 0, y, W, H, C.white, page);
    const photo = await frame("Photo", PAD, 60, 520, 600, C.accentLight, sec);
    await ellipse("Ph-glow", 190, 240, 140, 140, C.accent, photo);
    await text("HY", 234, 268, 48, 900, C.white, photo, "Ph-initials");

    const cx = PAD + 520 + 80;
    await rect("Label-line", cx, 86, 20, 2, C.accent, sec);
    await text("ABOUT ME", cx + 30, 80, 11, 700, C.accent, sec, "Label");
    await text("디자인으로 세상과 소통합니다", cx, 116, 40, 900, C.black, sec, "About-t1");
    await text("5년 이상의 경험을 바탕으로 UI/UX 디자인, 브랜드 아이덴티티,\n디지털 프로덕트 전반에 걸쳐 작업해왔습니다.", cx, 200, 16, 400, C.gray600, sec, "About-desc");

    await rect("Btn-outline", cx, 312, 180, 50, C.white, sec, 100);
    await text("더 알아보기 →", cx + 24, 328, 15, 600, C.black, sec, "Btn-txt");
    await rect("Stat-sep", cx, 400, W - cx - PAD, 1, C.gray200, sec);

    const stats = [["5+", "Years Experience"], ["80+", "Projects Done"], ["30+", "Clients"]];
    const sw = Math.floor((W - cx - PAD) / 3);
    for (let i = 0; i < stats.length; i++) {
      const [num, lbl] = stats[i];
      await text(num, cx + i * sw, 424, 40, 900, C.black, sec, `Stat-num-${i}`);
      await text(lbl, cx + i * sw, 472, 13, 500, C.gray400, sec, `Stat-lbl-${i}`);
    }
    y += H;
  }

  y += await createCtaBand(page, y);
  y += await createFooter(page, y);

  // Resize to actual content height
  await cmd("resize_node", { nodeId: page, width: W, height: y });
  console.log("  ✓ Home done");
  return y;
}

// ── PAGE: WORKS ───────────────────────────────────────────────
async function buildWorks(pageX: number): Promise<number> {
  console.log("  Building Works page...");
  const pageH = 5200;
  const page = await frame("Works", pageX, 0, W, pageH, C.white);
  let y = 0;

  y += await createNav(page, "Works");

  // Hero
  {
    const H = 360;
    const hero = await frame("Page-Hero", 0, y, W, H, C.white, page);
    await text("01 / Works", PAD, 80, 11, 700, C.accent, hero, "Num");
    await text("SELECTED", PAD, 112, 108, 900, C.black, hero, "H-t1");
    await text("WORKS", PAD, 212, 108, 900, C.accent, hero, "H-t2");
    await text("UI/UX부터 브랜드 아이덴티티, 웹 디자인, 모션까지\n다양한 분야의 프로젝트를 확인하세요.", W - PAD - 440, 164, 17, 400, C.gray600, hero, "H-desc");
    await rect("Border", PAD, H - 1, W - PAD * 2, 1, C.gray200, hero);
    y += H;
  }

  // Filter tabs
  {
    const filters = ["All Works","UX/UI","Branding","Web","Motion"];
    let fx = PAD;
    const tabY = y + 80;
    for (let i = 0; i < filters.length; i++) {
      const isActive = i === 0;
      await rect(`Tab-${i}`, fx, tabY, filters[i].length * 9 + 36, 38,
                 isActive ? C.accent : C.gray100, page, 100);
      await text(filters[i], fx + 18, tabY + 11, 14, 600,
                 isActive ? C.white : C.gray600, page, `Tab-txt-${i}`);
      fx += filters[i].length * 9 + 36 + 10;
    }
    y += 160;
  }

  // Works Grid
  const cards = [
    { x: PAD,       yOff: 0,    w: 400, h: 460, name: "AI Agent Marketing Platform", cat: "UX/UI Design",   year: "2026", bg: { r:0.914,g:0.957,b:0.992,a:1 } },
    { x: PAD+416,   yOff: 0,    w: 832, h: 460, name: "Enterprise Data Warehouse",   cat: "UX/UI Design",   year: "2025", bg: C.cardDark },
    { x: PAD,       yOff: 476,  w: 400, h: 380, name: "Arkly Studio",                cat: "Brand / Space",  year: "2026", bg: C.cardPurple },
    { x: PAD+416,   yOff: 476,  w: 400, h: 380, name: "GRmap",                       cat: "UX/UI Design",   year: "2026", bg: { r:0.941,g:0.922,b:1.000,a:1 } },
    { x: PAD+832,   yOff: 476,  w: 416, h: 380, name: "C-TAS",                       cat: "Motion Design",  year: "2023", bg: C.cardBlack },
    { x: PAD,       yOff: 872,  w: 832, h: 360, name: "Terra Brand System",          cat: "Brand Identity", year: "2023", bg: { r:1.000,g:0.976,b:0.933,a:1 } },
    { x: PAD,       yOff: 1248, w: 616, h: 360, name: "Onyx Architecture",           cat: "Web Design",     year: "2023", bg: C.cardBlack },
    { x: PAD+632,   yOff: 1248, w: 616, h: 360, name: "Naver Shopping Redesign",     cat: "UX/UI Design",   year: "2022", bg: C.cardPurple },
  ];
  for (const c of cards) {
    await workCard(page, c.x, y + c.yOff, c.w, c.h, c.name, c.cat, c.year, c.bg);
  }
  y += 1640 + 80;

  y += await createCtaBand(page, y);
  y += await createFooter(page, y);

  await cmd("resize_node", { nodeId: page, width: W, height: y });
  console.log("  ✓ Works done");
  return y;
}

// ── PAGE: ABOUT ───────────────────────────────────────────────
async function buildAbout(pageX: number): Promise<number> {
  console.log("  Building About page...");
  const pageH = 5500;
  const page = await frame("About", pageX, 0, W, pageH, C.white);
  let y = 0;

  y += await createNav(page, "About");

  // Hero
  {
    const H = 360;
    const hero = await frame("Page-Hero", 0, y, W, H, C.white, page);
    await text("02 / About", PAD, 80, 11, 700, C.accent, hero, "Num");
    await text("ABOUT ME", PAD, 112, 108, 900, C.black, hero, "H-title");
    await text("디자인을 통해 사람과 기술, 브랜드를 연결합니다.\n사용자의 시선으로 문제를 바라보고, 데이터와 직관 사이에서 최선의 답을 찾아갑니다.", W - PAD - 420, 148, 17, 400, C.gray600, hero, "H-desc");
    await rect("Border", PAD, H - 1, W - PAD * 2, 1, C.gray200, hero);
    y += H;
  }

  // Bio
  {
    const H = 700;
    const sec = await frame("Bio", 0, y, W, H, C.white, page);
    const photo = await frame("Photo", PAD, 60, 380, 580, C.accentLight, sec);
    await ellipse("Ph-bg", 140, 230, 100, 100, C.accent, photo);
    await text("HY", 174, 254, 36, 900, C.white, photo, "Ph-initials");

    const rx = PAD + 380 + 72;
    await text("이하연", rx, 60, 44, 900, C.black, sec, "Name-ko");
    await text("Hayeon Lee", rx, 114, 18, 400, C.gray400, sec, "Name-en");
    await text("Senior UI/UX & Visual Designer", rx, 148, 16, 500, C.accent, sec, "Title");
    await text("서울을 기반으로 활동하는 UI/UX 및 비주얼 디자이너입니다.\n10년 이상의 경험을 통해 핀테크, 이커머스, 데이터 웨어하우스 리디자인 등\n다양한 분야의 디지털 프로덕트를 설계해왔습니다.", rx, 196, 16, 400, C.gray600, sec, "Bio-desc");

    const tags = [["UI/UX Design", C.accentLight, C.accent], ["Brand Identity", C.accentLight, C.accent],
                  ["Figma", C.gray100, C.gray600], ["Design System", C.gray100, C.gray600],
                  ["Available", C.black, C.white]] as const;
    let tagX = rx;
    for (const [label, bg, fg] of tags) {
      await rect(`Tag-${label}`, tagX, 468, label.length * 8 + 24, 28, bg as any, sec, 100);
      await text(label, tagX + 12, 476, 12, 600, fg as any, sec, `Tag-txt-${label}`);
      tagX += label.length * 8 + 32;
    }
    y += H;
  }

  // Skills
  {
    const H = 520;
    const sec = await frame("Skills", 0, y, W, H, C.gray50, page);
    await rect("Label-line", PAD, 79, 20, 2, C.accent, sec);
    await text("SKILLS", PAD + 30, 72, 11, 700, C.accent, sec, "Label");
    await text("역량 & 툴", PAD, 104, 48, 900, C.black, sec, "Sec-title");

    const cats = [
      { title: "DESIGN",           skills: [["Figma",95],["Adobe Illustrator",90],["Photoshop",88],["After Effects",80]] },
      { title: "PROTOTYPING & UX", skills: [["Principle / Framer",85],["User Research",90],["Design System",92],["Usability Testing",82]] },
      { title: "DEVELOPMENT",      skills: [["HTML / CSS",80],["React",65],["Webflow",88]] },
      { title: "BRAND & PRINT",    skills: [["Brand Identity",93],["Typography",90],["Editorial",78]] },
    ] as const;
    const catW = Math.floor((W - PAD * 2 - 48) / 4);

    for (let ci = 0; ci < cats.length; ci++) {
      const { title, skills } = cats[ci];
      const cx = PAD + ci * (catW + 16);
      await text(title, cx, 188, 11, 700, C.accent, sec, `Cat-${ci}`);
      let sy = 216;
      for (const [name, pct] of skills) {
        await text(name as string, cx, sy, 14, 600, C.black, sec, `Skill-${name}`);
        await text(`${pct}%`, cx + catW - 36, sy, 13, 600, C.accent, sec, `Pct-${name}`);
        await rect(`Bar-bg`, cx, sy + 22, catW - 16, 4, C.gray200, sec, 2);
        await rect(`Bar-fill`, cx, sy + 22, Math.round((catW - 16) * (pct as number) / 100), 4, C.accent, sec, 2);
        sy += 56;
      }
    }
    y += H;
  }

  // Experience
  {
    const H = 760;
    const sec = await frame("Experience", 0, y, W, H, C.white, page);
    await rect("Label-line", PAD, 79, 20, 2, C.accent, sec);
    await text("EXPERIENCE", PAD + 30, 72, 11, 700, C.accent, sec, "Label");
    await text("경력 사항", PAD, 104, 48, 900, C.black, sec, "Sec-title");
    await rect("TL-line", PAD + 16, 196, 1, 504, C.gray200, sec);

    const exps = [
      { period: "2023 — Present", role: "Senior UX Designer",             company: "Seoul, Korea",                            desc: "마케팅 플랫폼 UX 리드. 사용자 리서치 기반의 인터페이스 개선, 디자인 시스템 구축." },
      { period: "2020 — 2026",    role: "UI/UX Designer",                 company: "LG Electronics Corp.  ·  Seoul, Korea",   desc: "현대카드, LG전자 디자인 프로젝트 주도. A/B 테스팅을 통한 전환율 23% 개선." },
      { period: "2019 — 2023",    role: "Design System Consultant",       company: "TBWA Korea  ·  Seoul, Korea",             desc: "현대자동차, 삼성전자 디지털 캠페인 비주얼 디자인. 브랜드 아이덴티티 가이드라인 제작." },
      { period: "2011 — 2019",    role: "Graphic Design → Junior Designer", company: "Studio Parallel  ·  Seoul, Korea",     desc: "브랜딩, 편집 디자인, 웹사이트 시각 디자인 전반을 경험. 독립 클라이언트 다수 진행." },
    ];
    let ey = 196;
    for (const exp of exps) {
      await ellipse(`Dot-${ey}`, PAD + 11, ey, 10, 10, C.gray400, sec);
      const tx2 = PAD + 48;
      await text(exp.period,  tx2, ey,      11, 700, C.accent,  sec, `Exp-period-${ey}`);
      await text(exp.role,    tx2, ey + 18, 22, 800, C.black,   sec, `Exp-role-${ey}`);
      await text(exp.company, tx2, ey + 48, 14, 500, C.gray400, sec, `Exp-co-${ey}`);
      await text(exp.desc,    tx2, ey + 72, 15, 400, C.gray600, sec, `Exp-desc-${ey}`);
      ey += 140;
    }
    y += H;
  }

  // Awards
  {
    const H = 440;
    const sec = await frame("Awards", 0, y, W, H, C.white, page);
    await rect("Label-line", PAD, 67, 20, 2, C.accent, sec);
    await text("RECOGNITION", PAD + 30, 60, 11, 700, C.accent, sec, "Label");
    await text("수상 & 인정", PAD, 92, 48, 900, C.black, sec, "Sec-title");

    const awards = [
      { year: "2024", title: "Red Dot Design Award",   org: "Red Dot · Best of the Best" },
      { year: "2023", title: "UX Design Excellence",   org: "Korea UX Design Awards · Gold" },
      { year: "2022", title: "Behance Featured",       org: "Adobe Behance · Featured Creator" },
      { year: "2022", title: "IF Design Award",        org: "iF International Forum · Winner" },
      { year: "2021", title: "Awwwards SOTD",          org: "Awwwards · Site of the Day" },
      { year: "2020", title: "Dribbble Top Designer",  org: "Dribbble · Top Shot of the Month" },
    ];
    const aw = Math.floor((W - PAD * 2 - 32) / 3);
    for (let i = 0; i < awards.length; i++) {
      const { year, title, org } = awards[i];
      const ax = PAD + (i % 3) * (aw + 16);
      const ay = 184 + Math.floor(i / 3) * 140;
      await rect(`Award-${i}`, ax, ay, aw, 112, C.white, sec, 16);
      await text(year,  ax + 24, ay + 20, 11, 700, C.accent,  sec, `Ayr-${i}`);
      await text(title, ax + 24, ay + 44, 17, 800, C.black,   sec, `Atitle-${i}`);
      await text(org,   ax + 24, ay + 70, 13, 400, C.gray400, sec, `Aorg-${i}`);
    }
    y += H;
  }

  y += await createCtaBand(page, y);
  y += await createFooter(page, y);

  await cmd("resize_node", { nodeId: page, width: W, height: y });
  console.log("  ✓ About done");
  return y;
}

// ── PAGE: CONTACT ─────────────────────────────────────────────
async function buildContact(pageX: number): Promise<number> {
  console.log("  Building Contact page...");
  const pageH = 3000;
  const page = await frame("Contact", pageX, 0, W, pageH, C.white);
  let y = 0;

  y += await createNav(page, "Contact");

  // Hero
  {
    const H = 360;
    const hero = await frame("Page-Hero", 0, y, W, H, C.white, page);
    await text("04 / Contact", PAD, 80, 11, 700, C.accent, hero, "Num");
    await text("LET'S", PAD, 112, 108, 900, C.black, hero, "H-t1");
    await text("CONNECT", PAD, 212, 108, 900, C.accent, hero, "H-t2");
    await text("새로운 프로젝트, 협업 제안, 또는 안부 인사도 환영합니다.\n메시지를 남겨주시면 24시간 이내에 답변 드리겠습니다.", W - PAD - 440, 156, 17, 400, C.gray600, hero, "H-desc");
    await rect("Border", PAD, H - 1, W - PAD * 2, 1, C.gray200, hero);
    y += H;
  }

  // Contact layout
  {
    const H = 800;
    const sec = await frame("Contact-Layout", 0, y, W, H, C.white, page);
    const infoW = 460;

    await rect("Label-line", PAD, 67, 20, 2, C.accent, sec);
    await text("DIRECT CONTACT", PAD + 30, 60, 11, 700, C.accent, sec, "Label");
    await text("함께 이야기해요", PAD, 92, 44, 900, C.black, sec, "Info-title");
    await text("아이디어 단계부터 런칭까지, 디자인의 모든 단계에서 함께할 준비가 되어 있습니다.", PAD, 160, 15, 400, C.gray600, sec, "Info-desc");

    const contacts = [
      { label: "EMAIL",     value: "arkly.onoff@gmail.com" },
      { label: "INSTAGRAM", value: "@arkly__" },
      { label: "LINKEDIN",  value: "linkedin.com/in/hayeon-lee-62375125b" },
    ];
    let ciY = 276;
    for (const item of contacts) {
      await rect(`CI-${item.label}`, PAD, ciY, infoW, 66, C.white, sec, 14);
      await rect(`CI-icon-${item.label}`, PAD + 14, ciY + 11, 44, 44, C.accentLight, sec, 12);
      await text(item.label, PAD + 74, ciY + 14, 11, 700, C.gray400, sec, `CI-lbl-${item.label}`);
      await text(item.value, PAD + 74, ciY + 34, 15, 600, C.black,   sec, `CI-val-${item.label}`);
      ciY += 80;
    }

    // Availability banner
    await rect("Avail-bg", PAD, ciY + 8, infoW, 80, C.accentLight, sec, 14);
    await ellipse("Avail-dot", PAD + 16, ciY + 28, 10, 10, C.green, sec);
    await text("Currently Available", PAD + 36, ciY + 26, 11, 700, C.accent, sec, "Avail-label");
    await text("2027년 상반기 프리랜서 프로젝트를 수락하고 있습니다.", PAD + 16, ciY + 48, 14, 400, C.gray600, sec, "Avail-desc");

    // Form card
    const formX = PAD + infoW + 72;
    const formW = W - PAD * 2 - infoW - 72;
    await rect("Form-card", formX, 36, formW, 728, C.gray50, sec, 24);
    await text("메시지 보내기", formX + 40, 72, 22, 800, C.black, sec, "Form-title");
    await text("모든 필드를 채워주세요. 빠르게 답변 드릴게요.", formX + 40, 104, 14, 400, C.gray400, sec, "Form-desc");

    const hw = Math.floor((formW - 80 - 14) / 2);
    const fields = [
      { label: "이름",          ph: "홍길동",                x: formX + 40,          yy: 148, w: hw },
      { label: "이메일",        ph: "you@example.com",        x: formX + 40 + hw + 14, yy: 148, w: hw },
      { label: "프로젝트 종류", ph: "예: UI/UX 디자인...",  x: formX + 40,          yy: 244, w: formW - 80 },
      { label: "예산 범위",     ph: "500만원 ~ 1,000만원",  x: formX + 40,          yy: 328, w: formW - 80 },
      { label: "내용",          ph: "프로젝트를 알려주세요", x: formX + 40,          yy: 412, w: formW - 80, h: 148 },
    ];
    for (const f of fields) {
      await text(f.label, f.x, f.yy, 12, 700, C.gray600, sec, `Flbl-${f.label}`);
      await rect(`Input-${f.label}`, f.x, f.yy + 18, f.w, (f as any).h || 48, C.white, sec, 12);
      await text(f.ph, f.x + 16, f.yy + 32, 14, 400, C.gray400, sec, `Fph-${f.label}`);
    }
    await rect("Submit", formX + 40, 620, formW - 80, 52, C.black, sec, 12);
    await text("메시지 보내기 →", formX + formW / 2 - 84, 634, 16, 700, C.white, sec, "Submit-txt");

    y += H;
  }

  // Location
  {
    const H = 260;
    const sec = await frame("Location", 0, y, W, H, C.white, page);
    await rect("Loc-card", PAD, 40, W - PAD * 2, 200, C.gray100, sec, 20);
    await ellipse("Ring-1", W / 2 - 60, 40 + 100 - 60, 120, 120, { r:0.910,g:0.910,b:0.910,a:0.4 }, sec);
    await ellipse("Ring-2", W / 2 - 100, 40 + 100 - 100, 200, 200, { r:0.910,g:0.910,b:0.910,a:0.24 }, sec);
    await text("Seoul, South Korea", W / 2 - 128, 134, 22, 800, C.black, sec, "City");
    await text("GMT+9  ·  KST", W / 2 - 56, 166, 14, 400, C.gray400, sec, "TZ");
    y += H;
  }

  y += await createCtaBand(page, y);
  y += await createFooter(page, y);

  await cmd("resize_node", { nodeId: page, width: W, height: y });
  console.log("  ✓ Contact done");
  return y;
}

// ── MAIN ──────────────────────────────────────────────────────
async function main() {
  console.log("Connecting to ws://localhost:3055 ...");
  await connect();
  console.log("Building portfolio frames...\n");

  const info = await cmd("get_document_info");
  console.log("Document:", info?.name ?? "(unknown)");

  let pageX = 0;
  const homeH   = await buildHome(pageX);     pageX += W + PAGE_GAP;
  const worksH  = await buildWorks(pageX);    pageX += W + PAGE_GAP;
  const aboutH  = await buildAbout(pageX);    pageX += W + PAGE_GAP;
  const contactH = await buildContact(pageX);

  console.log("\n✓ All 4 pages created!");
  console.log(`  Home: ${W} × ${homeH}px`);
  console.log(`  Works: ${W} × ${worksH}px`);
  console.log(`  About: ${W} × ${aboutH}px`);
  console.log(`  Contact: ${W} × ${contactH}px`);

  ws.close();
  process.exit(0);
}

main().catch((e) => { console.error("Error:", e); ws?.close(); process.exit(1); });
