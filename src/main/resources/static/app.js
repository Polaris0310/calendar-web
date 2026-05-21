/* 日历记事本 - 前端逻辑 */

const state = {
  token: localStorage.getItem('token') || null,
  username: localStorage.getItem('username') || null,
  currentMonth: new Date(),
  selectedDate: new Date(),
  todos: [],          // 当月所有事项缓存
};

// =============== API ===============
async function api(path, options = {}) {
  options.headers = options.headers || {};
  options.headers['Content-Type'] = 'application/json';
  if (state.token) options.headers['Authorization'] = 'Bearer ' + state.token;
  const res = await fetch(path, options);
  if (res.status === 401) {
    logout(); throw new Error('未登录');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || ('请求失败 ' + res.status));
  }
  if (res.status === 204) return null;
  return res.json();
}

// =============== 登录/注册 ===============
let authMode = 'login';

function showAuth() {
  document.getElementById('auth').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}
function showApp() {
  document.getElementById('auth').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  document.getElementById('user-name').textContent = '你好，' + state.username;
  loadMonth();
}

function toggleAuthMode(e) {
  if (e) e.preventDefault();
  authMode = (authMode === 'login') ? 'register' : 'login';
  document.getElementById('auth-title').textContent = authMode === 'login' ? '登录' : '注册';
  document.getElementById('auth-submit').textContent = authMode === 'login' ? '登录' : '注册';
  document.getElementById('auth-toggle').textContent =
    authMode === 'login' ? '还没账号？立即注册' : '已有账号？立即登录';
  document.getElementById('auth-error').textContent = '';
}

async function submitAuth() {
  const username = document.getElementById('auth-username').value.trim();
  const password = document.getElementById('auth-password').value;
  const errEl = document.getElementById('auth-error');
  errEl.textContent = '';
  try {
    const data = await api('/api/auth/' + authMode, {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    state.token = data.token;
    state.username = data.username;
    localStorage.setItem('token', state.token);
    localStorage.setItem('username', state.username);
    showApp();
  } catch (e) {
    errEl.textContent = e.message;
  }
}

function logout() {
  state.token = null;
  state.username = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  showAuth();
}

// =============== 日历 ===============
function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sameDay(a, b) { return ymd(a) === ymd(b); }

async function loadMonth() {
  const year = state.currentMonth.getFullYear();
  const month = state.currentMonth.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  try {
    state.todos = await api(`/api/todos?start=${ymd(first)}&end=${ymd(last)}`);
  } catch (e) { state.todos = []; }
  renderCalendar();
  renderTodoList();
}

function renderCalendar() {
  const m = state.currentMonth;
  const year = m.getFullYear();
  const month = m.getMonth();
  document.getElementById('month-label').textContent = `${year} 年 ${month + 1} 月`;

  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const leading = first.getDay();   // 周日=0

  for (let i = 0; i < leading; i++) {
    const c = document.createElement('div');
    c.className = 'day-cell empty';
    grid.appendChild(c);
  }

  const today = new Date();
  for (let d = 1; d <= days; d++) {
    const date = new Date(year, month, d);
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    if (sameDay(date, today)) cell.classList.add('today');
    if (sameDay(date, state.selectedDate)) cell.classList.add('selected');

    const dayNum = document.createElement('div');
    dayNum.className = 'day-num';
    dayNum.textContent = d;
    cell.appendChild(dayNum);

    const dayKey = ymd(date);
    const count = state.todos.filter(t => t.date === dayKey).length;
    if (count > 0) {
      const badge = document.createElement('div');
      badge.className = 'day-badge';
      badge.textContent = '● ' + count + ' 项';
      cell.appendChild(badge);
    }

    cell.addEventListener('click', () => {
      state.selectedDate = date;
      renderCalendar();
      renderTodoList();
    });
    cell.addEventListener('dblclick', () => openEditor(null));

    grid.appendChild(cell);
  }
}

function renderTodoList() {
  const key = ymd(state.selectedDate);
  const list = state.todos
    .filter(t => t.date === key)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const dl = document.getElementById('date-label');
  const w = ['周日','周一','周二','周三','周四','周五','周六'][state.selectedDate.getDay()];
  dl.textContent = key + ' ' + w;

  const box = document.getElementById('todo-list');
  box.innerHTML = '';
  if (list.length === 0) {
    const e = document.createElement('div');
    e.className = 'empty-todo';
    e.textContent = '当天没有事项，点击右上角「＋」新建';
    box.appendChild(e);
    return;
  }
  for (const t of list) {
    const div = document.createElement('div');
    div.className = 'todo-item';
    const tags = [];
    if (t.image) tags.push('图片');
    if (t.link) tags.push('链接');
    if (t.location) tags.push('地图');
    if (t.note) tags.push('备注');
    div.innerHTML = `
      <div>
        <span class="time">${escapeHtml(t.time || '全天')}</span>
        <span class="title">${escapeHtml(t.title || '(无标题)')}</span>
      </div>
      <div class="meta">${tags.map(x => '['+x+']').join(' ')}</div>
    `;
    div.addEventListener('click', () => openDetail(t));
    box.appendChild(div);
  }
}

function escapeHtml(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// =============== 弹窗：编辑 / 详情 ===============
function openModal() { document.getElementById('modal').style.display = 'flex'; }
function closeModal() { document.getElementById('modal').style.display = 'none'; }

function openEditor(todo) {
  const isNew = !todo;
  const t = todo ? { ...todo } : {
    date: ymd(state.selectedDate), time: '', title: '', note: '',
    image: '', link: '', location: ''
  };
  document.getElementById('modal-title').textContent = isNew ? '新建事项' : '编辑事项';
  document.getElementById('modal-body').innerHTML = `
    <label>标题</label>
    <input id="f-title" value="${escapeHtml(t.title)}">
    <div class="row-2">
      <div>
        <label>日期 (YYYY-MM-DD)</label>
        <input id="f-date" value="${escapeHtml(t.date)}">
      </div>
      <div>
        <label>时间 (HH:mm)</label>
        <input id="f-time" value="${escapeHtml(t.time)}" placeholder="可留空">
      </div>
    </div>
    <label>链接</label>
    <input id="f-link" value="${escapeHtml(t.link)}" placeholder="https://...">
    <label>地图位置（地址或坐标，保存后可一键打开谷歌地图）</label>
    <input id="f-location" value="${escapeHtml(t.location)}" placeholder="例：北京天安门 / 39.9087,116.3975">
    <label>图片（上传本地图片或粘贴 URL）</label>
    <input id="f-image-file" type="file" accept="image/*">
    <input id="f-image" value="${escapeHtml(t.image)}" placeholder="图片 URL 或自动填充 base64" style="margin-top:6px">
    <img id="f-preview" class="image-preview" style="${t.image ? '' : 'display:none'}" src="${escapeHtml(t.image)}">
    <label>备注</label>
    <textarea id="f-note" rows="4">${escapeHtml(t.note)}</textarea>
  `;
  document.getElementById('modal-foot').innerHTML = `
    <button class="btn-secondary" onclick="closeModal()">取消</button>
    <button class="btn-primary" onclick="saveTodo(${todo ? todo.id : 'null'})">保存</button>
  `;

  // 监听上传 -> 转 base64（限制 1MB）
  document.getElementById('f-image-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      alert('图片不能超过 1MB，请压缩后再传');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById('f-image').value = reader.result;
      const p = document.getElementById('f-preview');
      p.src = reader.result; p.style.display = 'block';
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('f-image').addEventListener('input', (e) => {
    const p = document.getElementById('f-preview');
    if (e.target.value) { p.src = e.target.value; p.style.display = 'block'; }
    else p.style.display = 'none';
  });

  openModal();
}

async function saveTodo(id) {
  const body = {
    date: document.getElementById('f-date').value.trim(),
    time: document.getElementById('f-time').value.trim(),
    title: document.getElementById('f-title').value.trim(),
    note: document.getElementById('f-note').value,
    image: document.getElementById('f-image').value.trim(),
    link: document.getElementById('f-link').value.trim(),
    location: document.getElementById('f-location').value.trim(),
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) { alert('日期格式应为 YYYY-MM-DD'); return; }
  if (body.time && !/^\d{1,2}:\d{2}$/.test(body.time)) { alert('时间格式应为 HH:mm'); return; }
  try {
    if (id) await api('/api/todos/' + id, { method: 'PUT', body: JSON.stringify(body) });
    else    await api('/api/todos',         { method: 'POST', body: JSON.stringify(body) });
    closeModal();
    loadMonth();
  } catch (e) { alert('保存失败：' + e.message); }
}

function openDetail(t) {
  document.getElementById('modal-title').textContent = '事项详情';
  const mapUrl = t.location ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t.location) : null;
  document.getElementById('modal-body').innerHTML = `
    <div class="detail-section">
      <h2 style="margin:0">${escapeHtml(t.title || '(无标题)')}</h2>
      <div style="color:#888;font-size:13px;margin-top:4px">
        ${escapeHtml(t.date)} ${t.time ? escapeHtml(t.time) : '全天'}
      </div>
    </div>
    ${t.image ? `<div class="detail-section"><img class="detail-img" src="${escapeHtml(t.image)}"></div>` : ''}
    ${t.note ? `<div class="detail-section"><strong>备注</strong><div style="white-space:pre-wrap">${escapeHtml(t.note)}</div></div>` : ''}
    <div class="detail-section">
      <div class="actions">
        ${t.link ? `<a class="btn-secondary" href="${escapeHtml(t.link)}" target="_blank">打开链接</a>` : ''}
        ${mapUrl ? `<a class="btn-secondary" href="${mapUrl}" target="_blank">打开谷歌地图：${escapeHtml(t.location)}</a>` : ''}
      </div>
    </div>
  `;
  document.getElementById('modal-foot').innerHTML = `
    <button class="btn-danger" onclick="deleteTodo(${t.id})">删除</button>
    <button class="btn-secondary" onclick="closeModal()">关闭</button>
    <button class="btn-primary" onclick='openEditor(${JSON.stringify(t)})'>编辑</button>
  `;
  openModal();
}

async function deleteTodo(id) {
  if (!confirm('确定删除该事项？')) return;
  try {
    await api('/api/todos/' + id, { method: 'DELETE' });
    closeModal();
    loadMonth();
  } catch (e) { alert('删除失败：' + e.message); }
}

// =============== 初始化 ===============
document.getElementById('auth-toggle').addEventListener('click', toggleAuthMode);
document.getElementById('auth-submit').addEventListener('click', submitAuth);
document.getElementById('auth-password').addEventListener('keydown', e => { if (e.key === 'Enter') submitAuth(); });
document.getElementById('prev-month').addEventListener('click', () => {
  state.currentMonth.setMonth(state.currentMonth.getMonth() - 1); loadMonth();
});
document.getElementById('next-month').addEventListener('click', () => {
  state.currentMonth.setMonth(state.currentMonth.getMonth() + 1); loadMonth();
});
document.getElementById('today-btn').addEventListener('click', () => {
  state.currentMonth = new Date(); state.selectedDate = new Date(); loadMonth();
});
document.getElementById('new-todo').addEventListener('click', () => openEditor(null));
document.getElementById('logout-btn').addEventListener('click', logout);

// 启动
if (state.token) showApp(); else showAuth();
