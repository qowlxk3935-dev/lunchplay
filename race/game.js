import { createScene } from './scene.js';
import { Session } from './session.js';
import { DriveAudio } from './audio.js';
import { drawGauge, drawMap } from './instruments.js';
import {
  courses,
  district,
  distance,
  heading,
  keys,
  PAINT,
  FREE,
  MAX_PLAYERS,
  RACE_SECONDS,
  angleDelta,
  SPAWN,
} from './world.js';

const $ = (id) => document.getElementById(id);
const audio = new DriveAudio();
const panel = $('panel'),
  content = $('content');
const held = new Set(),
  touches = new Map();
const keyboard = {
  KeyW: keys.gas,
  ArrowUp: keys.gas,
  KeyS: keys.reverse,
  ArrowDown: keys.reverse,
  KeyA: keys.left,
  ArrowLeft: keys.left,
  KeyD: keys.right,
  ArrowRight: keys.right,
  ShiftLeft: keys.boost,
  ShiftRight: keys.boost,
  Space: keys.drift,
};
const params = new URLSearchParams(location.search);
const invite = new URLSearchParams(location.hash.slice(1)).get('race');
let savedName = '';
try {
  savedName = localStorage.getItem('neon-name') || '';
} catch {}
const session = new Session(savedName || '나', handleEvent);
let scene,
  modal = '',
  sound = false,
  snap = true,
  toastTimer,
  copyTimer;
let lastSpeed = -1,
  lastCount = '',
  lastRank = '',
  lastMap = 0;
let startTime = performance.now(),
  lastDraw = startTime,
  frames = 0;

function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2600);
}
function formatTime(time) {
  const hundredths = Math.floor(Math.max(0, time) * 100);
  return [Math.floor(hundredths / 6000), Math.floor(hundredths / 100) % 60, hundredths % 100]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
    .replace(/:(\d\d)$/, '.$1');
}
function bestTime(id, time = 0) {
  const key = 'neon-best-' + id;
  try {
    const best = Number(localStorage.getItem(key));
    if (time > 0 && (!best || time < best)) localStorage.setItem(key, String(time));
    return Number(localStorage.getItem(key));
  } catch {
    return 0;
  }
}
function updateInput() {
  let mask = 0;
  for (const key of held) mask |= keyboard[key];
  for (const button of touches.values()) mask |= keys[button.dataset.key];
  session.input(mask);
}
function release() {
  held.clear();
  for (const button of touches.values()) button.classList.remove('pressed');
  touches.clear();
  updateInput();
}
function dismiss() {
  if (modal === 'joining' && session.host && session.room) session.leave();
  modal = '';
  panel.close();
}
function openPanel(type, title, html) {
  release();
  modal = type;
  $('title').textContent = title;
  content.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function appendDriver(parent, p, description, place) {
  const row = document.createElement('div');
  row.className = 'member';
  row.style.setProperty('--paint', PAINT[p.index]);
  row.innerHTML = '<i></i><span></span><small></small>';
  if (place) {
    const number = document.createElement('b');
    number.textContent = place;
    row.prepend(number);
  }
  row.querySelector('span').textContent = p.name;
  row.querySelector('small').textContent = description;
  parent.append(row);
}
function teamPanel(error = '') {
  if (session.room) {
    openPanel(
      'team',
      '드라이버 ' + session.drivers.length + ' / 8',
      `
      <div id="members"></div>
      <label>초대 링크<input id="link" readonly></label>
      <button class="primary" id="copy">초대 링크 복사</button>
      <p id="signal"></p>
      <button class="glass" id="leave">${session.host ? '게임방 닫기' : '게임방 나가기'}</button>`
    );
    for (const p of session.drivers)
      appendDriver($('members'), p, p.id === 'host' ? '방장' : p === session.me ? '나' : '');
    const url = new URL('race.html', location.href);
    url.hash = 'race=' + session.room;
    $('link').value = url.href;
    $('link').onclick = () => $('link').select();
    $('copy').onclick = async (e) => {
      const button = e.currentTarget;
      try {
        await navigator.clipboard.writeText(url.href);
        button.textContent = '복사 완료!';
      } catch {
        if (!$('link')) return;
        $('link').select();
        button.textContent = '선택된 링크를 복사하세요';
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (button.textContent = '초대 링크 복사'), 2200);
    };
    $('leave').onclick = () => session.leave();
    showSignal();
    return;
  }
  const joining = !!invite && location.hash.includes('race=');
  openPanel(
    'entry',
    joining ? '팀원과 합류하기' : '팀원 초대',
    `
    <p>${joining ? '닉네임을 입력하면 팀원과 같은 도시에 입장해요.' : '최대 8명까지 함께 달릴 수 있어요. 방을 만들고 팀원에게 링크를 보내세요.'}</p>
    <form id="nameForm">
      <label>닉네임<input id="name" placeholder="드라이버 이름" required maxlength="12" autocomplete="nickname"></label>
    </form>
    <p class="warn" id="error" hidden></p>
    <button form="nameForm" class="primary">${joining ? '입장하기' : '게임방 만들기'}</button>`
  );
  $('name').value = savedName;
  $('error').textContent = error;
  $('error').hidden = !error;
  $('nameForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('name').value.trim();
    if (!name) return $('name').focus();
    savedName = name;
    try {
      localStorage.setItem('neon-name', name);
    } catch {}
    if (joining) {
      openPanel('joining', '팀원에게 연결 중', '<p>게임방에 입장하고 있어요…</p>');
      session.connect(invite, name, false);
    } else {
      const room = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) =>
        b.toString(16).padStart(2, '0')
      ).join('');
      session.connect(room, name, true);
      teamPanel();
    }
  };
}
function showSignal() {
  if (!$('signal')) return;
  const el = $('signal');
  el.className = session.status === 'local' ? 'warn' : '';
  if (session.status === 'connecting') el.textContent = '온라인 연결 중…';
  else if (session.status === 'local')
    el.textContent = '신호 서버에 연결되지 않아 지금은 같은 브라우저의 다른 탭에서만 입장할 수 있어요.';
  else el.textContent = '방장이 접속한 동안 방이 유지돼요. 자유 주행 중에만 새 팀원이 입장할 수 있어요.';
}
function options() {
  openPanel(
    'options',
    '주행 메뉴',
    `
    <div class="row"><span>가속 · 제동 / 후진</span><b>W S / ↑ ↓</b></div>
    <div class="row"><span>좌우 조향</span><b>A D / ← →</b></div>
    <div class="row"><span>부스트 · 드리프트</span><b>Shift · Space</b></div>
    <div class="row"><span>시점 · 지도 · 도로 복귀</span><b>C · M · R</b></div>
    <p>민트색 발판을 밟으면 부스트가 충전돼요. 드리프트로 코너를 돌고, 길을 잃으면 도로로 복귀하세요.</p>
    <button id="view" class="glass">시점 변경</button>
    <button id="reset" class="glass">도로 복귀</button>
    ${session.results ? '<button class="glass" id="standings">결과 보기</button>' : ''}
    ${session.host && session.course ? '<button class="primary" id="stop">레이스 종료 · 자유 주행</button>' : ''}
    <a href="./">점심플레이로 돌아가기</a>`
  );
  $('view').onclick = () => {
    scene.changeView();
    dismiss();
  };
  $('reset').onclick = () => {
    session.recover();
    dismiss();
  };
  if ($('standings')) $('standings').onclick = results;
  if ($('stop')) $('stop').onclick = () => session.setCourse(FREE);
}
function chooseCourse(count = 0) {
  const seats = MAX_PLAYERS - session.drivers.length;
  const period = $('period')?.value ?? session.period;
  const weather = $('weather')?.value ?? session.weather;
  openPanel(
    'courses',
    '레이스 설정',
    `
    <div class="conditions">
      <label>시간대<select id="period" class="glass">
        <option value="1">낮</option><option value="0">석양</option><option value="2">밤</option>
      </select></label>
      <label>날씨<select id="weather" class="glass">
        <option value="0">맑음</option><option value="1">비</option><option value="2">눈</option>
      </select></label>
    </div>
    <label class="row">상대 봇
      <select id="bots" class="glass" ${seats ? '' : 'disabled'}></select>
    </label>
    <p>코스를 선택하면 출발해요. 3분 안에 게이트를 순서대로 통과하세요.</p>`
  );
  $('period').value = period;
  $('weather').value = weather;
  function startDrive(id) {
    session.period = Number($('period').value);
    session.weather = Number($('weather').value);
    session.setCourse(id, Number(bots.value));
  }
  const bots = $('bots');
  for (let i = 0; i <= seats; i++) {
    const solo = session.drivers.length === 1;
    bots.add(new Option(i ? i + '대' : solo ? '없음 · 타임 어택' : '없음 · 팀원만', i));
  }
  bots.value = Math.min(count, seats);
  courses.forEach((course, id) => {
    const button = document.createElement('button');
    button.className = 'option';
    const record = bestTime(id);
    button.innerHTML = `<canvas width="200" height="200"></canvas>
      <span>${course.name}<strong>${(course.distance / 1000).toFixed(2)} km · 게이트 ${course.gates.length}개</strong>
      ${record ? '<small>개인 최고 ' + formatTime(record) + '</small>' : ''}</span>
      <svg><use href="#arrow"/></svg>`;
    drawMap(button.querySelector('canvas'), course);
    button.onclick = () => startDrive(id);
    content.append(button);
  });
  const cruise = document.createElement('button');
  cruise.className = 'glass';
  cruise.textContent = '이 날씨로 자유 주행';
  cruise.onclick = () => startDrive(FREE);
  content.append(cruise);
}
function cityMap() {
  openPanel(
    'map',
    '도시 지도',
    `
    <canvas class="city-map" width="640" height="640"></canvas>
    <p>화살표는 내 차, 하늘색 발판은 부스트예요. ${session.course ? '분홍색 경로를 따라 민트색 게이트를 통과하세요.' : ''}</p>`
  );
  refreshMap();
}
function refreshMap() {
  drawMap(content.querySelector('canvas'), session.course, session.drivers, session.me);
}
function results() {
  const winner = session.results[0];
  openPanel(
    'results',
    winner.finish ? '레이스 결과' : '시간 종료',
    `
    <p id="courseName"></p><div id="finishers"></div>
    ${session.host ? '<button class="primary" id="again">다시 달리기</button><button class="glass" id="free">자유 주행으로</button>' : '<p>방장이 다음 주행을 준비하고 있어요.</p>'}`
  );
  const record = bestTime(session.courseId);
  $('courseName').textContent = session.course.name + (record ? ' · 개인 최고 ' + formatTime(record) : '');
  session.results.forEach((p, i) =>
    appendDriver($('finishers'), p, p.finish ? formatTime(p.finish) : '미완주', i + 1)
  );
  if (session.host) {
    $('again').onclick = () => session.setCourse(session.courseId);
    $('free').onclick = () => session.setCourse(FREE);
  }
}
function handleEvent(event, message) {
  if (event === 'status') return showSignal();
  if (event === 'impact' || event === 'checkpoint' || event === 'finish') {
    audio.play(event);
    if (event === 'checkpoint') notify('게이트 통과!');
    if (event === 'finish') {
      bestTime(session.courseId, session.me.finish);
      notify('완주! ' + formatTime(session.me.finish));
    }
    return;
  }
  if (event === 'roster') {
    if (modal === 'team') teamPanel();
    else if (modal === 'courses') chooseCourse(Number($('bots').value));
    else if (message) notify(message);
  }
  if (event === 'leave') {
    modal = '';
    dismiss();
    if (message) teamPanel(message);
    else history.replaceState(null, '', location.pathname);
  }
  if (event === 'joined' || event === 'round') {
    dismiss();
    release();
    lastCount = '';
    if (event === 'joined') notify('게임방에 입장했어요.');
  }
  if (event === 'results') results();
  if (event !== 'roster') snap = true;
  lastRank = '';
  updateHud();
}

function ranking() {
  const order = session.order();
  const key = JSON.stringify(order.map((p) => [p.id, p.next]));
  if (lastRank === key) return;
  lastRank = key;
  const list = $('ranking');
  list.replaceChildren();
  order.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = p === session.me ? 'rank mine' : 'rank';
    row.style.setProperty('--paint', PAINT[p.index]);
    row.innerHTML = '<b>' + (i + 1) + '</b><span></span><small></small>';
    row.querySelector('small').textContent = p.finish ? '완주' : p.next + '/' + session.course.gates.length;
    row.querySelector('span').textContent = p.name;
    list.append(row);
  });
}
function updateHud() {
  const course = session.course;
  const { me, drivers, elapsed } = session;
  const { car } = me;
  $('mode').lastElementChild.textContent = course
    ? course.name
    : session.host
      ? '자유 주행'
      : '자유 주행 · 방장 대기';
  $('partyText').textContent = session.room ? '팀원 ' + drivers.filter((d) => !d.bot).length + '/8' : '팀원 초대';
  $('team').disabled = !!course && !session.room;
  $('start').hidden = !session.results && (!session.host || !!course);
  const action = session.results ? '결과 보기' : '레이스 시작';
  if ($('start').lastChild.textContent !== action) $('start').lastChild.textContent = action;
  $('tracker').hidden = !course;
  $('ranking').hidden = !course || drivers.length < 2;
  $('countdown').hidden = !course || elapsed > 1;
  if (course) {
    if (drivers.length > 1) ranking();
    if (elapsed <= 1) {
      const count = elapsed < 0 ? String(Math.ceil(-elapsed)) : 'GO!';
      if (count !== lastCount) {
        $('countdown').textContent = count;
        audio.play(elapsed < 0 ? 'count' : 'go');
        lastCount = count;
      }
    }
    $('clock').textContent = formatTime(me.finish || Math.min(elapsed, RACE_SECONDS));
    $('progress').textContent = session.results
      ? '레이스 종료'
      : me.finish
        ? '완주 · 팀원 대기 중'
        : '게이트 ' + (me.next + 1) + ' / ' + course.gates.length;
    $('next').hidden = !!me.finish;
    const target = course.gates[me.next];
    const after = course.gates[me.next + 1];
    $('turn').textContent = '';
    if (target) {
      const meters = distance(car, target);
      $('distance').textContent = Math.round(meters) + ' m';
      $('compass').style.transform = 'rotate(' + angleDelta(heading(car, target), car.a) + 'rad)';
      if (after && meters < 105) {
        const before = course.gates[me.next - 1] || SPAWN;
        const change = angleDelta(heading(target, after), heading(before, target));
        $('turn').textContent = Math.abs(change) < 0.1 ? '↑ 직진' : change > 0 ? '우회전 ↱' : '↰ 좌회전';
      }
    }
  }
  const speed = Math.round(Math.abs(car.speed) * 3.6);
  if (lastSpeed !== speed) {
    $('speed').textContent = speed;
    $('gear').textContent = speed < 1 ? 'N' : car.speed < 0 ? 'R' : Math.min(6, Math.ceil(speed / 34));
    drawGauge($('gauge'), speed);
    lastSpeed = speed;
  }
  $('nitro').querySelector('i').style.width = car.energy * 100 + '%';
  if (performance.now() - lastMap > 70 || snap) {
    $('district').textContent = district(car);
    drawMap($('radar'), course, drivers, me, true);
    if (modal === 'map') refreshMap();
    lastMap = performance.now();
  }
}

function gameLoop(t) {
  const dt = Math.min(0.1, Math.max(0, t - lastDraw) / 1000);
  lastDraw = t;
  session.tick();
  const { car } = session.me;
  audio.update(car.speed, car.boost, car.drift && Math.abs(car.steer) > 0.25);
  updateHud();
  const drawn = scene.draw(session.drivers, session.me, session.course, dt, t / 1000, snap, session.period, session.weather);
  snap = false;
  if (!drawn) {
    frames = 0;
    startTime = t;
    requestAnimationFrame(gameLoop);
    return;
  }
  frames++;
  if (t - startTime > 2400) {
    if ((frames * 1000) / (t - startTime) < 27 && !document.hidden) scene.lowerResolution();
    startTime = t;
    frames = 0;
  }
  requestAnimationFrame(gameLoop);
}

function bindControls() {
  $('options').onclick = options;
  $('team').onclick = () => teamPanel();
  $('close').onclick = dismiss;
  panel.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  panel.onclick = (e) => {
    if (e.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      dismiss();
  };
  $('start').onclick = () => (session.results ? results() : chooseCourse());
  $('map').onclick = cityMap;
  $('recover').onclick = () => session.recover();
  $('camera').onclick = () => scene.changeView();
  $('audio').onclick = () => {
    sound = !sound;
    if (sound) audio.enable();
    else audio.mute();
    $('audio')
      .querySelector('use')
      .setAttribute('href', sound ? '#speaker' : '#muted');
    $('audio').title = sound ? '소리 끄기' : '소리 켜기';
    $('audio').setAttribute('aria-label', $('audio').title);
  };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (panel.open) {
      if (modal === 'map' && e.code === 'KeyM') dismiss();
      return;
    }
    if (keyboard[e.code]) {
      e.preventDefault();
      held.add(e.code);
      updateInput();
    } else if (!e.repeat) {
      if (e.code === 'KeyR') session.recover();
      if (e.code === 'KeyM') cityMap();
      if (e.code === 'KeyC') scene.changeView();
      if (e.code === 'Escape') {
        e.preventDefault();
        options();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (held.delete(e.code)) updateInput();
  });
  for (const btn of document.querySelectorAll('[data-key]')) {
    btn.onpointerdown = (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, btn);
      btn.classList.add('pressed');
      updateInput();
    };
    btn.onlostpointercapture =
      btn.onpointercancel =
      btn.onpointerup =
        (e) => {
          touches.delete(e.pointerId);
          btn.classList.remove('pressed');
          updateInput();
        };
    btn.oncontextmenu = (e) => e.preventDefault();
  }
  window.addEventListener('blur', release);
  window.addEventListener('pagehide', () => session.net?.close());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      release();
      audio.mute();
    } else if (sound) audio.enable();
  });
}

try {
  scene = createScene($('world'), $('labels'));
  bindControls();
  gameLoop(performance.now());
  // Host physics and guest controls keep flowing independently of rendering.
  setInterval(() => {
    updateInput();
    session.tick();
  }, 1000 / 60);
  $('loading').hidden = true;
  if (invite || params.has('team')) teamPanel();
} catch (error) {
  console.error(error);
  $('loading').querySelector('p').textContent =
    '3D 화면을 열 수 없어요. WebGL이 지원되는 브라우저에서 하드웨어 가속을 켜고 다시 열어 주세요.';
}
