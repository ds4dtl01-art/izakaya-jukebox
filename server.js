const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const qrcode = require('qrcode');
const os = require('os');
const fs = require('fs');
const path = require('path');
const ytSearch = require('yt-search');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 80;
const REC_FILE = path.join(__dirname, 'recommendations.json');

// 기본 추천곡 (80년대 시티팝 감성)
const defaultRecommendations = [
  { id: '1', title: 'Stay With Me', artist: 'Miki Matsubara', videoId: 'gvdAPa0_Fk8' },
  { id: '2', title: 'Plastic Love', artist: 'Mariya Takeuchi', videoId: '3bNITQR4Uso' },
  { id: '3', title: 'Sparkle', artist: 'Tatsuro Yamashita', videoId: 'gQ99OMlI5cg' },
  { id: '4', title: 'Remember Summer Days', artist: 'Anri', videoId: '7P2tS9j2QO0' }
];

function loadRecommendations() {
  if (fs.existsSync(REC_FILE)) {
    try {
      const data = fs.readFileSync(REC_FILE, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load recommendations:', e);
      return defaultRecommendations;
    }
  }
  return defaultRecommendations;
}

function saveRecommendations(recs) {
  try {
    fs.writeFileSync(REC_FILE, JSON.stringify(recs, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save recommendations:', e);
  }
}

// 로컬 IP 주소 가져오기
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// API 엔드포인트
app.get('/api/info', async (req, res) => {
  // 클라우드 환경에서는 호스트 도메인을 기준으로 URL 추출
  const host = req.headers.host || `${getLocalIP()}:${PORT}`;
  const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  const serverUrl = `${protocol}://${host}`;

  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await qrcode.toDataURL(serverUrl);
  } catch (err) {
    console.error('QR코드 생성 실패:', err);
  }

  res.json({
    serverUrl,
    qrCodeDataUrl,
    recommendations: loadRecommendations()
  });
});

app.post('/api/recommendations', (req, res) => {
  const newRecs = req.body;
  if (Array.isArray(newRecs)) {
    saveRecommendations(newRecs);
    return res.json({ success: true });
  }
  res.status(400).json({ success: false, message: 'Invalid data format' });
});

app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ success: false, message: 'Missing query parameter q' });
  }

  try {
    const searchResult = await ytSearch(query);
    if (searchResult.videos && searchResult.videos.length > 0) {
      const formatted = searchResult.videos.slice(0, 5).map(v => ({
        title: v.title,
        videoId: v.videoId,
        thumbnail: v.thumbnail,
        duration: v.duration.timestamp,
        artist: v.author.name
      }));
      return res.json({ success: true, videos: formatted });
    }
    res.json({ success: true, videos: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Search error' });
  }
});

// Websocket 통신 중계
let hostSocket = null;

wss.on('connection', (ws) => {
  console.log('새로운 웹소켓 연결이 개시되었습니다.');

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message);
      
      // 1. 호스트(사장님 주화면) 등록
      if (data.type === 'register_host') {
        console.log('주크박스 재생 화면(Host)이 연결되었습니다.');
        hostSocket = ws;
        ws.send(JSON.stringify({ type: 'registered', message: 'Host registered successfully' }));
      }
      
      // 2. 손님이 노래를 신청했을 때
      else if (data.type === 'request_song') {
        const { title, artist, requester } = data;
        const query = `${title} ${artist}`.trim();
        console.log(`신청곡 요청: ${query} (신청자: ${requester})`);

        const searchResult = await ytSearch(query);
        const videos = searchResult.videos;

        if (videos && videos.length > 0) {
          const video = videos[0];
          const songInfo = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
            title: video.title,
            artist: artist || video.author.name,
            videoId: video.videoId,
            thumbnail: video.thumbnail,
            duration: video.duration.timestamp,
            requester: requester || '손님'
          };

          // 호스트 화면이 켜져 있다면 실시간으로 대기열에 주입
          if (hostSocket && hostSocket.readyState === WebSocket.OPEN) {
            hostSocket.send(JSON.stringify({ type: 'add_to_queue', song: songInfo }));
            ws.send(JSON.stringify({ type: 'request_success', song: songInfo }));
          } else {
            console.warn('활성화된 주크박스 본 화면(Host) 세션이 존재하지 않습니다.');
            ws.send(JSON.stringify({ type: 'request_error', message: '매장 주크박스 화면이 활성화되어 있지 않습니다.' }));
          }
        } else {
          ws.send(JSON.stringify({ type: 'request_error', message: '유튜브 검색 결과가 없습니다.' }));
        }
      }
    } catch (err) {
      console.error('웹소켓 데이터 처리 오류:', err);
    }
  });

  ws.on('close', () => {
    if (ws === hostSocket) {
      console.log('주크박스 재생 화면(Host)과의 연결이 닫혔습니다.');
      hostSocket = null;
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Midnight Citypop Jukebox 서버가 포트 ${PORT}에서 작동을 개시했습니다.`);
});
