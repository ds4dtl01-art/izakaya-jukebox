let player;
let queue = [];
let currentSong = null;
let recommendations = [];
let socket;

const vinylRecord = document.getElementById('vinyl-record');
const tonearm = document.getElementById('tonearm');
const currentTitle = document.getElementById('current-title');
const currentArtist = document.getElementById('current-artist');
const currentRequester = document.getElementById('current-requester');
const queueList = document.getElementById('queue-list');
const queueCount = document.getElementById('queue-count');
const recList = document.getElementById('recommendation-list');

const btnPlayPause = document.getElementById('btn-play-pause');
const btnNext = document.getElementById('btn-next');

const adminModeBtn = document.getElementById('admin-mode-btn');
const adminModal = document.getElementById('admin-modal');
const btnModalSave = document.getElementById('btn-modal-save');
const btnModalClose = document.getElementById('btn-modal-close');
const recInputsContainer = document.getElementById('rec-inputs-container');

// 유튜브 IFrame Player API 동적 로드
const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

window.onYouTubeIframeAPIReady = function() {
  player = new YT.Player('yt-player', {
    height: '180',
    width: '320',
    videoId: '',
    playerVars: {
      'autoplay': 0,
      'controls': 0,
      'disablekb': 1,
      'fs': 0,
      'rel': 0,
      'modestbranding': 1,
      'origin': window.location.origin
    },
    events: {
      'onReady': onPlayerReady,
      'onStateChange': onPlayerStateChange,
      'onError': onPlayerError
    }
  });
};

function onPlayerReady(event) {
  console.log('유튜브 플레이어가 웹 브라우저에서 준비되었습니다.');
  event.target.unMute();
  event.target.setVolume(80);
  checkQueue();
}

function onPlayerStateChange(event) {
  if (event.data === YT.PlayerState.PLAYING) {
    setPlaybackUI(true);
  } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
    setPlaybackUI(false);
    if (event.data === YT.PlayerState.ENDED) {
      playNext();
    }
  }
}

function onPlayerError(event) {
  console.error('재생 중 에러가 발생했습니다:', event.data);
  setTimeout(() => {
    playNext();
  }, 3000);
}

function setPlaybackUI(isPlaying) {
  if (isPlaying) {
    vinylRecord.classList.add('playing');
    tonearm.classList.add('playing');
    btnPlayPause.textContent = '⏸';
  } else {
    vinylRecord.classList.remove('playing');
    tonearm.classList.remove('playing');
    btnPlayPause.textContent = '▶';
  }
}

// 다음 곡 재생
function playNext() {
  if (queue.length > 0) {
    currentSong = queue.shift();
    updateQueueUI();

    currentTitle.textContent = currentSong.title;
    currentArtist.textContent = currentSong.artist;
    currentRequester.textContent = `신청자: ${currentSong.requester}`;

    if (player && player.loadVideoById) {
      player.loadVideoById(currentSong.videoId);
      player.playVideo();
    }
  } else {
    currentSong = null;
    currentTitle.textContent = '재생할 곡을 신청해주세요';
    currentArtist.textContent = '-';
    currentRequester.textContent = '신청자: -';
    setPlaybackUI(false);
  }
}

function checkQueue() {
  if (!currentSong && queue.length > 0) {
    playNext();
  }
}

// 대기열 렌더링
function updateQueueUI() {
  queueList.innerHTML = '';
  queueCount.textContent = `${queue.length}곡 대기 중`;

  queue.forEach((song, index) => {
    const li = document.createElement('li');
    li.className = 'queue-item';
    li.innerHTML = `
      <img class="queue-item-thumb" src="${song.thumbnail || 'https://via.placeholder.com/45'}" alt="Thumb">
      <div class="queue-item-info">
        <div class="queue-item-title">${song.title}</div>
        <div class="queue-item-artist">${song.artist}</div>
        <div class="queue-item-requester">신청자: ${song.requester}</div>
      </div>
      <div class="queue-item-actions">
        <button class="queue-btn queue-btn-top" onclick="promoteSong(${index})">우선</button>
        <button class="queue-btn queue-btn-del" onclick="deleteSong(${index})">삭제</button>
      </div>
    `;
    queueList.appendChild(li);
  });
}

window.promoteSong = function(index) {
  if (index > 0) {
    const song = queue.splice(index, 1)[0];
    queue.unshift(song);
    updateQueueUI();
  }
};

window.deleteSong = function(index) {
  queue.splice(index, 1);
  updateQueueUI();
};

// 추천곡 렌더링
function renderRecommendations() {
  recList.innerHTML = '';
  recommendations.forEach(rec => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="rec-title">${rec.title}</div>
      <div class="rec-artist">${rec.artist}</div>
    `;
    li.addEventListener('click', () => {
      const songInfo = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        title: rec.title,
        artist: rec.artist,
        videoId: rec.videoId,
        thumbnail: `https://img.youtube.com/vi/${rec.videoId}/default.jpg`,
        requester: '오늘의 추천곡'
      };
      queue.push(songInfo);
      updateQueueUI();
      checkQueue();
    });
    recList.appendChild(li);
  });
}

// Websocket 연결 설정 (호스트 세션 등록)
function initWebSocket() {
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws';
  const wsUrl = `${wsProtocol}//${window.location.host}`;
  socket = new WebSocket(wsUrl);

  socket.onopen = () => {
    console.log('중계 웹소켓 서버와 정상적으로 연결되었습니다.');
    socket.send(JSON.stringify({ type: 'register_host' }));
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'add_to_queue') {
        queue.push(data.song);
        updateQueueUI();
        checkQueue();
      }
    } catch (err) {
      console.error('웹소켓 수신 에러:', err);
    }
  };

  socket.onclose = () => {
    console.log('웹소켓 세션이 닫혔습니다. 3초 후 재접속을 시도합니다.');
    setTimeout(initWebSocket, 3000);
  };
}

// 초기화 호출
async function initApp() {
  try {
    const response = await fetch('/api/info');
    const info = await response.json();
    
    document.getElementById('qr-image').src = info.qrCodeDataUrl;
    document.getElementById('connect-url').textContent = info.serverUrl;
    
    recommendations = info.recommendations;
    renderRecommendations();
    
    initWebSocket();
  } catch (err) {
    console.error('초기 데이터 획득 실패:', err);
  }
}

btnPlayPause.addEventListener('click', () => {
  if (!player) return;
  const state = player.getPlayerState();
  if (state === YT.PlayerState.PLAYING) {
    player.pauseVideo();
  } else if (state === YT.PlayerState.PAUSED || state === YT.PlayerState.CUED) {
    player.playVideo();
  } else if (!currentSong && queue.length > 0) {
    playNext();
  }
});

btnNext.addEventListener('click', () => {
  playNext();
});

adminModeBtn.addEventListener('click', () => {
  recInputsContainer.innerHTML = '';
  recommendations.forEach((rec, idx) => {
    const item = document.createElement('div');
    item.className = 'rec-input-item';
    item.innerHTML = `
      <div class="index-label">추천곡 ${idx + 1}</div>
      <div class="rec-input-row">
        <input type="text" placeholder="노래 제목" value="${rec.title}" id="rec-title-${idx}">
        <input type="text" placeholder="가수 이름" value="${rec.artist}" id="rec-artist-${idx}">
      </div>
      <div class="rec-input-row" style="margin-top: 5px;">
        <input type="text" placeholder="유튜브 Video ID" value="${rec.videoId}" id="rec-videoid-${idx}">
      </div>
    `;
    recInputsContainer.appendChild(item);
  });
  adminModal.classList.remove('hidden');
});

btnModalClose.addEventListener('click', () => {
  adminModal.classList.add('hidden');
});

btnModalSave.addEventListener('click', async () => {
  const newRecs = [];
  let hasEmpty = false;

  for (let i = 0; i < recommendations.length; i++) {
    const titleVal = document.getElementById(`rec-title-${i}`).value.trim();
    const artistVal = document.getElementById(`rec-artist-${i}`).value.trim();
    const videoIdVal = document.getElementById(`rec-videoid-${i}`).value.trim();

    if (!titleVal || !videoIdVal) {
      hasEmpty = true;
      break;
    }
    
    newRecs.push({
      id: (i + 1).toString(),
      title: titleVal,
      artist: artistVal || 'Unknown',
      videoId: videoIdVal
    });
  }

  if (hasEmpty) {
    alert('모든 추천곡의 제목과 유튜브 Video ID를 올바르게 입력해주세요.');
    return;
  }

  try {
    const response = await fetch('/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRecs)
    });
    const result = await response.json();
    if (result.success) {
      recommendations = newRecs;
      renderRecommendations();
      adminModal.classList.add('hidden');
    } else {
      alert('추천곡 저장을 실패했습니다.');
    }
  } catch (err) {
    console.error(err);
    alert('서버 저장 실패.');
  }
});

// 로딩
initApp();
