import { auth, db } from "./firebase.js";

const CDN = "https://www.gstatic.com/firebasejs/13.4.0/";
const {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} = await import(CDN + "firebase-auth.js");

const {
  collection,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  getDoc,
  query,
  where
} = await import(CDN + "firebase-firestore.js");

const ROLE_COLORS = {
  'Танк': '#3b82f6',
  'Боец': '#f97316',
  'Убийца': '#a855f7',
  'Маг': '#06b6d4',
  'Стрелок': '#eab308',
  'Поддержка': '#22c55e'
};

/** Совместимость: роль/линия могут быть строкой или массивом */
function normalizeToArray(value) {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) {
    return value.flatMap(v => String(v).split(',')).map(s => s.trim()).filter(Boolean);
  }
  return String(value).split(',').map(s => s.trim()).filter(Boolean);
}

function getRolesOf(hero) {
  if (Array.isArray(hero.roles) && hero.roles.length) return hero.roles;
  return normalizeToArray(hero.role);
}

function getLanesOf(hero) {
  if (Array.isArray(hero.lanes) && hero.lanes.length) return hero.lanes;
  return normalizeToArray(hero.lane);
}

function primaryRole(hero) {
  const roles = getRolesOf(hero);
  return roles[0] || hero.role || 'Боец';
}



// Словари перевода интерфейса и игровых терминов (RU / EN)
const UI_DICT = {
  ru: {
    headerSub: 'Mobile Legends: Bang Bang — Герои',
    adminBtn: 'Админ-панель',
    loginBtn: 'Войти / Регистрация',
    logoutBtn: 'Выйти',
    roleAdmin: 'Админ',
    roleUser: 'Игрок',
    bannerTitle: 'Библиотека персонажей',
    bannerDesc: 'Выберите роль, линию или найдите героя по имени',
    searchPlaceholder: 'Поиск героя...',
    roleLabel: 'Роль:',
    laneLabel: 'Линия:',
    allBtn: 'Все',
    favBtn: '★ Избранное',
    foundCount: (n) => `Найдено героев: ${n}`,
    emptyState: 'По вашему запросу герои не найдены.',
    footerText: 'MLBB Codex — фанатский справочник по Mobile Legends: Bang Bang.',
    specLabel: 'Специализация',
    diffLabel: 'Сложность',
    skillsTitle: 'Навыки',
    roles: { 'Танк': 'Танк', 'Боец': 'Боец', 'Убийца': 'Убийца', 'Маг': 'Маг', 'Стрелок': 'Стрелок', 'Поддержка': 'Поддержка' },
    lanes: { 'Золото': 'Золото', 'Опыт': 'Опыт', 'Мид': 'Мид', 'Лес': 'Лес', 'Роум': 'Роум' },
    tabLogin: 'Вход',
    tabRegister: 'Регистрация',
    loginLabel: 'Email или логин',
    emailLabel: 'Email *',
    regUserLabel: 'Логин (имя пользователя) *',
    passLabel: 'Пароль (минимум 6 символов)',
    passConfirmLabel: 'Повторите пароль',
    submitLogin: 'Войти',
    submitRegister: 'Зарегистрироваться'
  },
  en: {
    headerSub: 'Mobile Legends: Bang Bang — Heroes',
    adminBtn: 'Admin Panel',
    loginBtn: 'Sign In / Register',
    logoutBtn: 'Logout',
    roleAdmin: 'Admin',
    roleUser: 'Player',
    bannerTitle: 'Hero Library',
    bannerDesc: 'Choose a role, lane, or search for a hero by name',
    searchPlaceholder: 'Search hero...',
    roleLabel: 'Role:',
    laneLabel: 'Lane:',
    allBtn: 'All',
    favBtn: '★ Favorites',
    foundCount: (n) => `Heroes found: ${n}`,
    emptyState: 'No heroes match your search.',
    footerText: 'MLBB Codex — fan guide for Mobile Legends: Bang Bang.',
    specLabel: 'Specialty',
    diffLabel: 'Difficulty',
    skillsTitle: 'Skills',
    roles: { 'Танк': 'Tank', 'Боец': 'Fighter', 'Убийца': 'Assassin', 'Маг': 'Mage', 'Стрелок': 'Marksman', 'Поддержка': 'Support' },
    lanes: { 'Золото': 'Gold Lane', 'Опыт': 'EXP Lane', 'Мид': 'Mid Lane', 'Лес': 'Jungle', 'Роум': 'Roam' },
    tabLogin: 'Sign In',
    tabRegister: 'Register',
    loginLabel: 'Email or Username',
    emailLabel: 'Email *',
    regUserLabel: 'Username *',
    passLabel: 'Password (min 6 chars)',
    passConfirmLabel: 'Confirm Password',
    submitLogin: 'Sign In',
    submitRegister: 'Create Account'
  }
};

const RU_TO_EN_NAMES = {
  "Эймон": "Aamon", "Акай": "Akai", "Алдос": "Aldous", "Алиса": "Alice",
  "Альфа": "Alpha", "Алукард": "Alucard", "Ангела": "Angela", "Аргус": "Argus",
  "Арлотт": "Arlott", "Атлас": "Atlas", "Аулус": "Aulus", "Аврора": "Aurora",
  "Баданг": "Badang", "Бальмонд": "Balmond", "Бэйн": "Bane", "Баратс": "Barats",
  "Баксий": "Baxia", "Беатрис": "Beatrix", "Белерик": "Belerick", "Бенедетта": "Benedetta",
  "Броуди": "Brody", "Бруно": "Bruno", "Кармилла": "Carmilla", "Сесилион": "Cecilion",
  "Чан'э": "Chang'e", "Чип": "Chip", "Чу": "Chou", "Чичи": "Cici",
  "Клауд": "Claude", "Клинт": "Clint", "Циклоп": "Cyclops", "Дигги": "Diggie",
  "Дариус": "Dyrroth", "Эдит": "Edith", "Эсмеральда": "Esmeralda", "Эстес": "Estes",
  "Эйдора": "Eudora", "Фанни": "Fanny", "Фарамис": "Faramis", "Флорин": "Floryn",
  "Франко": "Franco", "Фредринн": "Fredrinn", "Фрейя": "Freya", "Гатоткача": "Gatotkaca",
  "Глу": "Gloo", "Горд": "Gord", "Грейнджер": "Granger", "Грок": "Grock",
  "Гвиневра": "Guinevere", "Гусьон": "Gusion", "Ханаби": "Hanabi", "Ханзо": "Hanzo",
  "Харит": "Harith", "Харли": "Harley", "Хаябуса": "Hayabusa", "Хелкарт": "Helcurt",
  "Хильда": "Hilda", "Хирара": "Hirara", "Хилос": "Hylos", "Иритель": "Irithel",
  "Иксия": "Ixia", "Кусака": "Jawhead", "Джонсон": "Johnson", "Джой": "Joy",
  "Джулиан": "Julian", "Кадита": "Kadita", "Кагура": "Kagura", "Кайя": "Kaja",
  "Калея": "Kalea", "Карина": "Karina", "Кэрри": "Karrie", "Халид": "Khaleed",
  "Хуфра": "Khufra", "Кимми": "Kimmy", "Ланселот": "Lancelot", "Лапу-Лапу": "Lapu-Lapu",
  "Лейла": "Layla", "Леоморд": "Leomord", "Лесли": "Lesley", "Линг": "Ling",
  "Лолита": "Lolita", "Лукас": "Lukas", "Люнокс": "Lunox", "Ло Йи": "Luo Yi",
  "Лилия": "Lylia", "Мартис": "Martis", "Маша": "Masha", "Матильда": "Mathilda",
  "Мелисса": "Melissa", "Минотавр": "Minotaur", "Минситтар": "Minsitthar", "Мия": "Miya",
  "Москов": "Moskov", "Нана": "Nana", "Наталья": "Natalia", "Натан": "Natan",
  "Нолан": "Nolan", "Новария": "Novaria", "Одетта": "Odette", "Пакито": "Paquito",
  "Фаша": "Pharsa", "Фовиус": "Phoveus", "Пополь и Купа": "Popol and Kupa",
  "Рафаэль": "Rafaela", "Роджер": "Roger", "Руби": "Ruby", "Сабер": "Saber",
  "Селена": "Selena", "Сильванна": "Silvanna", "Сан": "Sun", "Су Ё": "Suyou",
  "Теризла": "Terizla", "Тамуз": "Thamuz", "Тигрил": "Tigreal", "Уранус": "Uranus",
  "Вейл": "Vale", "Валентина": "Valentina", "Валир": "Valir", "Вексана": "Vexana",
  "Ванван": "Wanwan", "Ксавьер": "Xavier", "Инь": "Yin", "Ли Сун-син": "Yi Sun-shin",
  "Чонг": "Yu Zhong", "Ив": "Yve", "Заск": "Zhask", "Чжусинь": "Zhuxin", "Зилонг": "Zilong",
  "Марсель": "Marcel", "Обсидия": "Obsidia", "Сора": "Sora", "Икс.Борг": "X.Borg", "Цзэтянь": "Zetian"
};

const EN_TO_RU_NAMES = Object.fromEntries(
  Object.entries(RU_TO_EN_NAMES).map(([ru, en]) => [en, ru])
);

const RU_TO_EN_SPEC = {
  "Урон": "Damage", "Контроль": "Crowd Control", "Взрывной урон": "Burst",
  "Погоня": "Chase", "Изнурение": "Poke", "Добивание": "Reap",
  "Натиск": "Charge", "Регенерация": "Regen", "Защита": "Guard",
  "Инициация": "Initiator", "Поддержка": "Support", "Осада": "Push",
  "Маг. урон": "Magic Damage", "Смешанный урон": "Mixed Damage", "Универсал": "Versatile"
};

const EN_TO_RU_SPEC = {
  "Damage": "Урон", "Crowd Control": "Контроль", "Burst": "Взрывной урон",
  "Chase": "Погоня", "Poke": "Изнурение", "Reap": "Добивание",
  "Charge": "Натиск", "Regen": "Регенерация", "Guard": "Защита",
  "Initiator": "Инициация", "Support": "Поддержка", "Push": "Осада",
  "Magic Damage": "Маг. урон", "Control": "Контроль", "Finisher": "Добивание",
  "Mixed Damage": "Смешанный урон"
};

let currentLang = localStorage.getItem('mlbb_lang') || 'ru';
let allHeroes = [];
let currentUser = null;
let currentUserProfile = null;
let isAdmin = false;
let favoriteIds = [];
let isRegisterMode = false;
let currentRole = 'all';
let currentLane = 'all';
let searchQuery = '';

const heroesGrid = document.getElementById('heroesGrid');
const heroesCount = document.getElementById('heroesCount');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalBody = document.getElementById('modalBody');

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

// Получить локализованные поля героя для текущего языка
function getHeroLocalized(hero) {
  const roles = getRolesOf(hero);
  const lanes = getLanesOf(hero);

  if (currentLang === 'ru') {
    let ruSpec = hero.specialty || 'Универсал';
    for (const [en, ru] of Object.entries(EN_TO_RU_SPEC)) {
      ruSpec = ruSpec.replace(new RegExp(en, 'gi'), ru);
    }
    const roleLabels = roles.map(r => UI_DICT.ru.roles[r] || r);
    const laneLabels = lanes.map(l => UI_DICT.ru.lanes[l] || l);
    return {
      name: EN_TO_RU_NAMES[hero.name] || hero.name,
      title: hero.title,
      role: roleLabels.join(' / ') || (UI_DICT.ru.roles[hero.role] || hero.role || ''),
      roles: roleLabels,
      lane: laneLabels.join(' / ') || (UI_DICT.ru.lanes[hero.lane] || hero.lane || ''),
      lanes: laneLabels,
      specialty: ruSpec,
      description: hero.description,
      skills: hero.skills || []
    };
  } else {
    let enSpec = hero.specialty || 'Versatile';
    for (const [ru, en] of Object.entries(RU_TO_EN_SPEC)) {
      enSpec = enSpec.replace(new RegExp(ru, 'gi'), en);
    }
    const enName = RU_TO_EN_NAMES[hero.name] || hero.name;
    const roleLabels = roles.map(r => UI_DICT.en.roles[r] || r);
    const laneLabels = lanes.map(l => UI_DICT.en.lanes[l] || l);
    const enRolePrimary = roleLabels[0] || UI_DICT.en.roles[hero.role] || hero.role || '';
    return {
      name: enName,
      title: hero.titleEn || `${enRolePrimary} of Dawn`,
      role: roleLabels.join(' / ') || enRolePrimary,
      roles: roleLabels,
      lane: laneLabels.join(' / ') || (UI_DICT.en.lanes[hero.lane] || hero.lane || ''),
      lanes: laneLabels,
      specialty: enSpec,
      description: hero.descriptionEn || hero.description,
      skills: (hero.skillsEn && hero.skillsEn.length) ? hero.skillsEn : (hero.skills || [])
    };
  }
}

// Перевод текста на лету (используется в модалке при EN режиме, если в базе только русский текст)
async function autoTranslateOnFly(text, targetLang) {
  if (!text) return text;
  const hasCyrillic = /[а-яА-ЯёЁ]/.test(text);
  const hasLatin = /[a-zA-Z]/.test(text);
  if (targetLang === 'en' && !hasCyrillic) return text;
  if (targetLang === 'ru' && !hasLatin) return text;

  try {
    const sl = targetLang === 'en' ? 'ru' : 'en';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (!res.ok) return text;
    const data = await res.json();
    return data[0].map(p => p[0]).join('');
  } catch {
    return text;
  }
}

// Применение выбранного языка ко всему интерфейсу
function applyLanguageUI() {
  const t = UI_DICT[currentLang];
  document.documentElement.lang = currentLang;

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  document.getElementById('headerSub').textContent = t.headerSub;
  document.getElementById('adminPanelLink').textContent = t.adminBtn;
  document.getElementById('openAuthBtn').textContent = t.loginBtn;
  document.getElementById('logoutBtn').textContent = t.logoutBtn;

  document.getElementById('heroBannerTitle').textContent = t.bannerTitle;
  document.getElementById('heroBannerDesc').textContent = t.bannerDesc;
  searchInput.placeholder = t.searchPlaceholder;

  document.getElementById('roleFilterLabel').textContent = t.roleLabel;
  document.getElementById('laneFilterLabel').textContent = t.laneLabel;
  document.getElementById('roleAllBtn').textContent = t.allBtn;
  document.getElementById('laneAllBtn').textContent = t.allBtn;
  document.getElementById('favFilterBtn').textContent = t.favBtn;
  document.getElementById('emptyState').textContent = t.emptyState;
  document.getElementById('footerText').textContent = t.footerText;

  document.querySelectorAll('#roleFilters .pill[data-role]').forEach(btn => {
    const r = btn.dataset.role;
    if (r !== 'all') btn.textContent = t.roles[r] || r;
  });

  document.querySelectorAll('#laneFilters .pill[data-lane]').forEach(btn => {
    const l = btn.dataset.lane;
    if (l !== 'all' && l !== 'fav') btn.textContent = t.lanes[l] || l;
  });

  document.getElementById('tabLogin').textContent = t.tabLogin;
  document.getElementById('tabRegister').textContent = t.tabRegister;
  document.getElementById('regUserLabel').textContent = t.regUserLabel;
  document.getElementById('authPassLabel').textContent = t.passLabel;
  document.getElementById('authPassConfirmLabel').textContent = t.passConfirmLabel;
  document.getElementById('authLoginLabel').textContent = isRegisterMode ? t.emailLabel : t.loginLabel;
  document.getElementById('authSubmitBtn').textContent = isRegisterMode ? t.submitRegister : t.submitLogin;

  updateUserBadge();
  renderHeroes();
}

function updateUserBadge() {
  if (!currentUser) return;
  const t = UI_DICT[currentLang];
  const displayName = (currentUserProfile && currentUserProfile.username) ? currentUserProfile.username : currentUser.email;
  document.getElementById('userInfo').innerHTML = `${displayName} <strong>(${isAdmin ? t.roleAdmin : t.roleUser})</strong>`;
}

document.getElementById('langSwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('.lang-btn');
  if (!btn) return;
  currentLang = btn.dataset.lang;
  localStorage.setItem('mlbb_lang', currentLang);
  applyLanguageUI();
});

// 1. АВТОРИЗАЦИЯ И ЗАГРУЗКА ПРОФИЛЯ
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  const userInfo = document.getElementById('userInfo');
  const openAuthBtn = document.getElementById('openAuthBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const adminPanelLink = document.getElementById('adminPanelLink');

  if (user) {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const fallbackName = user.email.split('@')[0];
      currentUserProfile = {
        email: user.email,
        username: fallbackName,
        usernameLower: fallbackName.toLowerCase(),
        role: 'user',
        favorites: []
      };
      await setDoc(userRef, currentUserProfile);
      isAdmin = false;
      favoriteIds = [];
    } else {
      currentUserProfile = userSnap.data();
      isAdmin = currentUserProfile.role === 'admin';
      favoriteIds = currentUserProfile.favorites || [];
    }

    updateUserBadge();
    userInfo.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    openAuthBtn.classList.add('hidden');

    if (isAdmin) {
      adminPanelLink.classList.remove('hidden');
    } else {
      adminPanelLink.classList.add('hidden');
    }
  } else {
    currentUserProfile = null;
    isAdmin = false;
    favoriteIds = [];
    userInfo.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    adminPanelLink.classList.add('hidden');
    openAuthBtn.classList.remove('hidden');
    if (currentLane === 'fav') currentLane = 'all';
  }
  renderHeroes();
});

const authModal = document.getElementById('authModal');
const authForm = document.getElementById('authForm');
const authError = document.getElementById('authError');
const authLoginInput = document.getElementById('authLoginInput');
const authUsernameInput = document.getElementById('authUsername');
const registerUsernameGroup = document.getElementById('registerUsernameGroup');
const confirmPasswordGroup = document.getElementById('confirmPasswordGroup');
const authPasswordConfirm = document.getElementById('authPasswordConfirm');

document.querySelectorAll('.toggle-pass').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    input.type = input.type === 'password' ? 'text' : 'password';
  });
});

function setAuthMode(register) {
  isRegisterMode = register;
  const t = UI_DICT[currentLang];
  authError.textContent = '';
  document.getElementById('tabLogin').classList.toggle('active', !register);
  document.getElementById('tabRegister').classList.toggle('active', register);

  if (register) {
    document.getElementById('authLoginLabel').textContent = t.emailLabel;
    authLoginInput.type = 'email';
    authLoginInput.placeholder = 'player@mlbb.ru';
    registerUsernameGroup.classList.remove('hidden');
    authUsernameInput.required = true;
    confirmPasswordGroup.classList.remove('hidden');
    authPasswordConfirm.required = true;
    document.getElementById('authSubmitBtn').textContent = t.submitRegister;
  } else {
    document.getElementById('authLoginLabel').textContent = t.loginLabel;
    authLoginInput.type = 'text';
    authLoginInput.placeholder = currentLang === 'ru' ? 'player@mlbb.ru или никнейм' : 'player@mlbb.ru or username';
    registerUsernameGroup.classList.add('hidden');
    authUsernameInput.required = false;
    confirmPasswordGroup.classList.add('hidden');
    authPasswordConfirm.required = false;
    document.getElementById('authSubmitBtn').textContent = t.submitLogin;
  }
}

document.getElementById('openAuthBtn').addEventListener('click', () => {
  setAuthMode(false);
  authModal.classList.add('open');
});
document.getElementById('closeAuthModal').addEventListener('click', () => authModal.classList.remove('open'));
document.getElementById('logoutBtn').addEventListener('click', async () => {
  await signOut(auth);
  showToast(currentLang === 'ru' ? 'Вы вышли из аккаунта' : 'Logged out');
});

document.getElementById('tabLogin').addEventListener('click', () => setAuthMode(false));
document.getElementById('tabRegister').addEventListener('click', () => setAuthMode(true));

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const loginOrEmail = authLoginInput.value.trim();
  const username = authUsernameInput.value.trim();
  const pass = document.getElementById('authPassword').value;
  const passConfirm = authPasswordConfirm.value;
  authError.textContent = '';

  try {
    if (isRegisterMode) {
      if (pass !== passConfirm) {
        authError.textContent = currentLang === 'ru' ? 'Пароли не совпадают!' : 'Passwords do not match!';
        return;
      }
      if (!/^[a-zA-Zа-яА-ЯёЁ0-9_]{3,20}$/.test(username)) {
        authError.textContent = currentLang === 'ru' ? 'Логин: 3–20 символов (буквы, цифры или _)' : 'Username: 3-20 chars';
        return;
      }

      const q = query(collection(db, 'users'), where('usernameLower', '==', username.toLowerCase()));
      const existingSnap = await getDocs(q);
      if (!existingSnap.empty) {
        authError.textContent = currentLang === 'ru' ? 'Этот логин уже занят!' : 'Username already taken!';
        return;
      }

      const cred = await createUserWithEmailAndPassword(auth, loginOrEmail, pass);
      await setDoc(doc(db, 'users', cred.user.uid), {
        email: loginOrEmail,
        username: username,
        usernameLower: username.toLowerCase(),
        role: 'user',
        favorites: []
      });
      showToast(currentLang === 'ru' ? `Добро пожаловать, ${username}!` : `Welcome, ${username}!`);
    } else {
      let emailToUse = loginOrEmail;
      if (!loginOrEmail.includes('@')) {
        const q = query(collection(db, 'users'), where('usernameLower', '==', loginOrEmail.toLowerCase()));
        const snap = await getDocs(q);
        if (snap.empty) {
          authError.textContent = currentLang === 'ru' ? 'Пользователь с таким логином не найден!' : 'User not found!';
          return;
        }
        emailToUse = snap.docs[0].data().email;
      }

      await signInWithEmailAndPassword(auth, emailToUse, pass);
      showToast(currentLang === 'ru' ? 'Вход выполнен!' : 'Signed in!');
    }
    authForm.reset();
    authModal.classList.remove('open');
  } catch (err) {
    authError.textContent = currentLang === 'ru' ? 'Проверьте правильность данных и пароля.' : 'Invalid credentials or password.';
  }
});

// 2. ИЗБРАННОЕ
async function toggleFavorite(heroId, e) {
  e.stopPropagation();
  if (!currentUser) {
    showToast(currentLang === 'ru' ? 'Войдите, чтобы сохранять героев!' : 'Sign in to save favorites!');
    setAuthMode(false);
    authModal.classList.add('open');
    return;
  }

  const idx = favoriteIds.indexOf(heroId);
  if (idx === -1) {
    favoriteIds.push(heroId);
    showToast(currentLang === 'ru' ? 'Добавлено в избранное ★' : 'Added to favorites ★');
  } else {
    favoriteIds.splice(idx, 1);
    showToast(currentLang === 'ru' ? 'Удалено из избранного' : 'Removed from favorites');
  }

  await updateDoc(doc(db, 'users', currentUser.uid), { favorites: favoriteIds });
  renderHeroes();
}

// 3. ЗАГРУЗКА ГЕРОЕВ ИЗ FIRESTORE
async function loadHeroesFromFirestore() {
  const snapshot = await getDocs(collection(db, 'heroes'));
  allHeroes = snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));
  allHeroes.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  renderHeroes();
}

// 4. ОТРИСОВКА КАРТОЧЕК И МОДАЛКИ ПРОСМОТРА
function renderHeroes() {
  
  const t = UI_DICT[currentLang];
  const q = searchQuery.trim().toLowerCase();

  const filtered = allHeroes.filter(hero => {
    const loc = getHeroLocalized(hero);
    const roles = getRolesOf(hero);
    const lanes = getLanesOf(hero);
    const matchRole = currentRole === 'all' || roles.includes(currentRole) || hero.role === currentRole;
    const matchLane = currentLane === 'all'
      ? true
      : (currentLane === 'fav' ? favoriteIds.includes(hero.id) : (lanes.includes(currentLane) || hero.lane === currentLane));
    const matchSearch = !q ||
      loc.name.toLowerCase().includes(q) ||
      hero.name.toLowerCase().includes(q) ||
      loc.title.toLowerCase().includes(q);
    return matchRole && matchLane && matchSearch;
  });

  heroesCount.textContent = t.foundCount(filtered.length);
  emptyState.hidden = filtered.length > 0;
  heroesGrid.innerHTML = '';

  filtered.forEach(hero => {
    const loc = getHeroLocalized(hero);
    const color = ROLE_COLORS[primaryRole(hero)] || ROLE_COLORS[hero.role] || '#c9a227';
    const isFav = favoriteIds.includes(hero.id);

    const card = document.createElement('article');
    card.className = 'hero-card';
    card.style.setProperty('--role-color', color);

    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'hero-card-avatar';
    const cardImg = hero.posterImage || hero.image;
    if (cardImg) {
      const img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.src = cardImg;
      img.alt = loc.name;
      img.className = 'hero-card-img';

      img.onerror = () => {
        if (hero.image && img.src !== hero.image) {
          img.src = hero.image;
        } else {
          img.remove();
          const span = document.createElement('span');
          span.className = 'hero-card-initial';
          span.textContent = loc.name.charAt(0);
          avatarDiv.insertBefore(span, avatarDiv.firstChild);
        }
      };
      avatarDiv.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.className = 'hero-card-initial';
      span.textContent = loc.name.charAt(0);
      avatarDiv.appendChild(span);
    }

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `fav-star-btn ${isFav ? 'active' : ''}`;
    favBtn.textContent = isFav ? '★' : '☆';
    favBtn.onclick = (e) => toggleFavorite(hero.id, e);
    avatarDiv.appendChild(favBtn);

    const badge = document.createElement('span');
    badge.className = 'hero-card-badge';
    badge.textContent = loc.role;
    avatarDiv.appendChild(badge);

    const infoDiv = document.createElement('div');
    infoDiv.className = 'hero-card-info';
    infoDiv.innerHTML = `
      <h2 class="hero-card-name">${loc.name}</h2>
      <p class="hero-card-title">${loc.title}</p>
      <div class="hero-card-meta">
        <span class="meta-lane">${loc.lane}</span>
        <span class="meta-diff">${'★'.repeat(hero.difficulty || 1)}</span>
      </div>
    `;

    card.appendChild(avatarDiv);
    card.appendChild(infoDiv);
    card.addEventListener('click', () => openHeroModal(hero));
    heroesGrid.appendChild(card);
  });
}

async function openHeroModal(hero) {
  const t = UI_DICT[currentLang];
  const loc = getHeroLocalized(hero);
  const color = ROLE_COLORS[primaryRole(hero)] || ROLE_COLORS[hero.role] || '#c9a227';

  const modalImg = hero.image || hero.posterImage || '';
  const avatarHtml = modalImg
    ? `<img src="${modalImg}" alt="${loc.name}" class="hero-card-img" referrerpolicy="no-referrer" onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('afterbegin','<span>${loc.name.charAt(0)}</span>')">`
    : `<span>${loc.name.charAt(0)}</span>`;

  function renderModalContent(titleText, descText, skillsList) {
    const skillsHtml = (skillsList && skillsList.length)
      ? `<div class="modal-skills">
           <h4>${t.skillsTitle}</h4>
           <ul>${skillsList.map(s => `<li>${s}</li>`).join('')}</ul>
         </div>`
      : '';

    modalBody.innerHTML = `
      <div class="modal-header" style="--role-color: ${color}">
        <div class="modal-avatar">${avatarHtml}</div>
        <div>
          <span class="modal-role">${loc.role} · ${loc.lane}</span>
          <h2 class="modal-name" id="modalTitle">${loc.name}</h2>
          <p class="modal-title">${titleText}</p>
        </div>
      </div>
      <p class="modal-desc">${descText}</p>
      <div class="modal-stats">
        <div class="stat"><span class="stat-label">${t.specLabel}</span><span class="stat-val">${loc.specialty}</span></div>
        <div class="stat"><span class="stat-label">${t.diffLabel}</span><span class="stat-val">${'★'.repeat(hero.difficulty || 1)}</span></div>
      </div>
      ${skillsHtml}
    `;
  }

  renderModalContent(loc.title, loc.description, loc.skills);
  modalBackdrop.classList.add('open');

  // Если включен английский язык, а в базе лежит русский текст — переводим на лету
  if (currentLang === 'en' && /[а-яА-ЯёЁ]/.test(hero.description || '')) {
    const [enTitle, enDesc, enSkillsJoined] = await Promise.all([
      autoTranslateOnFly(hero.title, 'en'),
      autoTranslateOnFly(hero.description, 'en'),
      (hero.skills && hero.skills.length) ? autoTranslateOnFly(hero.skills.join(' | '), 'en') : Promise.resolve('')
    ]);
    const enSkills = enSkillsJoined ? enSkillsJoined.split('|').map(s => s.trim()).filter(Boolean) : [];
    if (modalBackdrop.classList.contains('open') && currentLang === 'en') {
      renderModalContent(enTitle, enDesc, enSkills);
    }
  }
}

document.getElementById('modalClose').addEventListener('click', () => modalBackdrop.classList.remove('open'));
modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.remove('open'); });

document.getElementById('roleFilters').addEventListener('click', (e) => {
  const btn = e.target.closest('.pill');
  if (!btn) return;
  document.querySelectorAll('#roleFilters .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  currentRole = btn.dataset.role;
  renderHeroes();
});

document.getElementById('laneFilters').addEventListener('click', (e) => {
  const btn = e.target.closest('.pill');
  if (!btn) return;
  if (btn.dataset.lane === 'fav' && !currentUser) {
    showToast(currentLang === 'ru' ? 'Войдите, чтобы открыть избранное!' : 'Sign in to view favorites!');
    setAuthMode(false);
    authModal.classList.add('open');
    return;
  }
  document.querySelectorAll('#laneFilters .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  currentLane = btn.dataset.lane;
  renderHeroes();
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderHeroes();
});

applyLanguageUI();
loadHeroesFromFirestore();
