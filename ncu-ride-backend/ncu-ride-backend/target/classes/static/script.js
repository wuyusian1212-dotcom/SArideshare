
/* ══════════════════════════════════════
   FIREBASE CONFIG
   ▶ 請至 https://console.firebase.google.com
     建立專案後，將設定值填入下方
══════════════════════════════════════ */
const firebaseConfig = {
  apiKey:            "AIzaSyD4zU-cIUhlNKlldTD2mfZcqY3u9QqVnMU",
  authDomain:        "ncu-rideshare-76451.firebaseapp.com",
  databaseURL:       "https://ncu-rideshare-76451-default-rtdb.firebaseio.com",
  projectId:         "ncu-rideshare-76451",
  storageBucket:     "ncu-rideshare-76451.firebasestorage.app",
  messagingSenderId: "82022528329",
  appId:             "1:82022528329:web:c3ec30359f93f979d25698",
  measurementId:     "G-F843QL58GQ"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();

/* ══════════════════════════════════════
   STATE
══════════════════════════════════════ */
let currentUser      = null;
let currentMode      = 'instant';
let currentPage      = 'home';
let selectedRideId   = null;
let userPoints       = 0;
let currentChatId    = null;
let currentFilter    = 'all';
let RIDES            = [];
let SCHED_RIDES      = [];
let ridesUnsubscribe = null;
let msgsUnsubscribe  = null;
let botTimers        = [];
let localBotMsgs     = [];
let currentRealMsgs  = [];
let localChatHistory = {};   // rideId → messages[]

/* Google Maps 相關變數 */
let gMap, directionsService, directionsRenderer, geocoder;
let placesAuto, placesAutoSched, placesAutoCreate;
const NCU = { lat: 24.9683, lng: 121.1944 }; // 中央大學
let userLocation = NCU;

const AVG_COLORS = ['#333333','#555555','#777777','#444444','#666666','#222222'];

/* ══════════════════════════════════════
   後端 API 連線
   ▶ 前端和後端在同一個網址（http://localhost:8080）時，API_BASE 留空即可
══════════════════════════════════════ */
const API_BASE = '';

/* 目前使用者編號（還沒做登入，預設 1 = 王同學）
   想模擬別的同學：在瀏覽器 Console 輸入 localStorage.setItem('ncuRideUserId','2') 後重新整理 */
function getUserId() {
  try { return localStorage.getItem('ncuRideUserId') || '1'; } catch (e) { return '1'; }
}

/* 呼叫後端的共用函式：失敗時丟出後端給的錯誤訊息 */
async function api(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': getUserId(), ...(options.headers || {}) },
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* 沒有內容 */ }
  if (!res.ok) throw new Error((data && data.message) || ('伺服器錯誤 ' + res.status));
  return data;
}

function updatePointsUI() {
  document.getElementById('headerPoints').textContent = userPoints;
  document.getElementById('totalPoints').textContent  = userPoints + ' 點';
}

window.addEventListener('DOMContentLoaded', async () => {
  try {
    currentUser = await api('/api/me');
  } catch (e) {
    showToast('❌ 無法連線到伺服器：' + e.message);
    return;
  }
  userPoints = currentUser.points;
  const initial = (currentUser.displayName || '?')[0];
  document.getElementById('avatarSm').textContent      = initial;
  document.getElementById('profileAvatar').textContent = initial;
  document.getElementById('profileName').textContent   = currentUser.displayName;
  document.getElementById('profileId').textContent     = currentUser.email;
  updatePointsUI();
  init();
});


/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
function init() {
  loadRides();
  loadPoints();
  loadCoupons();
  renderHistory();
  setDefaultDateTime();
  startCountdowns();
  autoRefreshRides();
}

/* ══════════════════════════════════════
   從後端讀取共乘團（UCD Normal Flow 1–3）
══════════════════════════════════════ */
async function loadRides() {
  try {
    const [instant, sched] = await Promise.all([
      api('/api/rides?scheduled=false'),
      api('/api/rides?scheduled=true'),
    ]);
    RIDES = instant;
    SCHED_RIDES = sched;
  } catch (e) {
    showToast('❌ 讀取共乘團失敗：' + e.message);
    return;
  }
  renderRides(currentFilter);
  renderSchedRides();
  renderChatRooms();
}

/* 每 30 秒自動更新列表（使用者正在看卡片或開著視窗時先不更新） */
function autoRefreshRides() {
  setInterval(() => {
    const busy = document.querySelector('.modal-overlay.open') ||
                 document.querySelector('.ride-card.expanded') ||
                 currentPage !== 'home';
    if (!busy) loadRides();
  }, 30000);
}

/* 用後端回傳的最新資料取代列表中的同一團 */
function replaceRide(updated) {
  [RIDES, SCHED_RIDES].forEach(list => {
    const i = list.findIndex(x => x.id === updated.id);
    if (i !== -1) list[i] = updated;
  });
}

/* ══════════════════════════════════════
   PAGE SWITCHING
══════════════════════════════════════ */
function switchPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.getElementById('nav-' + page).classList.add('active');
  currentPage = page;
}

/* ══════════════════════════════════════
   MODE SWITCHING
══════════════════════════════════════ */
function switchMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + mode).classList.add('active');
  document.getElementById('mode-instant').style.display = mode === 'instant' ? 'block' : 'none';
  document.getElementById('mode-schedule').style.display = mode === 'schedule' ? 'block' : 'none';
}

/* ══════════════════════════════════════
   RENDER RIDES
══════════════════════════════════════ */
function renderRides(filter) {
  currentFilter = filter;
  const list = document.getElementById('ridesList');
  let filtered = RIDES;
  if (filter === 'now') filtered = RIDES.filter(r => (r.countdown || 0) <= 5);
  else if (filter !== 'all') filtered = RIDES.filter(r => r.category === filter);
  document.getElementById('rideCount').textContent = filtered.length;
  list.innerHTML = filtered.map(r => buildRideCard(r, false)).join('');
  list.querySelectorAll('.ride-card').forEach(card => {
    card.addEventListener('click', function(e) {
      if (e.target.classList.contains('join-btn')) return;
      toggleCard(this);
    });
  });
}

function renderSchedRides() {
  const list = document.getElementById('schedList');
  document.getElementById('schedCount').textContent = SCHED_RIDES.length;
  list.innerHTML = SCHED_RIDES.map(r => buildRideCard(r, true)).join('');
  list.querySelectorAll('.ride-card').forEach(card => {
    card.addEventListener('click', function(e) {
      if (e.target.classList.contains('join-btn')) return;
      toggleCard(this);
    });
  });
}

function buildRideCard(r, isSched) {
  const pct  = r.people / r.max;
  const isFull  = r.people >= r.max;
  const alreadyJoined = currentUser && (r.memberUids || []).includes(currentUser.uid);
  const dots = Array.from({length:r.max}, (_,i) =>
    `<div class="pdot ${i < r.people ? 'filled' : 'empty'}"></div>`).join('');
  const perFare = Math.ceil(r.fare / (isFull ? r.max : r.people + 1));
  const memberAv = (r.members || []).map((m,i) =>
    `<div class="member-av" style="background:${AVG_COLORS[i % AVG_COLORS.length]};color:#fff">${m}</div>`).join('');
  const badgeCls = isFull ? 'badge-full' : isSched ? 'badge-sched' : 'badge-open';
  const badgeTxt = isFull ? '已滿團' : isSched ? '預約中' : `揪人中 ${r.people}/${r.max}`;
  const cardCls  = isFull ? 'full' : isSched ? 'scheduled' : '';
  const isHot    = !isSched && r.category === 'airport';
  const joinDisabled = isFull || alreadyJoined;
  const joinTxt  = isFull ? '已滿團' : alreadyJoined ? '已加入' : '加入共乘 →';

  return `<div class="ride-card fade-up ${cardCls}" data-id="${r.id}">
    <div class="ride-top">
      <div class="ride-route">
        <div class="ride-from">📍 ${r.from}</div>
        <div class="ride-to" style="font-size:0.85rem">→ ${r.to}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
        <span class="badge-status ${badgeCls}">${badgeTxt}</span>
        ${isHot ? '<span class="badge-status badge-hot">🔥 熱門</span>' : ''}
        ${alreadyJoined ? '<span class="badge-status badge-open">✓ 已加入</span>' : ''}
      </div>
    </div>
    <div class="seat-bar"><div class="seat-fill" style="width:${pct*100}%;${isFull?'background:var(--text3)':''}"></div></div>
    <div class="ride-bottom">
      <div class="ride-meta">⏱ ${r.time}</div>
      ${!isSched ? `<div class="ride-meta countdown">🕐 ${r.countdown||0}分</div>` : ''}
      <div class="ride-meta"><div class="people-dots">${dots}</div>${r.people}/${r.max}人</div>
      <div class="ride-fare">$${perFare}</div>
    </div>
    <div class="ride-expanded">
      <div class="ride-members">${memberAv}<div class="member-av" style="background:var(--card2);color:var(--text3);border:1px dashed var(--border)">?</div></div>
      <div style="font-size:0.72rem;color:var(--text2);margin-bottom:8px">加入後每人約 $${perFare} · 總車資 $${r.fare}</div>
      <button class="join-btn" ${joinDisabled?'disabled':''} onclick="openJoin('${r.id}')">${joinTxt}</button>
    </div>
  </div>`;
}

function toggleCard(card) {
  const wasExpanded = card.classList.contains('expanded');
  document.querySelectorAll('.ride-card').forEach(c => c.classList.remove('expanded'));
  if (!wasExpanded) card.classList.add('expanded');
}

/* ══════════════════════════════════════
   FILTER
══════════════════════════════════════ */
function filterRides(el, filter) {
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  renderRides(filter);
}

/* ══════════════════════════════════════
   JOIN MODAL
══════════════════════════════════════ */
function openJoin(id) {
  const r = RIDES.find(x => x.id === id) || SCHED_RIDES.find(x => x.id === id);
  if (!r) return;
  selectedRideId = id;
  const newPeople = r.people + 1;
  const perFare   = Math.ceil(r.fare / newPeople);
  document.getElementById('modalTitle').textContent    = '加入共乘';
  document.getElementById('modalSub').textContent      = `${r.from} → ${r.to}`;
  document.getElementById('modalFarePer').textContent  = '$' + perFare;
  document.getElementById('modalFareTotal').textContent= `總車資 $${r.fare} ÷ ${newPeople}人`;
  document.getElementById('modalFrom').textContent     = r.from;
  document.getElementById('modalTo').textContent       = r.to;
  document.getElementById('modalTime').textContent     = r.time;
  document.getElementById('modalPeople').textContent   = `${newPeople}/${r.max} 人`;
  document.getElementById('joinModal').classList.add('open');
}

function closeModal() {
  document.getElementById('joinModal').classList.remove('open');
  selectedRideId = null;
}

async function confirmJoin() {
  if (!currentUser) { showToast('⚠️ 請先登入'); return; }          // S-2, 1a1
  if (!selectedRideId) return;
  const rideId = selectedRideId;
  const btn = document.querySelector('#joinModal .modal-confirm-btn');
  btn.disabled = true;
  try {
    // S-2 ~ S-4 都由後端在同一個交易中完成
    const result = await api(`/api/rides/${rideId}/join`, { method: 'POST' });
    replaceRide(result.ride);
    userPoints = result.points;
    updatePointsUI();
    renderRides(currentFilter);
    renderSchedRides();
    renderChatRooms();
    loadPoints();
    closeModal();
    showToast('✅ 成功加入！獲得 +10 點');
    setTimeout(() => { switchPage('chat'); openChat(rideId); }, 800);   // S-5
  } catch (e) {
    // 找不到行程 / 已滿團 / 你已加入此行程：視窗保持開啟，由乘客按「取消」
    showToast('❌ ' + e.message);
    loadRides();
  } finally {
    btn.disabled = false;
  }
}

/* ══════════════════════════════════════
   GOOGLE MAPS
══════════════════════════════════════ */
const MAP_STYLE = [
  { elementType: 'geometry',            stylers: [{ color: '#f0f0f0' }] },
  { elementType: 'labels.text.fill',    stylers: [{ color: '#555555' }] },
  { elementType: 'labels.text.stroke',  stylers: [{ color: '#f5f5f5' }] },
  { featureType: 'road',               elementType: 'geometry',      stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial',      elementType: 'geometry',      stylers: [{ color: '#e8e8e8' }] },
  { featureType: 'road.highway',       elementType: 'geometry',      stylers: [{ color: '#dddddd' }] },
  { featureType: 'water',              elementType: 'geometry',      stylers: [{ color: '#d0d8e0' }] },
  { featureType: 'poi',                stylers: [{ visibility: 'off' }] },
  { featureType: 'transit',            stylers: [{ visibility: 'off' }] },
];

function initMap() {
  gMap = new google.maps.Map(document.getElementById('mapCanvas'), {
    center: NCU,
    zoom: 14,
    disableDefaultUI: true,
    gestureHandling: 'greedy',
    styles: MAP_STYLE,
  });

  directionsService  = new google.maps.DirectionsService();
  directionsRenderer = new google.maps.DirectionsRenderer({
    map: gMap,
    suppressMarkers: false,
    polylineOptions: { strokeColor: '#111111', strokeWeight: 4 },
  });
  geocoder = new google.maps.Geocoder();

  // 中央大學標記
  new google.maps.Marker({ position: NCU, map: gMap, title: '中央大學' });

  // Places 自動補全：首頁目的地輸入框
  placesAuto = new google.maps.places.Autocomplete(
    document.getElementById('destInput'),
    { componentRestrictions: { country: 'tw' }, fields: ['geometry', 'name', 'formatted_address'] }
  );
  placesAuto.addListener('place_changed', () => {
    const place = placesAuto.getPlace();
    if (place.geometry) {
      document.getElementById('destSuggestions').classList.remove('show');
      routeTo(place.geometry.location, place.name || place.formatted_address);
    }
  });

  // Places 自動補全：預約模式目的地輸入框
  placesAutoSched = new google.maps.places.Autocomplete(
    document.getElementById('schedDest'),
    { componentRestrictions: { country: 'tw' }, fields: ['name'] }
  );

}

function routeTo(destination, label) {
  directionsService.route({
    origin: userLocation,
    destination,
    travelMode: google.maps.TravelMode.DRIVING,
  }, (result, status) => {
    if (status !== 'OK') { showToast('❌ 無法計算路線'); return; }
    directionsRenderer.setDirections(result);
    const leg    = result.routes[0].legs[0];
    const distKm = leg.distance.value / 1000;
    // 簡單車資估算：基本費 + 每公里
    const fare   = Math.round(distKm * 18 + 60);
    document.getElementById('mapDestLabel').textContent = label;
    document.getElementById('mapFare').textContent = '$' + fare;
    _lastMapDest = { name: label, fare };
    showToast(`📍 ${label}・${leg.distance.text}・約 ${leg.duration.text}`);
  });
}

function selectDestByName(name) {
  document.getElementById('destInput').value = name;
  document.getElementById('destSuggestions').classList.remove('show');
  document.getElementById('mapDestLabel').textContent = name;
  document.getElementById('mapFare').textContent = '計算中...';
  geocoder.geocode({ address: name + ', 桃園市', region: 'TW' }, (results, status) => {
    if (status === 'OK' && results[0]) {
      routeTo(results[0].geometry.location, name);
    } else {
      showToast('❌ 找不到該地點');
      document.getElementById('mapFare').textContent = '—';
    }
  });
}

function locateMe() {
  if (!navigator.geolocation) { showToast('瀏覽器不支援定位'); return; }
  showToast('📡 定位中...');
  navigator.geolocation.getCurrentPosition(pos => {
    userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    gMap.setCenter(userLocation);
    gMap.setZoom(15);
    geocoder.geocode({ location: userLocation }, (results, status) => {
      const addr = (status === 'OK' && results[0]) ? results[0].formatted_address : '目前位置';
      showToast('📡 已定位：' + addr);
    });
  }, () => showToast('❌ 定位失敗，請允許位置權限'));
}

/* ══════════════════════════════════════
   SCHEDULE
══════════════════════════════════════ */
function setDefaultDateTime() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  document.getElementById('schedDate').value = now.toISOString().split('T')[0];
  document.getElementById('schedTime').value = '18:00';
}

/* ══════════════════════════════════════
   CREATE INSTANT RIDE
══════════════════════════════════════ */
let _createMinutes  = 0;
let _createSeats    = 4;
let _createFare     = 0;
let _selectedCoupon = null;
let _lastMapDest    = { name: '', fare: 0 };

function parseCouponValue(discount) {
  return parseInt(discount.replace(/[^0-9]/g, ''), 10) || 0;
}

function updateCreateFarePreview() {
  const preview = document.getElementById('createFarePreview');
  if (!_createFare) { preview.style.display = 'none'; return; }

  const discountVal   = _selectedCoupon ? parseCouponValue(_selectedCoupon.discount) : 0;
  const discountedTotal = Math.max(0, _createFare - discountVal);
  const perFare       = Math.ceil(discountedTotal);
  const originalEl    = document.getElementById('createFareOriginal');

  preview.style.display = 'block';
  document.getElementById('createFarePer').textContent = '$' + perFare;

  if (discountVal > 0) {
    originalEl.style.display = 'block';
    originalEl.textContent   = `原價 $${_createFare}（已折 ${_selectedCoupon.discount}）`;
  } else {
    originalEl.style.display = 'none';
  }

  document.getElementById('createFareTotal').textContent =
    `總車資 $${discountedTotal} · 滿${_createSeats}人每人約 $${Math.ceil(discountedTotal / _createSeats)}`;
}

function renderCreateCoupons() {
  const container = document.getElementById('createCouponList');
  if (COUPONS.length === 0) {
    container.innerHTML = '<span style="font-size:0.78rem;color:var(--text3)">目前沒有可用優惠券</span>';
    return;
  }
  container.innerHTML = COUPONS.map((c, i) => `
    <div class="filter-chip ${_selectedCoupon === c ? 'active' : ''}"
         onclick="selectCreateCoupon(${i})"
         style="border:1px dashed rgba(0,0,0,0.2)">
      🎟 ${c.discount}
    </div>`).join('');
}

function selectCreateCoupon(idx) {
  _selectedCoupon = (_selectedCoupon === COUPONS[idx]) ? null : COUPONS[idx];
  renderCreateCoupons();
  updateCreateFarePreview();
}

function openCreateInstant() {
  // 重設表單，地圖若已選目的地則預填
  _createMinutes  = 0;
  _createSeats    = 4;
  _createFare     = _lastMapDest.fare;
  _selectedCoupon = null;
  document.getElementById('createDest').value = _lastMapDest.name;
  renderCreateCoupons();
  updateCreateFarePreview();
  // 重設 chip 狀態
  ['ct-now','ct-5','ct-10','ct-15'].forEach(id => document.getElementById(id).classList.remove('active'));
  document.getElementById('ct-now').classList.add('active');
  ['cs-2','cs-4'].forEach(id => document.getElementById(id).classList.remove('active'));
  document.getElementById('cs-4').classList.add('active');
  // 開啟 modal（先顯示，再初始化 Autocomplete，確保元素可見）
  document.getElementById('createInstantModal').classList.add('open');
  // 延遲初始化 Places Autocomplete（只做一次）
  if (!placesAutoCreate) {
    placesAutoCreate = new google.maps.places.Autocomplete(
      document.getElementById('createDest'),
      { componentRestrictions: { country: 'tw' }, fields: ['name', 'formatted_address', 'geometry'] }
    );
    placesAutoCreate.addListener('place_changed', () => {
      const place = placesAutoCreate.getPlace();
      if (!place) return;
      const name = place.name || place.formatted_address || document.getElementById('createDest').value;
      document.getElementById('createDest').value = name;
      _createFare = 0;
      updateCreateFarePreview();

      if (place.geometry && place.geometry.location && directionsService) {
        // 用 DirectionsService 算實際行車距離 → 估總車資
        directionsService.route({
          origin: NCU,
          destination: place.geometry.location,
          travelMode: google.maps.TravelMode.DRIVING,
        }, (result, status) => {
          if (status === 'OK') {
            const distKm = result.routes[0].legs[0].distance.value / 1000;
            _createFare  = Math.round(distKm * 18 + 60);
          } else {
            // DirectionsService 失敗時用直線距離估算
            const loc = place.geometry.location;
            const dx  = (loc.lat() - NCU.lat) * 111;
            const dy  = (loc.lng() - NCU.lng) * 111 * Math.cos(NCU.lat * Math.PI / 180);
            _createFare = Math.max(60, Math.round(Math.sqrt(dx*dx + dy*dy) * 18 + 60));
          }
          updateCreateFarePreview();
        });
      } else {
        // 沒有 geometry 時用 geocoder 查座標再估算
        geocoder.geocode({ address: name + ', 桃園市', region: 'TW' }, (res, st) => {
          if (st === 'OK' && res[0]) {
            const loc = res[0].geometry.location;
            const dx  = (loc.lat() - NCU.lat) * 111;
            const dy  = (loc.lng() - NCU.lng) * 111 * Math.cos(NCU.lat * Math.PI / 180);
            _createFare = Math.max(60, Math.round(Math.sqrt(dx*dx + dy*dy) * 18 + 60));
            updateCreateFarePreview();
          }
        });
      }
    });
  }
}

function closeCreateModal() {
  document.getElementById('createInstantModal').classList.remove('open');
}

function selectCreateTime(el, label, minutes) {
  ['ct-now','ct-5','ct-10','ct-15'].forEach(id => document.getElementById(id).classList.remove('active'));
  el.classList.add('active');
  _createMinutes = minutes;
}

function selectCreateSeats(el, n) {
  ['cs-2','cs-4'].forEach(id => document.getElementById(id).classList.remove('active'));
  el.classList.add('active');
  _createSeats = n;
  updateCreateFarePreview();
}

async function createInstantRide() {
  if (!currentUser) { showToast('⚠️ 請先登入'); return; }
  const dest = document.getElementById('createDest').value.trim();
  if (!dest) { showToast('⚠️ 請輸入目的地'); return; }
  if (!_createFare) { showToast('⚠️ 請選擇目的地以估算車資'); return; }

  const discountVal = _selectedCoupon ? parseCouponValue(_selectedCoupon.discount) : 0;
  try {
    const newRide = await api('/api/rides/instant', {
      method: 'POST',
      body: JSON.stringify({
        to: dest,
        minutes: _createMinutes,
        seats: _createSeats,
        fare: _createFare,
        couponId: _selectedCoupon ? Number(_selectedCoupon.id) : null,
      }),
    });
    _selectedCoupon = null;
    RIDES.unshift(newRide);
    renderRides(currentFilter);
    renderChatRooms();
    loadCoupons();
    closeCreateModal();
    showToast(discountVal > 0 ? `✅ 揪團建立成功！已折抵 $${discountVal}` : '✅ 揪團建立成功！等待夥伴加入');
    setTimeout(() => { switchPage('chat'); openChat(newRide.id); }, 800);
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

async function createBooking() {
  if (!currentUser) { showToast('⚠️ 請先登入'); return; }
  const dest = document.getElementById('schedDest').value.trim();
  const date = document.getElementById('schedDate').value;
  const time = document.getElementById('schedTime').value;
  if (!dest) { showToast('⚠️ 請輸入目的地'); return; }
  try {
    const newRide = await api('/api/rides/scheduled', {
      method: 'POST',
      body: JSON.stringify({ to: dest, date, time }),
    });
    SCHED_RIDES.push(newRide);
    renderSchedRides();
    renderChatRooms();
    document.getElementById('schedDest').value = '';
    showToast('📅 預約成功！等待其他人加入');
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

/* ══════════════════════════════════════
   CHAT
══════════════════════════════════════ */
function renderChatRooms() {
  const container = document.getElementById('chatRooms');
  const all = [...RIDES, ...SCHED_RIDES];
  if (all.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--text3);padding:40px 16px">暫無共乘聊天室</div>';
    return;
  }
  container.innerHTML = all.map(r => `
    <div class="chat-room-item" onclick="openChat('${r.id}')">
      <div class="chat-av">🚗</div>
      <div class="chat-info">
        <div class="chat-name">${r.to}</div>
        <div class="chat-preview">${r.time} · ${r.people}/${r.max}人</div>
      </div>
      <div class="chat-time">${r.people}/${r.max}</div>
    </div>
  `).join('');
}

let chatPollTimer = null;

/* 從後端讀聊天紀錄；有新訊息才重畫 */
async function refreshMessages() {
  const id = currentChatId;
  if (!id) return;
  try {
    const msgs = await api(`/api/rides/${id}/messages`);
    if (id !== currentChatId) return;
    const lastOld = currentRealMsgs.length ? currentRealMsgs[currentRealMsgs.length - 1].id : null;
    const lastNew = msgs.length ? msgs[msgs.length - 1].id : null;
    if (msgs.length !== currentRealMsgs.length || lastOld !== lastNew) {
      currentRealMsgs = msgs;
      renderMessages(msgs);
    }
  } catch (e) { /* 網路短暫中斷時忽略，下次再試 */ }
}

function openChat(id) {
  const r = [...RIDES, ...SCHED_RIDES].find(x => x.id === id);
  currentChatId = id;
  document.getElementById('chatWindowName').textContent  = r ? `${r.from.split(' ').pop()} → ${r.to}` : '聊天室';
  document.getElementById('chatWindowSub').textContent   = r ? r.time : '';
  document.getElementById('chatPeopleCount').textContent = r ? `👥 ${r.people}/${r.max} 人` : '';
  document.getElementById('chatWindow').classList.add('open');

  currentRealMsgs = [];
  renderMessages([]);
  refreshMessages();
  clearInterval(chatPollTimer);
  chatPollTimer = setInterval(refreshMessages, 3000);   // 每 3 秒抓一次新訊息
}

function renderMessages(msgs) {
  const container = document.getElementById('chatMessages');
  if (msgs.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--text3);font-size:0.75rem;padding:24px">還沒有人說話，來打個招呼吧！👋</div>';
    return;
  }
  container.innerHTML = msgs.map(m => {
    if (m.system) return `<div class="system-msg">${escHtml(m.text)}</div>`;
    const isMe    = currentUser && m.senderId === currentUser.uid;
    const initial = (m.senderName || '?')[0];
    const t       = fmtTime(m.timestamp);
    if (isMe) return `
      <div class="msg-row mine">
        <div>
          <div class="msg-bubble">${escHtml(m.text)}</div>
          <div style="font-size:0.6rem;color:var(--text3);text-align:right;margin-top:2px">${t}</div>
        </div>
      </div>`;
    return `
      <div class="msg-row">
        <div class="msg-av-sm" style="background:#555;color:#fff">${initial}</div>
        <div>
          <div style="font-size:0.65rem;color:var(--text3);margin-bottom:3px">${escHtml(m.senderName||'')}</div>
          <div class="msg-bubble">${escHtml(m.text)}</div>
          <div style="font-size:0.6rem;color:var(--text3);margin-top:2px">${t}</div>
        </div>
      </div>`;
  }).join('');
  setTimeout(() => { container.scrollTop = container.scrollHeight; }, 50);
}

function escHtml(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function fmtTime(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

async function sendMsg() {
  const input = document.getElementById('chatInput');
  const text  = input.value.trim();
  if (!text || !currentChatId || !currentUser) return;
  input.value = '';
  try {
    await api(`/api/rides/${currentChatId}/messages`, { method: 'POST', body: JSON.stringify({ text }) });
    await refreshMessages();
  } catch (e) {
    showToast('❌ ' + e.message);
    input.value = text;
  }
}

function closeChat() {
  document.getElementById('chatWindow').classList.remove('open');
  clearInterval(chatPollTimer);
  chatPollTimer   = null;
  currentChatId   = null;
  currentRealMsgs = [];
}


/* ══════════════════════════════════════
   PROFILE DATA（點數、優惠券從後端讀取；乘車紀錄仍為靜態範例）
══════════════════════════════════════ */
let POINTS_HISTORY = [];   // 由 loadPoints() 從後端讀取
const HISTORY_DATA = [
  { route:'中大 → 中壢火車站', date:'2024/03/20 18:05', fare:'$45', pts:'+10' },
  { route:'中大 → SOGO 百貨',  date:'2024/03/18 14:30', fare:'$38', pts:'+10' },
  { route:'中大 → 桃園機場',   date:'2024/03/15 09:00', fare:'$138',pts:'+10' },
];
let COUPONS = [];          // 由 loadCoupons() 從後端讀取

async function loadPoints() {
  try { POINTS_HISTORY = await api('/api/me/points'); } catch (e) { /* 保留舊資料 */ }
  renderPointsList();
}

async function loadCoupons() {
  try { COUPONS = await api('/api/me/coupons'); } catch (e) { /* 保留舊資料 */ }
  renderCoupons();
}

function renderPointsList() {
  document.getElementById('pointsList').innerHTML = POINTS_HISTORY.map(p => `
    <div class="points-row">
      <div class="points-icon">${p.icon}</div>
      <div class="points-desc"><div style="font-size:0.8rem">${p.desc}</div></div>
      <div class="points-amount ${p.amount > 0 ? 'plus' : 'minus'}">${p.amount > 0 ? '+' : ''}${p.amount}</div>
    </div>`).join('');
}
function renderCoupons() {
  document.getElementById('couponsGrid').innerHTML = COUPONS.map(c => `
    <div class="coupon-card" onclick="showToast('已選擇優惠券 ${c.discount}')">
      <span class="coupon-discount">${c.discount}</span>
      <div class="coupon-desc">${c.desc}</div>
      <div class="coupon-exp">${c.exp}</div>
    </div>`).join('');
}
function renderHistory() {
  document.getElementById('historyList').innerHTML = HISTORY_DATA.map(h => `
    <div class="history-item">
      <div class="history-icon">🚗</div>
      <div class="history-info">
        <div class="history-route">${h.route}</div>
        <div class="history-date">${h.date}</div>
      </div>
      <div class="history-right">
        <div class="history-fare">${h.fare}</div>
        <div class="history-pts" style="color:var(--accent)">${h.pts}點</div>
      </div>
    </div>`).join('');
}

/* ══════════════════════════════════════
   COUNTDOWN
══════════════════════════════════════ */
function startCountdowns() {
  setInterval(() => {
    RIDES.forEach(r => { if ((r.countdown||0) > 0) r.countdown--; });
    if (currentPage === 'home' && currentMode === 'instant') {
      const filtered = currentFilter === 'all' ? RIDES : RIDES.filter(r => r.category === currentFilter);
      document.querySelectorAll('.countdown').forEach((el, i) => {
        if (filtered[i]) el.innerHTML = `🕐 ${filtered[i].countdown||0}分`;
      });
    }
  }, 60000);
}

/* ══════════════════════════════════════
   TOAST
══════════════════════════════════════ */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

/* ══════════════════════════════════════
   CLOSE MODAL ON OVERLAY CLICK
══════════════════════════════════════ */
document.getElementById('joinModal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

