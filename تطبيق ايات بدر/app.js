// API Constants
const API_TEXT_BASE = 'https://api.alquran.cloud/v1';
const API_AUDIO_BASE = 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps';
// App State
let state = {
    allSurahs: [],
    currentSurah: null,
    currentSurahData: null,
    currentAyahIndex: -1,
    repeatCount: 1, // 1 means play once, 2 means play twice, etc. 0 means infinite
    currentAyahPlayCount: 0,
    playbackSpeed: 1,
    isPlaying: false,
    tafseerData: null,
    tafseerLoading: false
};

// DOM Elements
const sidebar = document.getElementById('sidebar');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const contentOverlay = document.getElementById('content-overlay');
const sidebarFooter = document.getElementById('sidebar-footer');
const installBtns = document.querySelectorAll('.install-btn-trigger');
const homeScreen = document.getElementById('home-screen');
const surahGrid = document.getElementById('surah-grid');
const surahHeader = document.getElementById('surah-header');
const backToSurahsBtn = document.getElementById('back-to-surahs');
const searchInputMain = document.getElementById('search-surah-main');
const versesContainer = document.getElementById('verses-container');
const surahHeaderName = document.getElementById('current-surah-name');
const surahHeaderInfo = document.getElementById('current-surah-info');
const playAllBtn = document.getElementById('play-all-btn');
let deferredPrompt;

// Audio Player UI
const audioPlayer = document.getElementById('main-audio-player');
const playPauseBtn = document.getElementById('play-pause-btn');
const nextBtn = document.getElementById('next-ayah-btn');
const prevBtn = document.getElementById('prev-ayah-btn');
const playIcon = document.getElementById('play-icon');
const playerSurahName = document.getElementById('player-surah-name');
const playerAyahNum = document.getElementById('player-ayah-num');
const progressFilled = document.getElementById('progress-filled');
const progressKnob = document.getElementById('progress-knob');
const audioProgressBar = document.getElementById('audio-progress-bar');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const loopIndicator = document.getElementById('loop-indicator');
const repeatSelect = document.getElementById('repeat-count-select');
const speedSelect = document.getElementById('speed-select');

// Unified Modal
const modal = document.getElementById('unified-modal');
const modalBody = document.getElementById('modal-body');
const modalClose = document.querySelector('.close-btn');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    console.log('App initializing...');
    try {
        await Promise.all([
            fetchSurahs(),
            fetchTafseer()
        ]);
    } catch (err) {
        console.error('Initialization error (data fetch):', err);
    }

    try {
        setupEventListeners();
        setupPWA();
    } catch (err) {
        console.error('Initialization error (setup):', err);
    }
});

function setupPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;

        // Show all install buttons
        installBtns.forEach(btn => {
            if (btn.id === 'install-btn-mobile') {
                btn.style.visibility = 'visible';
            } else {
                // For desktop button, we need to show the footer container
                if (sidebarFooter) sidebarFooter.style.display = 'block';
            }

            btn.onclick = async () => {
                hideInstallPrompts();
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`User response to the install prompt: ${outcome}`);
                deferredPrompt = null;
            };
        });
    });

    window.addEventListener('appinstalled', () => {
        console.log('PWA was installed');
        hideInstallPrompts();
    });
}

function hideInstallPrompts() {
    installBtns.forEach(btn => {
        if (btn.id === 'install-btn-mobile') {
            btn.style.visibility = 'hidden';
        }
    });
    if (sidebarFooter) sidebarFooter.style.display = 'none';
}

async function fetchTafseer() {
    if (state.tafseerData) return;
    state.tafseerLoading = true;
    console.log('Loading Tafseer Muyassar...');
    try {
        const res = await fetch('ar_muyassar.json');
        if (!res.ok) throw new Error('Network response was not ok');
        state.tafseerData = await res.json();
        console.log('Tafseer loaded successfully');
    } catch (err) {
        console.error('Failed to load tafseer:', err);
    } finally {
        state.tafseerLoading = false;
    }
}

function setupEventListeners() {
    // Search Event
    if (searchInputMain) {
        searchInputMain.oninput = (e) => filterSurahs(e.target.value);
    }

    if (backToSurahsBtn) backToSurahsBtn.onclick = showHomeScreen;

    if (playAllBtn) {
        playAllBtn.onclick = () => {
            playAyah(0);
        };
        playPauseBtn.onclick = togglePlay;
        nextBtn.onclick = playNextAyah;
        prevBtn.onclick = playPrevAyah;


        repeatSelect.onchange = (e) => {
            state.repeatCount = parseInt(e.target.value);
            updateLoopUI();
        };

        speedSelect.onchange = (e) => {
            state.playbackSpeed = parseFloat(e.target.value);
            audioPlayer.playbackRate = state.playbackSpeed;
        };

        audioProgressBar.onclick = (e) => {
            const rect = audioProgressBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            audioPlayer.currentTime = percent * audioPlayer.duration;
        };

        audioPlayer.ontimeupdate = updateProgress;
        audioPlayer.onended = handleAudioEnd;
        audioPlayer.onplay = () => updatePlayerStateUI(true);
        audioPlayer.onpause = () => updatePlayerStateUI(false);
        audioPlayer.onerror = () => {
            console.error("Audio playback error. Moving to next ayah...");
            playNextAyah();
        };

        audioPlayer.onloadedmetadata = () => {
            totalTimeEl.textContent = formatTime(audioPlayer.duration);
        };

        if (modalClose) modalClose.onclick = () => { if (modal) modal.style.display = 'none'; };
        window.onclick = (e) => { if (modal && e.target === modal) modal.style.display = 'none'; };
    }
}

function toggleSidebar() {
    sidebar.classList.toggle('open');
    contentOverlay.classList.toggle('active');
}

async function fetchSurahs() {
    try {
        const res = await fetch(`${API_TEXT_BASE}/surah`);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const data = await res.json();
        state.allSurahs = data.data;
        renderSurahList(state.allSurahs);
    } catch (err) {
        console.error('Fetch Surahs Error:', err);
        if (surahGrid) {
            surahGrid.innerHTML = `<div class="error-msg" style="grid-column: 1/-1; text-align:center; padding: 20px;">
                <p>تعذر تحميل قائمة السور. يرجى التأكد من اتصالك بالإنترنت.</p>
                <button onclick="fetchSurahs()" class="premium-btn" style="margin-top:10px">إعادة المحاولة</button>
            </div>`;
        }
    }
}

function renderSurahList(surahs) {
    surahGrid.innerHTML = surahs.map(surah => `
        <div class="surah-card" onclick="loadSurah(${surah.number})">
            <div class="surah-card-num">${surah.number}</div>
            <div class="surah-card-info">
                <h3>${surah.name}</h3>
                <p>${surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • ${surah.numberOfAyahs} آية</p>
            </div>
            <i class="ph ph-play-circle" style="font-size: 1.2rem; color: var(--accent-gold); opacity: 0.8"></i>
        </div>
    `).join('');
}

function showHomeScreen() {
    homeScreen.classList.remove('hidden');
    surahHeader.classList.add('hidden');
    versesContainer.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function filterSurahs(query) {
    const normalize = (text) => {
        if (!text) return '';
        return text
            .replace(/[\u064B-\u065F]/g, "") // Remove harakat (diacritics)
            .replace(/[أإآ]/g, "ا")         // Unify Alif
            .replace(/ة/g, "ه")            // Unify Teh Marbuta
            .replace(/ى/g, "ي")            // Unify Alef Maksura
            .trim();
    };

    const normalizedQuery = normalize(query.toLowerCase());

    const filtered = state.allSurahs.filter(s => {
        const normalizedName = normalize(s.name);
        const normalizedEnglish = s.englishName.toLowerCase();
        const numberString = s.number.toString();

        return normalizedName.includes(normalizedQuery) ||
            normalizedEnglish.includes(normalizedQuery) ||
            numberString.includes(normalizedQuery);
    });

    if (filtered.length === 0) {
        surahGrid.innerHTML = '<div class="no-results" style="grid-column: 1/-1">لا توجد نتائج بحث عن "' + query + '"</div>';
    } else {
        renderSurahList(filtered);
    }
}

async function loadSurah(number) {
    const surah = state.allSurahs.find(s => s.number === number);
    if (!surah) return;

    state.currentSurah = surah;
    // renderSurahList(state.allSurahs); // No need to re-render grid every time

    homeScreen.classList.add('hidden');
    surahHeader.classList.remove('hidden');
    versesContainer.classList.remove('hidden');

    surahHeaderName.textContent = surah.name;
    surahHeaderInfo.textContent = `${surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • عدد آياتها ${surah.numberOfAyahs}`;

    // Clear and Show Loading
    versesContainer.innerHTML = `
        <div class="welcome-screen">
            <div class="loading-spinner"></div>
            <p>جاري تحميل الآيات...</p>
        </div>
    `;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
        const res = await fetch(`${API_TEXT_BASE}/surah/${number}`);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const data = await res.json();
        state.currentSurahData = data.data;
        renderVerses(data.data.ayahs);

        // Show controls after load
        if (playAllBtn) playAllBtn.classList.remove('hidden');
    } catch (err) {
        console.error('Load Surah Error:', err);
        versesContainer.innerHTML = `
            <div class="welcome-screen">
                <i class="ph ph-warning-circle" style="font-size:3rem; color:#ef4444"></i>
                <p>حدث خطأ في تحميل السور. يرجى التأكد من الاتصال بالإنترنت.</p>
                <button onclick="loadSurah(${number})" class="premium-btn">إعادة المحاولة</button>
            </div>
        `;
    }
}

function renderVerses(ayahs) {
    versesContainer.innerHTML = '';

    if (state.currentSurah.number !== 9) {
        versesContainer.innerHTML += '<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    }

    ayahs.forEach((ayah, idx) => {
        let text = ayah.text;
        if (state.currentSurah.number !== 1 && state.currentSurah.number !== 9 && ayah.numberInSurah === 1) {
            text = text.replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ', '');
        }

        const div = document.createElement('div');
        div.className = 'verse-item';
        div.id = `verse-${idx}`;
        div.innerHTML = `
            ${text}
            <span class="verse-number-symbol">۝${ayah.numberInSurah.toLocaleString('ar-EG')}</span>
            <button class="ai-explain-btn">📖 التفسير الميسر</button>
        `;

        // Verse Click (Play)
        div.addEventListener('click', () => {
            playAyah(idx);
        });

        // Tafseer Button Click
        const tBtn = div.querySelector('.ai-explain-btn');
        tBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            handleExplain(e, idx);
        });

        versesContainer.appendChild(div);
    });
}

function playAyah(index, isRepeat = false) {
    if (!state.currentSurahData || !state.currentSurahData.ayahs[index]) return;

    state.currentAyahIndex = index;
    if (!isRepeat) {
        state.currentAyahPlayCount = 1;
    } else {
        state.currentAyahPlayCount++;
    }

    const ayah = state.currentSurahData.ayahs[index];
    const sNum = state.currentSurah.number.toString().padStart(3, '0');
    const aNum = ayah.numberInSurah.toString().padStart(3, '0');

    audioPlayer.src = `${API_AUDIO_BASE}/${sNum}${aNum}.mp3`;
    audioPlayer.playbackRate = state.playbackSpeed;
    audioPlayer.play();

    playerSurahName.textContent = state.currentSurah.name;
    playerAyahNum.textContent = `آية رقم ${ayah.numberInSurah} (${isRepeat ? 'تكرار ' + (state.currentAyahPlayCount - 1) : 'تشغيل'})`;

    highlightVerse(index);
}

function togglePlay() {
    if (audioPlayer.paused) audioPlayer.play();
    else audioPlayer.pause();
}

function updatePlayerStateUI(playing) {
    state.isPlaying = playing;
    playIcon.className = playing ? 'ph-fill ph-pause' : 'ph-fill ph-play';
}

async function playNextAyah() {
    if (state.currentAyahIndex + 1 < state.currentSurahData.ayahs.length) {
        playAyah(state.currentAyahIndex + 1);
    } else {
        // End of Surah, load next one
        if (state.currentSurah && state.currentSurah.number < 114) {
            console.log("Transitioning to next Surah...");
            playerAyahNum.textContent = "جاري تحميل السورة التالية...";
            await loadSurah(state.currentSurah.number + 1);
            // Now that it's loaded, play the first verse
            playAyah(0);
        }
    }
}

function playPrevAyah() {
    if (state.currentAyahIndex - 1 >= 0) {
        playAyah(state.currentAyahIndex - 1);
    }
}

function handleAudioEnd() {
    // Check for repeat count from selector
    if (state.repeatCount === 0) {
        // Infinite loop
        playAyah(state.currentAyahIndex, true);
    } else if (state.currentAyahPlayCount < state.repeatCount) {
        // Still need to repeat
        playAyah(state.currentAyahIndex, true);
    } else {
        // Move to next
        playNextAyah();
    }
}

function updateProgress() {
    const { currentTime, duration } = audioPlayer;
    if (!duration) return;

    const percent = (currentTime / duration) * 100;
    progressFilled.style.width = `${percent}%`;
    progressKnob.style.left = `${percent}%`;
    currentTimeEl.textContent = formatTime(currentTime);
}

function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

function highlightVerse(index) {
    document.querySelectorAll('.verse-item').forEach((el, i) => {
        if (i === index) {
            el.classList.add('active-verse');
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            el.classList.remove('active-verse');
        }
    });
}

function updateLoopUI() {
    if (loopIndicator) loopIndicator.classList.toggle('hidden', state.repeatCount !== 0);
}

async function handleExplain(e, index) {
    e.stopPropagation();

    const ayah = state.currentSurahData.ayahs[index];
    const suraNum = state.currentSurah.number;
    const ayahNum = ayah.numberInSurah;

    let explanationStr = "";

    if (!state.tafseerData) {
        if (state.tafseerLoading) {
            explanationStr = "<p style='text-align:center'>جاري تحميل التفسير... يرجى الانتظار ثواني.</p>";
        } else {
            explanationStr = "<p style='text-align:center; color:#ef4444'>حدث خطأ أثناء تحميل ملف التفسير.</p>";
            fetchTafseer(); // Try loading again
        }
    } else {
        // Ensure comparison as numbers
        const found = state.tafseerData.find(item =>
            Number(item.sura) === Number(suraNum) &&
            Number(item.aya) === Number(ayahNum)
        );
        explanationStr = found ? found.text : "عذراً، لم يتم العثور على التفسير لهذه الآية.";
    }

    showModal(`
        <h3 style="color:var(--accent-gold); margin-bottom:15px">📖 التفسير الميسر</h3>
        <p style="font-family:var(--font-arabic); font-size:1.5rem; border-bottom:1px solid var(--border-glass); padding-bottom:15px; margin-bottom:15px">"${ayah.text}"</p>
        <div style="font-size:1.2rem; line-height:1.8; text-align:justify; color:var(--text-primary)">${explanationStr}</div>
    `);
}

function showModal(content) {
    modalBody.innerHTML = content;
    modal.style.display = 'block';
}
