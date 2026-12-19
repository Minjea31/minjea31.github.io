(() => {
  const owner = 'Minjea31';
  const root = 'https://api.github.com/';
  const paths = [
    'search/commits?q=author%3AMinjea31+user%3AMinjea31&sort=committer-date&order=desc&per_page=30',
    'users/Minjea31/repos?type=owner&sort=created&direction=desc&per_page=30'
  ];
  const interval = 10 * 60 * 1000;
  const key = 'public-activity-v1';
  const byId = id => document.getElementById(id);
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'
  });
  const size = 3;
  let rows = [], page = 0, busy = false, lastAttempt = 0;

  function link(href, label) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    a.title = label;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }

  function render() {
    const count = Math.ceil(rows.length/size);
    page = Math.max(0, Math.min(page,count-1));
    byId('newer').disabled = page === 0;
    byId('older').disabled = page+1 >= count;
    byId('page-count').textContent = count ? (page+1)+' / '+count : '–';
    byId('activity-fallback').hidden = rows.length > 0;
    const body = byId('activity-rows');
    body.replaceChildren();
    for (const item of rows.slice(page*size,(page+1)*size)) {
      const tr = body.insertRow();
      const base = 'https://github.com/'+owner+'/'+encodeURIComponent(item.repo);
      const time = document.createElement('time');
      time.dateTime = item.date;
      time.textContent = date.format(new Date(item.date));
      time.title = new Date(item.date).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST';
      tr.insertCell().append(time);
      tr.insertCell().append(link(base,item.repo));
      const action = link(item.sha ? base+'/commit/'+item.sha : base,item.message);
      if (item.sha) {
        const code = document.createElement('code');
        code.textContent = item.sha.slice(0,7);
        action.prepend(code);
      }
      tr.insertCell().append(action);
    }
  }
  byId('newer').onclick = () => {page--;render()};
  byId('older').onclick = () => {page++;render()};

  async function fetchList(path,index) {
    const response = await fetch(root+path,{credentials:'omit',signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw Error('GitHub '+response.status);
    const data = await response.json();
    const list = index===0 ? data.items : data;
    if (!Array.isArray(list) || data.incomplete_results) throw Error('Incomplete response');
    return list;
  }

  async function refresh() {
    if (busy || document.hidden || Date.now()-lastAttempt<interval) return;
    busy = true;
    lastAttempt = Date.now();
    try {
      const responses = await Promise.allSettled(paths.map(fetchList));
      const failed = responses.some(r=>r.status==='rejected');
      const fresh = window.buildActivity(...responses.map(r=>r.value || []));
      if (!failed || !rows.length) rows = fresh;
      if (!failed) {
        try {localStorage.setItem(key, JSON.stringify({rows,at:lastAttempt}))} catch {}
      }
      byId('activity-state').textContent = failed
        ? (rows.length ? '일부 정보가 최신이 아닐 수 있습니다.' : '활동을 불러오지 못했습니다.')
        : (rows.length ? '' : '공개 활동이 없습니다.');
      render();
    } finally { busy = false; }
  }

  try {
    const cache = JSON.parse(localStorage.getItem(key));
    if (cache && Date.now()-cache.at < 86400000 && Array.isArray(cache.rows)) {
      rows = cache.rows;lastAttempt = cache.at;
      byId('activity-state').textContent = '';
      render();
    }
  } catch {}
  refresh();
  document.addEventListener('visibilitychange',refresh);
  window.setInterval(refresh,60000);
})();
