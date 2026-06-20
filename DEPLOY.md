# 🏮 이자카야 주크박스 웹 서비스 무료 배포 가이드 (Render.com)

이 프로젝트는 이제 데스크톱 전용 일렉트론 앱에서 **독립된 풀스택 Node.js 웹 애플리케이션**으로 리팩토링이 완료되었습니다. 
아래 가이드를 따라 깃허브(GitHub)에 코드를 올린 뒤 **Render.com** 서비스를 이용하면 **완전 무료**로 웹 상에 배포하여 매장에 적용할 수 있습니다.

---

## 1단계: GitHub에 소스 코드 업로드하기

본 프로그램을 Render.com에 연결하려면 먼저 사장님의 개인 GitHub 저장소에 코드를 올려야 합니다.

1. **GitHub 로그인 및 새 저장소 생성**:
   - [GitHub.com](https://github.com)에 로그인합니다.
   - 우측 상단의 **`[New]`** 버튼을 눌러 새 저장소(Repository)를 만듭니다.
   - 저장소 이름(예: `izakaya-jukebox`)을 적고, Public(공개) 또는 Private(비공개) 중 원하는 것을 선택한 뒤 **`[Create repository]`**를 누릅니다.

2. **명령 프롬프트(CMD)에서 코드 올리기**:
   컴퓨터에서 CMD(명령 프롬프트) 창을 열고 아래 명령어를 순서대로 한 줄씩 입력하여 깃허브로 코드를 보냅니다.
   ```cmd
   cd /d "c:\Users\user\Desktop\SWoperation"
   git init
   git add .
   git commit -m "feat: migrate to fullstack web app"
   git branch -M main
   git remote add origin https://github.com/사장님계정명/izakaya-jukebox.git
   git push -u origin main
   ```
   *(※ `https://github.com/사장님계정명/izakaya-jukebox.git` 부분은 본인의 깃허브 생성 페이지에 나오는 주소로 대체하여 입력합니다)*

---

## 2단계: Render.com에서 1분 만에 무료 배포하기

Render.com은 Node.js 서버를 무료로 호스팅해주는 검증된 플랫폼입니다.

1. **Render 가입 및 연동**:
   - [Render.com](https://render.com)에 접속하여 **GitHub 계정으로 가입(Sign Up with GitHub)**합니다.

2. **새 웹 서비스 생성**:
   - 대시보드 우측 상단의 **`[New +]`** 버튼을 누르고 **`[Web Service]`**를 선택합니다.
   - **`[Build and deploy from a Git repository]`** 옵션을 선택하고 Next를 누릅니다.

3. **저장소 연결**:
   - 방금 GitHub에 생성하여 올린 `izakaya-jukebox` 저장소 목록 옆의 **`[Connect]`** 버튼을 클릭합니다.

4. **배포 설정값 입력**:
   아래 설정값 항목을 그대로 입력해 줍니다.
   - **Name**: `my-izakaya-jukebox` (원하는 영문 이름 입력)
   - **Region**: `Singapore` 또는 `Oregon` (아시아 지역인 Singapore 추천)
   - **Branch**: `main`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: **`Free`** (기본 선택되어 있는 무료 플랜 사용)

5. **최종 배포**:
   - 화면 하단의 **`[Deploy Web Service]`** 버튼을 클릭하면 배포가 자동으로 시작됩니다.
   - 약 1~2분 뒤 로그에 `Midnight Citypop Jukebox 서버가 포트 ...에서 작동을 개시했습니다.`가 출력되면 완료됩니다!
   - 화면 좌측 상단에 부여된 무료 도메인 주소(예: `https://my-izakaya-jukebox.onrender.com`)를 클릭하면 정상적으로 작동하는 주크박스 웹 앱이 열립니다.

---

## 3단계: 매장 실제 운영법

- **사장님 화면(주크박스 모니터)**: 매장 스피커와 연결된 카운터 PC나 태블릿 브라우저로 `https://사장님도메인.onrender.com/jukebox` 경로에 접속해서 틀어놓기만 하면 됩니다. 
  *(접속 시 화면에 QR코드 및 도메인이 자동으로 반영되어 표기됩니다)*
- **손님 신청 화면**: 테이블의 QR 코드를 스캔하거나 `https://사장님도메인.onrender.com`에 스마트폰(LTE/5G/무선 와이파이 무관)으로 접속하여 편하게 신청곡을 전송하면 매장 화면 대기열에 실시간 연동되어 음악이 흘러나옵니다!

---

### ⚠️ 무료 플랜 주의사항 (Free Tier)
Render 무료 서비스는 **15분 동안 손님 접속이나 음악 신청이 없으면 서버가 일시적인 휴면(Sleep) 상태**에 들어갑니다. 휴면 상태일 때 누군가 첫 접속을 시도하면 서버가 잠에서 깨어나는 시간(약 50초)이 지난 후 페이지가 정상적으로 열립니다. (영업 개시 전에 한 번 브라우저로 접속해 두는 것을 권장합니다.)
