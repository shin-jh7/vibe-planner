const STORAGE_KEYS = {
  notes: "summerStudyPlanner.notes",
  codeNotes: "summerStudyPlanner.codeNotes",
  images: "summerStudyPlanner.images"
};

const POMODORO = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
  roundsBeforeLongBreak: 4
};

let timerId = null;
let remainingTime = 25 * 60;
let isRunning = false;
let timerMode = "basic";
let pomodoroMode = "focus";
let pomodoroRound = 1;

let notes = loadFromStorage(STORAGE_KEYS.notes, []);
let codeNotes = loadFromStorage(STORAGE_KEYS.codeNotes, []);
let galleryImages = loadFromStorage(STORAGE_KEYS.images, []);

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const todayText = $("#todayText");
const statusText = $("#statusText");
const timerDisplay = $("#timerDisplay");
const minuteInput = $("#minuteInput");
const secondInput = $("#secondInput");
const basicModeBtn = $("#basicModeBtn");
const pomodoroModeBtn = $("#pomodoroModeBtn");
const basicTimerControls = $("#basicTimerControls");
const pomodoroInfo = $("#pomodoroInfo");
const pomodoroDots = $("#pomodoroDots");
const pomodoroModeLabel = $("#pomodoroModeLabel");
const pomodoroRoundLabel = $("#pomodoroRoundLabel");

const noteTitle = $("#noteTitle");
const noteContent = $("#noteContent");
const markdownPreview = $("#markdownPreview");
const notesList = $("#notesList");

const codeTitle = $("#codeTitle");
const codeLanguage = $("#codeLanguage");
const codeContent = $("#codeContent");
const codeList = $("#codeList");

const imageTitle = $("#imageTitle");
const imageInput = $("#imageInput");
const galleryGrid = $("#galleryGrid");
const imageModal = $("#imageModal");
const modalTitle = $("#modalTitle");
const modalImage = $("#modalImage");

function init() {
  setTodayText();
  bindNavigation();
  bindTimerEvents();
  bindNoteEvents();
  bindCodeEvents();
  bindGalleryEvents();
  updateTimerDisplay();
  renderNotes();
  renderCodeNotes();
  renderGallery();
  updateMarkdownPreview();
}

function setTodayText() {
  const today = new Date();
  todayText.textContent = today.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  });
}

function bindNavigation() {
  $$(".nav-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const sectionId = button.dataset.section;

      $$(".nav-btn").forEach((btn) => btn.classList.remove("active"));
      $$(".content-section").forEach((section) => section.classList.remove("active"));

      button.classList.add("active");
      $(`#${sectionId}`).classList.add("active");
    });
  });
}

function bindTimerEvents() {
  $("#startTimerBtn").addEventListener("click", startTimer);
  $("#pauseTimerBtn").addEventListener("click", pauseTimer);
  $("#resetTimerBtn").addEventListener("click", resetTimer);

  basicModeBtn.addEventListener("click", () => switchTimerMode("basic"));
  pomodoroModeBtn.addEventListener("click", () => switchTimerMode("pomodoro"));

  minuteInput.addEventListener("input", syncBasicInputTime);
  secondInput.addEventListener("input", syncBasicInputTime);
}

function switchTimerMode(mode) {
  pauseTimer();
  timerMode = mode;

  basicModeBtn.classList.toggle("active", mode === "basic");
  pomodoroModeBtn.classList.toggle("active", mode === "pomodoro");
  basicTimerControls.classList.toggle("hidden", mode !== "basic");
  pomodoroInfo.classList.toggle("hidden", mode !== "pomodoro");
  pomodoroDots.classList.toggle("hidden", mode !== "pomodoro");

  if (mode === "basic") {
    syncBasicInputTime();
    setStatus("기본 타이머 모드입니다.");
  } else {
    pomodoroMode = "focus";
    pomodoroRound = 1;
    remainingTime = POMODORO.focus;
    updatePomodoroView();
    updateTimerDisplay();
    setStatus("포모도로 모드입니다. 25분 집중부터 시작합니다.");
  }
}

function syncBasicInputTime() {
  if (timerMode !== "basic" || isRunning) return;
  const minutes = Math.max(0, Number(minuteInput.value) || 0);
  const seconds = Math.min(59, Math.max(0, Number(secondInput.value) || 0));
  secondInput.value = seconds;
  remainingTime = minutes * 60 + seconds;
  updateTimerDisplay();
}

function startTimer() {
  if (isRunning) return;

  if (timerMode === "basic" && remainingTime <= 0) {
    syncBasicInputTime();
  }

  if (remainingTime <= 0) {
    setStatus("시간을 1초 이상 설정해 주세요.");
    return;
  }

  isRunning = true;
  setStatus("타이머가 시작되었습니다.");

  timerId = setInterval(() => {
    remainingTime -= 1;
    updateTimerDisplay();

    if (remainingTime <= 0) {
      finishTimer();
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;
  setStatus("타이머가 일시정지되었습니다.");
}

function resetTimer() {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;

  if (timerMode === "basic") {
    syncBasicInputTime();
  } else {
    pomodoroMode = "focus";
    pomodoroRound = 1;
    remainingTime = POMODORO.focus;
    updatePomodoroView();
    updateTimerDisplay();
  }

  setStatus("타이머가 초기화되었습니다.");
}

function finishTimer() {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;

  if (timerMode === "pomodoro") {
    setStatus("포모도로 단계가 완료되었습니다. 다음 단계로 전환합니다.");
    alert("포모도로 단계가 완료되었습니다!");
    moveToNextPomodoroStep();
  } else {
    remainingTime = 0;
    updateTimerDisplay();
    setStatus("타이머가 종료되었습니다.");
    alert("타이머가 종료되었습니다!");
  }
}

function moveToNextPomodoroStep() {
  if (pomodoroMode === "focus") {
    if (pomodoroRound >= POMODORO.roundsBeforeLongBreak) {
      pomodoroMode = "longBreak";
      remainingTime = POMODORO.longBreak;
    } else {
      pomodoroMode = "shortBreak";
      remainingTime = POMODORO.shortBreak;
    }
  } else {
    if (pomodoroMode === "longBreak") {
      pomodoroRound = 1;
    } else {
      pomodoroRound += 1;
    }
    pomodoroMode = "focus";
    remainingTime = POMODORO.focus;
  }

  updatePomodoroView();
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const safeTime = Math.max(0, remainingTime);
  const minutes = Math.floor(safeTime / 60).toString().padStart(2, "0");
  const seconds = (safeTime % 60).toString().padStart(2, "0");
  timerDisplay.textContent = `${minutes}:${seconds}`;
}

function updatePomodoroView() {
  const labelMap = {
    focus: "집중 시간",
    shortBreak: "짧은 휴식",
    longBreak: "긴 휴식"
  };

  pomodoroModeLabel.textContent = labelMap[pomodoroMode];
  pomodoroRoundLabel.textContent = `${pomodoroRound} / ${POMODORO.roundsBeforeLongBreak} 라운드`;

  $$("#pomodoroDots .dot").forEach((dot, index) => {
    dot.classList.toggle("active", index < pomodoroRound);
  });
}

function bindNoteEvents() {
  noteContent.addEventListener("input", updateMarkdownPreview);
  noteTitle.addEventListener("input", updateMarkdownPreview);
  $("#saveNoteBtn").addEventListener("click", saveNote);
  $("#clearNoteBtn").addEventListener("click", clearNoteInput);
}

function saveNote() {
  const title = noteTitle.value.trim();
  const content = noteContent.value.trim();

  if (!title || !content) {
    setStatus("노트 제목과 내용을 모두 입력해 주세요.");
    return;
  }

  notes.unshift({
    id: Date.now(),
    title,
    content,
    createdAt: new Date().toLocaleString("ko-KR")
  });

  saveToStorage(STORAGE_KEYS.notes, notes);
  clearNoteInput();
  renderNotes();
  setStatus("학습 노트가 저장되었습니다.");
}

function clearNoteInput() {
  noteTitle.value = "";
  noteContent.value = "";
  updateMarkdownPreview();
}

function renderNotes() {
  if (notes.length === 0) {
    notesList.innerHTML = '<p class="empty-preview">저장된 학습 노트가 없습니다.</p>';
    return;
  }

  notesList.innerHTML = notes.map((note) => `
    <article class="saved-item">
      <div class="saved-item-header">
        <div>
          <h4>${escapeHtml(note.title)}</h4>
          <small>${escapeHtml(note.createdAt)}</small>
        </div>
        <div class="item-actions">
          <button onclick="loadNote(${note.id})">불러오기</button>
          <button class="danger-btn" onclick="deleteNote(${note.id})">삭제</button>
        </div>
      </div>
      <div class="markdown-preview">${parseMarkdown(note.content)}</div>
    </article>
  `).join("");
}

function loadNote(id) {
  const note = notes.find((item) => item.id === id);
  if (!note) return;
  noteTitle.value = note.title;
  noteContent.value = note.content;
  updateMarkdownPreview();
  setStatus("선택한 노트를 입력 영역으로 불러왔습니다.");
}

function deleteNote(id) {
  if (!confirm("이 학습 노트를 삭제할까요?")) return;
  notes = notes.filter((note) => note.id !== id);
  saveToStorage(STORAGE_KEYS.notes, notes);
  renderNotes();
  setStatus("학습 노트가 삭제되었습니다.");
}

function updateMarkdownPreview() {
  const content = noteContent.value.trim();

  if (!content) {
    markdownPreview.classList.add("empty-preview");
    markdownPreview.textContent = "마크다운 미리보기가 여기에 표시됩니다.";
    return;
  }

  markdownPreview.classList.remove("empty-preview");
  markdownPreview.innerHTML = parseMarkdown(content);
}

function parseMarkdown(markdown) {
  let html = escapeHtml(markdown);

  html = html
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/`([^`]+)`/gim, "<code>$1</code>")
    .replace(/^\- (.*$)/gim, "<li>$1</li>")
    .replace(/\n/gim, "<br />");

  html = html.replace(/(<li>.*?<\/li>)/gims, "<ul>$1</ul>");
  return html;
}

function bindCodeEvents() {
  $("#saveCodeBtn").addEventListener("click", saveCodeNote);
  $("#clearCodeBtn").addEventListener("click", clearCodeInput);
}

function saveCodeNote() {
  const title = codeTitle.value.trim();
  const language = codeLanguage.value;
  const code = codeContent.value.trim();

  if (!title || !code) {
    setStatus("코드 제목과 코드를 모두 입력해 주세요.");
    return;
  }

  codeNotes.unshift({
    id: Date.now(),
    title,
    language,
    code,
    createdAt: new Date().toLocaleString("ko-KR")
  });

  saveToStorage(STORAGE_KEYS.codeNotes, codeNotes);
  clearCodeInput();
  renderCodeNotes();
  setStatus("코드 노트가 저장되었습니다.");
}

function clearCodeInput() {
  codeTitle.value = "";
  codeLanguage.value = "HTML";
  codeContent.value = "";
}

function renderCodeNotes() {
  if (codeNotes.length === 0) {
    codeList.innerHTML = '<p class="empty-preview">저장된 코드 노트가 없습니다.</p>';
    return;
  }

  codeList.innerHTML = codeNotes.map((note) => `
    <article class="saved-item">
      <div class="saved-item-header">
        <div>
          <h4>${escapeHtml(note.title)} <small>(${escapeHtml(note.language)})</small></h4>
          <small>${escapeHtml(note.createdAt)}</small>
        </div>
        <div class="item-actions">
          <button onclick="loadCodeNote(${note.id})">불러오기</button>
          <button onclick="copyCodeNote(${note.id})">복사</button>
          <button class="danger-btn" onclick="deleteCodeNote(${note.id})">삭제</button>
        </div>
      </div>
      <pre><code>${escapeHtml(note.code)}</code></pre>
    </article>
  `).join("");
}

function loadCodeNote(id) {
  const note = codeNotes.find((item) => item.id === id);
  if (!note) return;
  codeTitle.value = note.title;
  codeLanguage.value = note.language;
  codeContent.value = note.code;
  setStatus("선택한 코드 노트를 입력 영역으로 불러왔습니다.");
}

function copyCodeNote(id) {
  const note = codeNotes.find((item) => item.id === id);
  if (!note) return;

  navigator.clipboard.writeText(note.code)
    .then(() => setStatus("코드가 클립보드에 복사되었습니다."))
    .catch(() => setStatus("복사에 실패했습니다. 브라우저 권한을 확인해 주세요."));
}

function deleteCodeNote(id) {
  if (!confirm("이 코드 노트를 삭제할까요?")) return;
  codeNotes = codeNotes.filter((note) => note.id !== id);
  saveToStorage(STORAGE_KEYS.codeNotes, codeNotes);
  renderCodeNotes();
  setStatus("코드 노트가 삭제되었습니다.");
}

function bindGalleryEvents() {
  $("#addImageBtn").addEventListener("click", addImage);
  $("#closeModalBtn").addEventListener("click", closeImageModal);
  imageModal.addEventListener("click", (event) => {
    if (event.target === imageModal) closeImageModal();
  });
}

function addImage() {
  const title = imageTitle.value.trim();
  const file = imageInput.files[0];

  if (!title || !file) {
    setStatus("이미지 제목과 파일을 모두 선택해 주세요.");
    return;
  }

  if (!file.type.startsWith("image/")) {
    setStatus("이미지 파일만 첨부할 수 있습니다.");
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    galleryImages.unshift({
      id: Date.now(),
      title,
      imageData: event.target.result,
      createdAt: new Date().toLocaleString("ko-KR")
    });

    try {
      saveToStorage(STORAGE_KEYS.images, galleryImages);
      imageTitle.value = "";
      imageInput.value = "";
      renderGallery();
      setStatus("이미지가 갤러리에 추가되었습니다.");
    } catch (error) {
      galleryImages.shift();
      setStatus("이미지 저장에 실패했습니다. 이미지 용량을 줄여서 다시 시도해 주세요.");
    }
  };

  reader.readAsDataURL(file);
}

function renderGallery() {
  if (galleryImages.length === 0) {
    galleryGrid.innerHTML = '<div class="card empty-preview">저장된 이미지가 없습니다.</div>';
    return;
  }

  galleryGrid.innerHTML = galleryImages.map((image) => `
    <article class="gallery-item">
      <img src="${image.imageData}" alt="${escapeHtml(image.title)}" onclick="openImageModal(${image.id})" />
      <div class="gallery-item-body">
        <h4>${escapeHtml(image.title)}</h4>
        <small>${escapeHtml(image.createdAt)}</small>
        <div class="item-actions" style="margin-top: 12px;">
          <button onclick="openImageModal(${image.id})">크게 보기</button>
          <button class="danger-btn" onclick="deleteImage(${image.id})">삭제</button>
        </div>
      </div>
    </article>
  `).join("");
}

function openImageModal(id) {
  const image = galleryImages.find((item) => item.id === id);
  if (!image) return;
  modalTitle.textContent = image.title;
  modalImage.src = image.imageData;
  imageModal.classList.remove("hidden");
}

function closeImageModal() {
  imageModal.classList.add("hidden");
  modalImage.src = "";
}

function deleteImage(id) {
  if (!confirm("이 이미지를 삭제할까요?")) return;
  galleryImages = galleryImages.filter((image) => image.id !== id);
  saveToStorage(STORAGE_KEYS.images, galleryImages);
  renderGallery();
  setStatus("이미지가 삭제되었습니다.");
}

function saveToStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function loadFromStorage(key, fallback) {
  try {
    const rawData = localStorage.getItem(key);
    return rawData ? JSON.parse(rawData) : fallback;
  } catch (error) {
    return fallback;
  }
}

function setStatus(message) {
  statusText.textContent = message;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

init();
