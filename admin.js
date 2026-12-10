import { auth, db } from "./firebase.js";

const CDN = "https://www.gstatic.com/firebasejs/13.4.0/";
const { signOut, onAuthStateChanged } = await import(CDN + "firebase-auth.js");
const {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  writeBatch
} = await import(CDN + "firebase-firestore.js");

let allHeroes = [];
let searchFilter = '';

const accessDeniedSection = document.getElementById('accessDeniedSection');
const adminWorkspace = document.getElementById('adminWorkspace');
const accessStatusTitle = document.getElementById('accessStatusTitle');
const accessStatusDesc = document.getElementById('accessStatusDesc');
const adminUserInfo = document.getElementById('adminUserInfo');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');
const importProgress = document.getElementById('importProgress');

const ROLE_MAP = {
  'Tank': 'Танк',
  'Fighter': 'Боец',
  'Assassin': 'Убийца',
  'Mage': 'Маг',
  'Marksman': 'Стрелок',
  'Support': 'Поддержка',
  'tank': 'Танк',
  'fighter': 'Боец',
  'assassin': 'Убийца',
  'mage': 'Маг',
  'marksman': 'Стрелок',
  'support': 'Поддержка'
};

const LANE_MAP = {
  'Gold Lane': 'Золото',
  'EXP Lane': 'Опыт',
  'Mid Lane': 'Мид',
  'Jungle': 'Лес',
  'Roam': 'Роум',
  'gold lane': 'Золото',
  'exp lane': 'Опыт',
  'mid lane': 'Мид',
  'jungle': 'Лес',
  'roam': 'Роум',
  'Gold': 'Золото',
  'EXP': 'Опыт',
  'Mid': 'Мид'
};

// Официальные русские имена всех героев MLBB
const HERO_NAMES_RU = {
  "Aamon": "Эймон", "Akai": "Акай", "Aldous": "Алдос", "Alice": "Алиса",
  "Alpha": "Альфа", "Alucard": "Алукард", "Angela": "Ангела", "Argus": "Аргус",
  "Arlott": "Арлотт", "Atlas": "Атлас", "Aulus": "Аулус", "Aurora": "Аврора",
  "Badang": "Баданг", "Balmond": "Бальмонд", "Bane": "Бэйн", "Barats": "Баратс",
  "Baxia": "Баксий", "Beatrix": "Беатрис", "Belerick": "Белерик", "Benedetta": "Бенедетта",
  "Brody": "Броуди", "Bruno": "Бруно", "Carmilla": "Кармилла", "Cecilion": "Сесилион",
  "Chang'e": "Чан'э", "Chip": "Чип", "Chou": "Чу", "Cici": "Чичи",
  "Claude": "Клауд", "Clint": "Клинт", "Cyclops": "Циклоп", "Diggie": "Дигги",
  "Dyrroth": "Дариус", "Edith": "Эдит", "Esmeralda": "Эсмеральда", "Estes": "Эстес",
  "Eudora": "Эйдора", "Fanny": "Фанни", "Faramis": "Фарамис", "Floryn": "Флорин",
  "Franco": "Франко", "Fredrinn": "Фредринн", "Freya": "Фрейя", "Gatotkaca": "Гатоткача",
  "Gloo": "Глу", "Gord": "Горд", "Granger": "Грейнджер", "Grock": "Грок",
  "Guinevere": "Гвиневра", "Gusion": "Гусьон", "Hanabi": "Ханаби", "Hanzo": "Ханзо",
  "Harith": "Харит", "Harley": "Харли", "Hayabusa": "Хаябуса", "Helcurt": "Хелкарт",
  "Hilda": "Хильда", "Hirara": "Хирара", "Hylos": "Хилос", "Irithel": "Иритель",
  "Ixia": "Иксия", "Jawhead": "Кусака", "Johnson": "Джонсон", "Joy": "Джой",
  "Julian": "Джулиан", "Kadita": "Кадита", "Kagura": "Кагура", "Kaja": "Кайя",
  "Kalea": "Калея", "Karina": "Карина", "Karrie": "Кэрри", "Khaleed": "Халид",
  "Khufra": "Хуфра", "Kimmy": "Кимми", "Lancelot": "Ланселот", "Lapu-Lapu": "Лапу-Лапу",
  "Layla": "Лейла", "Leomord": "Леоморд", "Lesley": "Лесли", "Ling": "Линг",
  "Lolita": "Лолита", "Lukas": "Лукас", "Lunox": "Люнокс", "Luo Yi": "Ло Йи",
  "Lylia": "Лилия", "Martis": "Мартис", "Masha": "Маша", "Mathilda": "Матильда",
  "Melissa": "Мелисса", "Minotaur": "Минотавр", "Minsitthar": "Минситтар", "Miya": "Мия",
  "Moskov": "Москов", "Nana": "Нана", "Natalia": "Наталья", "Natan": "Натан",
  "Nolan": "Нолан", "Novaria": "Новария", "Odette": "Одетта", "Paquito": "Пакито",
  "Pharsa": "Фаша", "Phoveus": "Фовиус", "Popol and Kupa": "Пополь и Купа",
  "Rafaela": "Рафаэль", "Roger": "Роджер", "Ruby": "Руби", "Saber": "Сабер",
  "Selena": "Селена", "Silvanna": "Сильванна", "Sun": "Сан", "Suyou": "Су Ё",
  "Terizla": "Теризла", "Thamuz": "Тамуз", "Tigreal": "Тигрил", "Uranus": "Уранус",
  "Vale": "Вейл", "Valentina": "Валентина", "Valir": "Валир", "Vexana": "Вексана",
  "Wanwan": "Ванван", "Xavier": "Ксавьер", "Yin": "Инь", "Yi Sun-shin": "Ли Сун-син",
  "Yu Zhong": "Чонг", "Yve": "Ив", "Zhask": "Заск", "Zhuxin": "Чжусинь", "Zilong": "Зилонг",
  "Marcel": "Марсель", "Obsidia": "Обсидия", "Sora": "Сора", "X.Borg": "Икс.Борг", "Zetian": "Цзэтянь"
};

// Обратный словарь: Русское имя -> Английское название страницы на Liquipedia
const RU_TO_LIQUI = Object.fromEntries(
  Object.entries(HERO_NAMES_RU).map(([en, ru]) => [ru, en])
);

const SPEC_MAP_RU = {
  "Damage": "Урон",
  "Crowd Control": "Контроль",
  "Burst": "Взрывной урон",
  "Chase": "Погоня",
  "Poke": "Изнурение",
  "Reap": "Добивание",
  "Charge": "Натиск",
  "Regen": "Регенерация",
  "Guard": "Защита",
  "Initiator": "Инициация",
  "Support": "Поддержка",
  "Push": "Осада",
  "Magic Damage": "Маг. урон",
  "Control": "Контроль",
  "Finisher": "Добивание",
  "Mixed Damage": "Смешанный урон"
};

/** Нормализация ролей: строка/массив → массив русских названий */
function normalizeRoles(value) {
  if (value == null || value === '') return [];
  const parts = [];
  const push = (v) => {
    String(v).split(',').forEach(p => {
      const t = p.trim();
      if (t) parts.push(t);
    });
  };
  if (Array.isArray(value)) value.forEach(push);
  else push(value);

  const result = [];
  for (const p of parts) {
    const mapped = ROLE_MAP[p] || ROLE_MAP[p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()] || null;
    // уже русское?
    if (['Танк', 'Боец', 'Убийца', 'Маг', 'Стрелок', 'Поддержка'].includes(p)) {
      if (!result.includes(p)) result.push(p);
    } else if (mapped && !result.includes(mapped)) {
      result.push(mapped);
    }
  }
  return result;
}

/** Нормализация линий: строка/массив → массив русских названий */
function normalizeLanes(value) {
  if (value == null || value === '') return [];
  const parts = [];
  const push = (v) => {
    String(v).split(',').forEach(p => {
      const t = p.trim();
      if (t) parts.push(t);
    });
  };
  if (Array.isArray(value)) value.forEach(push);
  else push(value);

  const result = [];
  for (const p of parts) {
    const mapped = LANE_MAP[p] || LANE_MAP[p.toLowerCase()] || null;
    if (['Золото', 'Опыт', 'Мид', 'Лес', 'Роум'].includes(p)) {
      if (!result.includes(p)) result.push(p);
    } else if (mapped && !result.includes(mapped)) {
      result.push(mapped);
    }
  }
  return result;
}

function getRolesOf(hero) {
  if (Array.isArray(hero.roles) && hero.roles.length) return hero.roles;
  if (hero.role) return normalizeRoles(hero.role);
  return [];
}

function getLanesOf(hero) {
  if (Array.isArray(hero.lanes) && hero.lanes.length) return hero.lanes;
  if (hero.lane) return normalizeLanes(hero.lane);
  return [];
}

function formatRolesLanes(hero) {
  const roles = getRolesOf(hero);
  const lanes = getLanesOf(hero);
  return `${roles.join(' / ') || '—'} (${lanes.join(' / ') || '—'})`;
}

function stableHeroId(item) {
  if (item.uid && item.uid !== 'null' && String(item.uid).trim()) {
    return String(item.uid).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  }
  if (item.id && String(item.id).trim()) {
    return String(item.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  }
  const name = (item.hero_name || item.name || '').trim().toLowerCase();
  return name.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || null;
}

function translateSpecialty(specStr) {
  if (!specStr) return 'Универсал';
  let result = specStr;
  for (const [en, ru] of Object.entries(SPEC_MAP_RU)) {
    result = result.replace(new RegExp(en, 'gi'), ru);
  }
  return result;
}

async function translateTextToRu(text) {
  if (!text || !/[a-zA-Z]/.test(text)) return text;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ru&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (!res.ok) return text;
    const data = await res.json();
    return data[0].map(part => part[0]).join('');
  } catch {
    return text;
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

function getSelectedMulti(selectEl) {
  return Array.from(selectEl.selectedOptions).map(o => o.value).filter(Boolean);
}

function setSelectedMulti(selectEl, values) {
  const set = new Set(Array.isArray(values) ? values : (values ? [values] : []));
  Array.from(selectEl.options).forEach(opt => {
    opt.selected = set.has(opt.value);
  });
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    accessStatusTitle.textContent = 'Доступ запрещён';
    accessStatusDesc.textContent = 'Войдите в аккаунт администратора на главной странице.';
    adminWorkspace.classList.add('hidden');
    accessDeniedSection.classList.remove('hidden');
    return;
  }

  const userSnap = await getDoc(doc(db, 'users', user.uid));
  if (!userSnap.exists() || userSnap.data().role !== 'admin') {
    accessStatusTitle.textContent = 'Недостаточно прав';
    accessStatusDesc.textContent = 'Ваш аккаунт не имеет роли администратора (admin).';
    adminWorkspace.classList.add('hidden');
    accessDeniedSection.classList.remove('hidden');
    return;
  }

  const username = userSnap.data().username || user.email;
  adminUserInfo.innerHTML = `${username} <strong>(Админ)</strong>`;
  adminUserInfo.classList.remove('hidden');
  adminLogoutBtn.classList.remove('hidden');

  accessDeniedSection.classList.add('hidden');
  adminWorkspace.classList.remove('hidden');
  await loadHeroes();
});

adminLogoutBtn.addEventListener('click', async () => {
  await signOut(auth);
  window.location.href = 'index.html';
});

async function loadHeroes() {
  const snap = await getDocs(collection(db, 'heroes'));
  allHeroes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  allHeroes.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru'));
  renderAdminList();
}

function renderAdminList() {
  const listEl = document.getElementById('adminHeroesList');
  const countEl = document.getElementById('adminTotalCount');
  const q = searchFilter.trim().toLowerCase();

  const filtered = allHeroes.filter(h => {
    if (!q) return true;
    const roles = getRolesOf(h).join(' ').toLowerCase();
    const lanes = getLanesOf(h).join(' ').toLowerCase();
    return (h.name || '').toLowerCase().includes(q) ||
      roles.includes(q) ||
      lanes.includes(q) ||
      (h.title || '').toLowerCase().includes(q);
  });

  countEl.textContent = allHeroes.length;
  listEl.innerHTML = '';

  if (filtered.length === 0) {
    listEl.innerHTML = '<p style="color: var(--text-muted); padding: 16px 0;">Герои не найдены.</p>';
    return;
  }

  filtered.forEach(hero => {
    const item = document.createElement('div');
    item.className = 'admin-item';

    const left = document.createElement('div');
    left.className = 'admin-item-left';

    const previewImg = hero.posterImage || hero.image;
    if (previewImg) {
      const img = document.createElement('img');
      img.src = previewImg;
      img.alt = hero.name;
      img.className = 'admin-thumb';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => {
        img.replaceWith(Object.assign(document.createElement('div'), {
          className: 'admin-thumb',
          textContent: (hero.name || '?').charAt(0)
        }));
      };
      left.appendChild(img);
    } else {
      const thumb = document.createElement('div');
      thumb.className = 'admin-thumb';
      thumb.textContent = (hero.name || '?').charAt(0);
      left.appendChild(thumb);
    }

    const info = document.createElement('div');
    info.className = 'admin-item-info';
    const hdTag = hero.posterImage ? ' · <span style="color:#38bdf8;">HD</span>' : '';
    info.innerHTML = `
      <strong>${hero.name || '—'}</strong>
      <span>${hero.title || ''} · ${formatRolesLanes(hero)}${hdTag}</span>
    `;
    left.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-edit';
    editBtn.textContent = 'Изменить';
    editBtn.onclick = () => startEditHero(hero);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-delete';
    delBtn.textContent = 'Удалить';
    delBtn.onclick = () => removeHero(hero);

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    item.appendChild(left);
    item.appendChild(actions);
    listEl.appendChild(item);
  });
}

// Загрузка фото с компьютера
document.getElementById('heroImageFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 220;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      document.getElementById('heroImage').value = canvas.toDataURL('image/webp', 0.8);
      showToast('Картинка сжата и готова к сохранению!');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

/**
 * Upsert героев: новые добавляются, существующие обновляются.
 * Стабильный ID: uid / id / slug(name).
 * Возвращает статистику { added, updated, skipped, errors }.
 */
async function saveHeroesBatch(heroesArray) {
  const byId = new Map(allHeroes.map(h => [h.id, h]));
  const byName = new Map(allHeroes.map(h => [(h.name || '').toLowerCase(), h]));

  let added = 0;
  let updated = 0;
  let skipped = 0;
  const errors = [];

  // Группируем операции
  const ops = [];

  for (const hero of heroesArray) {
    if (!hero || !hero.name) {
      skipped++;
      continue;
    }

    const roles = normalizeRoles(hero.roles != null ? hero.roles : hero.role);
    const lanes = normalizeLanes(hero.lanes != null ? hero.lanes : hero.lane);

    const payload = {
      name: hero.name,
      title: hero.title || '',
      role: roles[0] || hero.role || 'Боец',
      lane: lanes[0] || hero.lane || 'Опыт',
      roles,
      lanes,
      specialty: hero.specialty || 'Универсал',
      difficulty: Number(hero.difficulty) || 2,
      image: hero.image || '',
      posterImage: hero.posterImage || '',
      description: hero.description || '',
      skills: Array.isArray(hero.skills) ? hero.skills : [],
      enName: hero.enName || '',
      uid: hero.uid || ''
    };

    let targetId = hero._docId || null;
    let existing = targetId ? byId.get(targetId) : null;

    if (!existing && payload.name) {
      existing = byName.get(payload.name.toLowerCase()) || null;
      if (existing) targetId = existing.id;
    }

    if (!targetId) {
      targetId = doc(collection(db, 'heroes')).id;
    }

    ops.push({ targetId, payload, isUpdate: !!existing });
  }

  // Firestore batch limit ~500; используем 400
  let batch = writeBatch(db);
  let count = 0;

  for (let i = 0; i < ops.length; i++) {
    const { targetId, payload, isUpdate } = ops[i];
    try {
      const ref = doc(db, 'heroes', targetId);
      if (isUpdate) {
        // merge: сохраняем поля, которых нет в payload (если были вручную)
        batch.set(ref, payload, { merge: true });
        updated++;
      } else {
        batch.set(ref, payload);
        added++;
      }
      count++;
      if (count === 400 || i === ops.length - 1) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    } catch (err) {
      errors.push(`${payload.name}: ${err.message}`);
      skipped++;
    }
  }

  const msg = `Добавлено: ${added}, обновлено: ${updated}, пропущено: ${skipped}` +
    (errors.length ? `. Ошибок: ${errors.length}` : '');
  importProgress.textContent = msg;
  if (errors.length) {
    console.warn('Import errors:', errors);
    showToast(`Импорт с ошибками: ${errors.length}`);
  } else {
    showToast(`Импорт: +${added} / ↑${updated}`);
  }
  await loadHeroes();
  return { added, updated, skipped, errors };
}

// Импорт из API с официальными русскими именами
document.getElementById('autoImportBtn').addEventListener('click', async () => {
  const btn = document.getElementById('autoImportBtn');
  btn.disabled = true;
  importProgress.textContent = 'Скачиваем героев и портреты из MLBB API...';

  try {
    const url = 'https://raw.githubusercontent.com/p3hndrx/MLBB-API/main/v1/hero-meta-final.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Не удалось загрузить данные');
    const json = await res.json();
    const rawList = Array.isArray(json) ? json : (json.data || []);

    const mapped = rawList
      .filter(item => item.hero_name && item.hero_name !== 'None')
      .map(item => {
        const enName = item.hero_name.trim();
        const ruName = HERO_NAMES_RU[enName] || enName;
        const roles = normalizeRoles(item.class);
        const lanes = normalizeLanes(item.laning);
        const specStr = Array.isArray(item.speciality)
          ? item.speciality.join(' / ')
          : (item.speciality || 'Универсал');
        const skillsList = Array.isArray(item.skills)
          ? item.skills.map(s => s.skill_name).filter(Boolean)
          : [];

        const portrait = (item.portrait && item.portrait !== 'null') ? item.portrait : '';
        const docId = stableHeroId(item);

        return {
          _docId: docId,
          name: ruName,
          enName,
          uid: item.uid || '',
          title: item.title && item.title !== enName
            ? item.title
            : `${roles[0] || 'Герой'} Земли Рассвета`,
          role: roles[0] || 'Боец',
          lane: lanes[0] || 'Опыт',
          roles,
          lanes,
          specialty: translateSpecialty(specStr),
          difficulty: Number(item.difficulty) || 2,
          image: portrait,
          posterImage: '',
          description: item.lore || `Герой Mobile Legends: Bang Bang класса ${roles.join(' / ') || roles[0] || enName}.`,
          skills: skillsList
        };
      });

    await saveHeroesBatch(mapped);
  } catch (err) {
    importProgress.textContent = 'Ошибка автозагрузки: ' + err.message;
    showToast('Ошибка импорта');
  } finally {
    btn.disabled = false;
  }
});

/**
 * Одним кликом проставляет roles/lanes всем героям в базе
 * по данным MLBB API (сопоставление по EN/RU имени).
 * Имена, описания, картинки не трогает.
 */
document.getElementById('fixRolesLanesBtn').addEventListener('click', async () => {
  const btn = document.getElementById('fixRolesLanesBtn');
  if (allHeroes.length === 0) {
    importProgress.textContent = 'Сначала загрузите героев в базу.';
    return;
  }

  btn.disabled = true;
  importProgress.textContent = 'Скачиваем роли и линии из MLBB API...';

  try {
    const url = 'https://raw.githubusercontent.com/p3hndrx/MLBB-API/main/v1/hero-meta-final.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Не удалось загрузить API');
    const json = await res.json();
    const rawList = Array.isArray(json) ? json : (json.data || []);

    // карта: английское имя (lower) → { roles, lanes }
    // и русское имя (lower) → то же
    const byEn = new Map();
    const byRu = new Map();

    for (const item of rawList) {
      if (!item.hero_name || item.hero_name === 'None') continue;
      const enName = item.hero_name.trim();
      const roles = normalizeRoles(item.class);
      const lanes = normalizeLanes(item.laning);
      if (!roles.length && !lanes.length) continue;
      const payload = { roles, lanes, role: roles[0] || 'Боец', lane: lanes[0] || 'Опыт', enName };
      byEn.set(enName.toLowerCase(), payload);
      const ru = HERO_NAMES_RU[enName];
      if (ru) byRu.set(ru.toLowerCase(), payload);
    }

    let updated = 0;
    let notFound = 0;
    let unchanged = 0;

    for (let i = 0; i < allHeroes.length; i++) {
      const hero = allHeroes[i];
      const keyRu = (hero.name || '').toLowerCase();
      const keyEn = (hero.enName || RU_TO_LIQUI[hero.name] || '').toLowerCase();

      const meta = byRu.get(keyRu) || byEn.get(keyEn) || byEn.get(keyRu) || null;

      if (!meta) {
        notFound++;
        continue;
      }

      const oldRoles = getRolesOf(hero).join(',');
      const oldLanes = getLanesOf(hero).join(',');
      const newRoles = meta.roles.join(',');
      const newLanes = meta.lanes.join(',');

      if (oldRoles === newRoles && oldLanes === newLanes && Array.isArray(hero.roles) && Array.isArray(hero.lanes)) {
        unchanged++;
        continue;
      }

      importProgress.textContent = `Роли/линии: ${i + 1}/${allHeroes.length} — ${hero.name} → ${meta.roles.join('/') } (${meta.lanes.join('/')})`;

      await updateDoc(doc(db, 'heroes', hero.id), {
        roles: meta.roles,
        lanes: meta.lanes,
        role: meta.role,
        lane: meta.lane,
        enName: meta.enName || hero.enName || ''
      });
      updated++;
    }

    importProgress.textContent =
      `Готово! Обновлено: ${updated}, без изменений: ${unchanged}, не найдено в API: ${notFound}`;
    showToast(`Роли и линии обновлены: ${updated}`);
    await loadHeroes();
  } catch (err) {
    importProgress.textContent = 'Ошибка: ' + err.message;
    showToast('Не удалось обновить роли/линии');
  } finally {
    btn.disabled = false;
  }
});

// Полная русификация уже загруженных в Firestore героев
document.getElementById('translateAllBtn').addEventListener('click', async () => {
  const btn = document.getElementById('translateAllBtn');
  if (allHeroes.length === 0) {
    importProgress.textContent = 'Сначала загрузите героев в базу.';
    return;
  }

  btn.disabled = true;
  let updatedCount = 0;

  try {
    for (let i = 0; i < allHeroes.length; i++) {
      const hero = allHeroes[i];
      const ruName = HERO_NAMES_RU[hero.name] || hero.name;
      const ruSpec = translateSpecialty(hero.specialty);

      const needTranslateTitle = /[a-zA-Z]/.test(hero.title || '');
      const needTranslateDesc = /[a-zA-Z]/.test(hero.description || '');
      const needTranslateSkills = (hero.skills || []).some(s => /[a-zA-Z]/.test(s));

      // также нормализуем roles/lanes если их ещё нет
      const roles = getRolesOf(hero);
      const lanes = getLanesOf(hero);

      if (
        ruName === hero.name &&
        ruSpec === hero.specialty &&
        !needTranslateTitle &&
        !needTranslateDesc &&
        !needTranslateSkills &&
        Array.isArray(hero.roles) &&
        Array.isArray(hero.lanes)
      ) {
        continue;
      }

      importProgress.textContent = `Русификация: ${i + 1} из ${allHeroes.length} (${ruName})...`;

      let ruTitle = hero.title;
      if (hero.title === hero.name) {
        ruTitle = `${roles[0] || hero.role || 'Герой'} Земли Рассвета`;
      } else if (needTranslateTitle) {
        ruTitle = await translateTextToRu(hero.title);
      }

      const ruDesc = needTranslateDesc ? await translateTextToRu(hero.description) : hero.description;

      let ruSkills = hero.skills || [];
      if (needTranslateSkills && ruSkills.length > 0) {
        const joined = ruSkills.join(' | ');
        const translatedJoined = await translateTextToRu(joined);
        ruSkills = translatedJoined.split('|').map(s => s.trim()).filter(Boolean);
      }

      await updateDoc(doc(db, 'heroes', hero.id), {
        name: ruName,
        title: ruTitle,
        specialty: ruSpec,
        description: ruDesc,
        skills: ruSkills,
        roles,
        lanes,
        role: roles[0] || hero.role || 'Боец',
        lane: lanes[0] || hero.lane || 'Опыт'
      });

      updatedCount++;
    }

    importProgress.textContent = `Готово! Русифицировано героев: ${updatedCount}.`;
    showToast('Вся база успешно переведена на русский!');
    await loadHeroes();
  } catch (err) {
    importProgress.textContent = 'Ошибка при переводе: ' + err.message;
  } finally {
    btn.disabled = false;
  }
});

// Импорт из JSON
document.getElementById('jsonFileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : (data.data || []);
    // если формат API — прогоняем через маппинг
    const looksLikeApi = list.some(x => x.hero_name);
    if (looksLikeApi) {
      const mapped = list
        .filter(item => item.hero_name && item.hero_name !== 'None')
        .map(item => {
          const enName = item.hero_name.trim();
          const ruName = HERO_NAMES_RU[enName] || enName;
          const roles = normalizeRoles(item.class);
          const lanes = normalizeLanes(item.laning);
          const skillsList = Array.isArray(item.skills)
            ? item.skills.map(s => s.skill_name || s).filter(Boolean)
            : [];
          return {
            _docId: stableHeroId(item),
            name: ruName,
            enName,
            uid: item.uid || '',
            title: item.title || `${roles[0] || 'Герой'} Земли Рассвета`,
            role: roles[0] || 'Боец',
            lane: lanes[0] || 'Опыт',
            roles,
            lanes,
            specialty: translateSpecialty(
              Array.isArray(item.speciality) ? item.speciality.join(' / ') : (item.speciality || 'Универсал')
            ),
            difficulty: Number(item.difficulty) || 2,
            image: item.portrait || item.image || '',
            posterImage: item.posterImage || '',
            description: item.lore || item.description || '',
            skills: skillsList
          };
        });
      await saveHeroesBatch(mapped);
    } else {
      await saveHeroesBatch(list);
    }
  } catch (err) {
    importProgress.textContent = 'Ошибка чтения JSON: ' + err.message;
  }
  e.target.value = '';
});

// Очистка базы
document.getElementById('clearAllBtn').addEventListener('click', async () => {
  if (!confirm(`Вы уверены, что хотите удалить ВСЕХ (${allHeroes.length}) героев из базы?`)) return;
  importProgress.textContent = 'Удаление всех записей...';
  let batch = writeBatch(db);
  let c = 0;
  for (let i = 0; i < allHeroes.length; i++) {
    batch.delete(doc(db, 'heroes', allHeroes[i].id));
    c++;
    if (c === 400 || i === allHeroes.length - 1) {
      await batch.commit();
      batch = writeBatch(db);
      c = 0;
    }
  }
  importProgress.textContent = 'База полностью очищена.';
  await loadHeroes();
});

// Форма одиночного добавления / редактирования
const adminHeroForm = document.getElementById('adminHeroForm');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formHeading = document.getElementById('formHeading');
const saveHeroBtn = document.getElementById('saveHeroBtn');
const heroRoleSelect = document.getElementById('heroRole');
const heroLaneSelect = document.getElementById('heroLane');

function resetFormState() {
  adminHeroForm.reset();
  document.getElementById('editHeroId').value = '';
  // сброс multi-select
  setSelectedMulti(heroRoleSelect, []);
  setSelectedMulti(heroLaneSelect, []);
  formHeading.textContent = 'Добавить нового героя';
  saveHeroBtn.textContent = 'Добавить в базу';
  cancelEditBtn.classList.add('hidden');
}

function startEditHero(hero) {
  document.getElementById('editHeroId').value = hero.id;
  document.getElementById('heroName').value = hero.name || '';
  document.getElementById('heroTitle').value = hero.title || '';
  setSelectedMulti(heroRoleSelect, getRolesOf(hero));
  setSelectedMulti(heroLaneSelect, getLanesOf(hero));
  document.getElementById('heroSpec').value = hero.specialty || '';
  document.getElementById('heroDiff').value = hero.difficulty || 1;
  document.getElementById('heroImage').value = hero.image || '';
  const posterInput = document.getElementById('heroPosterImage');
  if (posterInput) posterInput.value = hero.posterImage || '';
  document.getElementById('heroDesc').value = hero.description || '';
  document.getElementById('heroSkills').value = (hero.skills || []).join(', ');

  formHeading.textContent = `Редактирование: ${hero.name}`;
  saveHeroBtn.textContent = 'Сохранить изменения';
  cancelEditBtn.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

cancelEditBtn.addEventListener('click', resetFormState);

async function removeHero(hero) {
  if (!confirm(`Точно удалить героя «${hero.name}» из базы?`)) return;
  await deleteDoc(doc(db, 'heroes', hero.id));
  if (document.getElementById('editHeroId').value === hero.id) {
    resetFormState();
  }
  showToast(`Герой ${hero.name} удалён`);
  await loadHeroes();
}

adminHeroForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('editHeroId').value;
  const skillsRaw = document.getElementById('heroSkills').value;
  const posterInput = document.getElementById('heroPosterImage');

  const roles = getSelectedMulti(heroRoleSelect);
  const lanes = getSelectedMulti(heroLaneSelect);

  if (roles.length === 0) {
    showToast('Выберите хотя бы одну роль');
    return;
  }
  if (lanes.length === 0) {
    showToast('Выберите хотя бы одну линию');
    return;
  }

  const heroData = {
    name: document.getElementById('heroName').value.trim(),
    title: document.getElementById('heroTitle').value.trim(),
    role: roles[0],
    lane: lanes[0],
    roles,
    lanes,
    specialty: document.getElementById('heroSpec').value.trim() || 'Универсал',
    difficulty: Number(document.getElementById('heroDiff').value),
    image: document.getElementById('heroImage').value.trim(),
    posterImage: posterInput ? posterInput.value.trim() : '',
    description: document.getElementById('heroDesc').value.trim(),
    skills: skillsRaw ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean) : []
  };

  if (editId) {
    await updateDoc(doc(db, 'heroes', editId), heroData);
    showToast('Герой обновлён!');
  } else {
    await addDoc(collection(db, 'heroes'), heroData);
    showToast('Новый герой добавлен!');
  }

  resetFormState();
  await loadHeroes();
});

document.getElementById('adminSearch').addEventListener('input', (e) => {
  searchFilter = e.target.value;
  renderAdminList();
});

// Массовая загрузка вертикальных HD-портретов с Liquipedia (только в поле posterImage)
const fetchHdPostersBtn = document.getElementById('fetchHdPostersBtn');
if (fetchHdPostersBtn) {
  fetchHdPostersBtn.addEventListener('click', async () => {
    if (!allHeroes.length) {
      showToast('Сначала загрузите героев в базу!');
      return;
    }
    fetchHdPostersBtn.disabled = true;
    importProgress.textContent = 'Читаем карточки героев с Liquipedia (133 героя)...';
    let updatedCount = 0;

    try {
      const heroEntries = allHeroes.map(hero => ({
        hero,
        enName: hero.enName || RU_TO_LIQUI[hero.name] || hero.name
      }));

      const titleToFile = {};
      const chunkSize = 35;

      // 1. Читаем wikitext инфобокса со страницы каждого героя
      for (let i = 0; i < heroEntries.length; i += chunkSize) {
        const chunk = heroEntries.slice(i, i + chunkSize);
        const titlesParam = chunk.map(item => item.enName).join('|');
        const url = `https://liquipedia.net/mobilelegends/api.php?action=query&titles=${encodeURIComponent(titlesParam)}&prop=revisions&rvprop=content&rvslots=main&format=json&origin=*`;

        const res = await fetch(url);
        const data = await res.json();
        const pages = (data.query && data.query.pages) || {};

        for (const pageId of Object.keys(pages)) {
          const page = pages[pageId];
          const rev = page.revisions && page.revisions[0];
          const content = rev && rev.slots && rev.slots.main ? rev.slots.main['*'] : (rev ? rev['*'] : '');
          if (!content) continue;

          const match = content.match(/\|\s*image\s*=\s*([^\n\|\}]+)/i);
          let fileName = match ? match[1].trim().replace(/^File:/i, '').trim() : '';
          if (!fileName) {
            fileName = `${page.title.replace(/ /g, '_')}_infobox.png`;
          }
          titleToFile[page.title.toLowerCase()] = 'File:' + fileName;
        }
      }

      // 2. Получаем прямые URL для всех найденных файлов
      const uniqueFiles = [...new Set(Object.values(titleToFile))];
      const fileToUrl = {};

      for (let i = 0; i < uniqueFiles.length; i += chunkSize) {
        const chunkFiles = uniqueFiles.slice(i, i + chunkSize);
        const filesParam = chunkFiles.join('|');
        const url = `https://liquipedia.net/mobilelegends/api.php?action=query&titles=${encodeURIComponent(filesParam)}&prop=imageinfo&iiprop=url&format=json&origin=*`;

        const res = await fetch(url);
        const data = await res.json();
        const pages = (data.query && data.query.pages) || {};

        for (const pageId of Object.keys(pages)) {
          const page = pages[pageId];
          if (page.imageinfo && page.imageinfo[0] && page.imageinfo[0].url) {
            fileToUrl[page.title.toLowerCase()] = page.imageinfo[0].url;
          }
        }
      }

      // 3. Сохраняем прямые ссылки в поле posterImage
      for (let i = 0; i < heroEntries.length; i++) {
        const { hero, enName } = heroEntries[i];
        const fileTitle = titleToFile[enName.toLowerCase()];
        const posterUrl = fileTitle ? fileToUrl[fileTitle.toLowerCase()] : null;

        if (posterUrl && hero.posterImage !== posterUrl) {
          await updateDoc(doc(db, 'heroes', hero.id), { posterImage: posterUrl });
          updatedCount++;
        }
        if (i % 10 === 0) {
          importProgress.textContent = `Обновление HD-портретов: ${i + 1} из ${heroEntries.length}...`;
        }
      }

      importProgress.textContent = `Готово! Загружено HD-портретов: ${updatedCount}`;
      showToast(`Обновлено HD-портретов: ${updatedCount}`);
      await loadHeroes();
    } catch (err) {
      console.error(err);
      importProgress.textContent = 'Ошибка при загрузке с Liquipedia: ' + err.message;
      showToast('Ошибка загрузки HD-портретов');
    } finally {
      fetchHdPostersBtn.disabled = false;
    }
  });
}
