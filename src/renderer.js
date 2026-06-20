let player;
let queue = [];
let currentSong = null;
let recommendations = [];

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

// API 로드 완료 콜백
window.onYouTubeIframeAPIReady = function() {
  player = new YT.Player('yt-player', {
    height: '180',
    width: '320',
    videoId: '', // 최초 로드 시에는 공백
    playerVars: {
      'autoplay': 0,
      'controls': 0,
      'disablekb': 1,
      'fs': 0,
      'rel': 0,
      'modestbranding': 1,
      'origin': 'http://localhost'
    },
    events: {
      'onReady': onPlayerReady,
      'onStateChange': onPlayerStateChange,
      'onError': onPlayerError
    }
  });
};

function onPlayerReady(event) {
  console.log('유튜브 플레이어가 준비되었습니다.');
  event.target.unMute();
  event.target.setVolume(80);
  checkQueue();
}

function onPlayerStateChange(event) {
  // YT.PlayerState.PLAYING = 1, PAUSED = 2, ENDED = 0, CUED = 5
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
  console.error('재생 중 에러 발생 (저작권 제한 등):', event.data);
  // 오류 시 3초 대기 후 다음 곡 재생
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

// 다음 곡 재생 로직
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

// 대기열 UI 업데이트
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

// 노래 우선 배치
window.promoteSong = function(index) {
  if (index > 0) {
    const song = queue.splice(index, 1)[0];
    queue.unshift(song);
    updateQueueUI();
  }
};

// 노래 대기열 삭제
window.deleteSong = function(index) {
  queue.splice(index, 1);
  updateQueueUI();
};

// 오늘의 추천곡 목록 렌더링
function renderRecommendations() {
  recList.innerHTML = '';
  recommendations.forEach(rec => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="rec-title">${rec.title}</div>
      <div class="rec-artist">${rec.artist}</div>
    `;
    li.addEventListener('click', () => {
      // 추천곡 클릭 시 대기열에 즉시 추가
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

// 메인 앱 초기 정보 가져오기
async function initApp() {
  try {
    const info = await window.electronAPI.getAppInfo();
    
    // QR코드 및 모바일 신청 URL 바인딩
    document.getElementById('qr-image').src = info.qrCodeDataUrl;
    document.getElementById('connect-url').textContent = info.mobileUrl;
    
    recommendations = info.recommendations;
    renderRecommendations();
  } catch (err) {
    console.error('초기화 데이터 획득 실패:', err);
  }
}

// 실시간 신청곡 접수
window.electronAPI.onAddToQueue((songInfo) => {
  queue.push(songInfo);
  updateQueueUI();
  checkQueue();
});

// 재생/일시정지 및 다음 곡 수동 제어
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

// 관리자 추천곡 편집 모달 관리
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
        <input type="text" placeholder="유튜브 Video ID (예: gvdAPa0_Fk8)" value="${rec.videoId}" id="rec-videoid-${idx}">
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
    alert('모든 추천곡의 노래 제목과 유튜브 Video ID를 빠짐없이 입력해주세요.');
    return;
  }

  const result = await window.electronAPI.saveRecommendations(newRecs);
  if (result.success) {
    recommendations = newRecs;
    renderRecommendations();
    adminModal.classList.add('hidden');
  } else {
    alert('추천곡 정보를 저장하지 못했습니다.');
  }
});

// 초기 구동
initApp();
