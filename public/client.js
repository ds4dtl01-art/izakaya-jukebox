document.addEventListener('DOMContentLoaded', () => {
  const submitBtn = document.getElementById('submit-btn');
  const requesterInput = document.getElementById('requester');
  const titleInput = document.getElementById('title');
  const artistInput = document.getElementById('artist');
  const statusMsg = document.getElementById('status-message');

  // 웹소켓 프로토콜 동적 결정
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${wsProtocol}//${window.location.host}`;
  
  let socket;

  function connectWebSocket() {
    socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log('신청곡 서버에 연결되었습니다.');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'request_success') {
          showStatus(`🎵 신청 완료!<br><b>${data.song.title}</b> 대기열에 추가되었습니다.`, 'success');
          titleInput.value = '';
          artistInput.value = '';
        } else if (data.type === 'request_error') {
          showStatus(`❌ 신청 실패: ${data.message}`, 'error');
        }
      } catch (err) {
        console.error(err);
      }
      submitBtn.disabled = false;
    };

    socket.onclose = () => {
      console.log('서버 연결이 끊겼습니다. 3초 후 재연결을 시도합니다.');
      setTimeout(connectWebSocket, 3000);
    };

    socket.onerror = (err) => {
      console.error('소켓 에러 발생:', err);
    };
  }

  connectWebSocket();

  submitBtn.addEventListener('click', () => {
    const title = titleInput.value.trim();
    const artist = artistInput.value.trim();
    const requester = requesterInput.value.trim() || '손님';

    if (!title) {
      showStatus('❌ 노래 제목은 필수 항목입니다.', 'error');
      return;
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      submitBtn.disabled = true;
      showStatus('신청곡을 전송하고 있습니다...', 'success');
      
      socket.send(JSON.stringify({
        type: 'request_song',
        title,
        artist,
        requester
      }));
    } else {
      showStatus('❌ 서버와 연결되어 있지 않습니다. 와이파이 상태를 확인해주세요.', 'error');
    }
  });

  function showStatus(text, type) {
    statusMsg.innerHTML = text;
    statusMsg.className = `status-message ${type}`;
    statusMsg.classList.remove('hidden');
    
    if (type === 'success' && text.includes('완료')) {
      setTimeout(() => {
        statusMsg.classList.add('hidden');
      }, 5000);
    }
  }
});
