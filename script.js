// ==================== 全局变量 ====================
// 背景蛛网粒子
let particles = [];
const particleCount = 120;
let animationId = null;
let backgroundEnabled = true;

// 点击特效
let clickEffectEnabled = true;
let explosionParticles = [];
const MAX_EXPLOSION_PARTICLES = 100;

// 陀螺仪运动粒子
let gyroParticles = [];
const GYRO_PARTICLE_COUNT = 30;
let gyroEnabled = true;
let gyroAnimationId = null;
let gyroCanvas = null;
let gyroCtx = null;
let currentAlpha = 0, currentBeta = 0, currentGamma = 0;

// 音乐播放器（本地）
let currentAudio = document.getElementById('music-audio');
let isPlaying = false;
let playBtn = document.getElementById('music-play-btn');
let progressBar = document.getElementById('progress-bar');

// 本地固定歌曲列表
const LOCAL_SONGS = [
    {
        name: '偏执Pt.3',
        artist: 'Knorr',
        src: '偏执Pt.3 - Knorr.aac',
        cover: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'30\' height=\'30\' viewBox=\'0 0 24 24\' fill=\'%234a6fa5\'%3E%3Cpath d=\'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z\'/%3E%3C/svg%3E'
    },
    {
        name: '于是',
        artist: '郑润泽',
        src: '于是-郑润泽.mp3',
        cover: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'30\' height=\'30\' viewBox=\'0 0 24 24\' fill=\'%234a6fa5\'%3E%3Cpath d=\'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z\'/%3E%3C/svg%3E'
    },
    {
        name: '小半',
        artist: '陈粒',
        src: '小半-陈粒.mp3',
        cover: 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'30\' height=\'30\' viewBox=\'0 0 24 24\' fill=\'%234a6fa5\'%3E%3Cpath d=\'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z\'/%3E%3C/svg%3E'
    }
];

// ==================== 背景蛛网粒子类 ====================
class Particle {
    constructor(x, y, vx, vy, radius) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.radius = radius;
    }
    update(width, height) {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > width) { this.vx *= -1; this.x = Math.min(Math.max(this.x, 0), width); }
        if (this.y < 0 || this.y > height) { this.vy *= -1; this.y = Math.min(Math.max(this.y, 0), height); }
    }
    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();
    }
}

// ==================== 爆炸粒子类 ====================
class ExplosionParticle {
    constructor(x, y) {
        this.x = x; this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2.5 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 1.0;
        this.maxLife = 20;
        this.size = Math.random() * 3 + 1.5;
        this.color = `hsl(${Math.random() * 60 + 200}, 80%, 70%)`;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.05;
        this.life -= 1 / this.maxLife;
    }
    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
    isAlive() { return this.life > 0; }
}

// ==================== 陀螺仪运动粒子类 ====================
class GyroParticle {
    constructor(width, height) {
        this.reset(width, height);
    }
    reset(width, height) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.baseX = this.x;
        this.baseY = this.y;
        this.radius = Math.random() * 3 + 1;
        this.color = `hsl(${Math.random() * 60 + 180}, 80%, 70%)`;
    }
    update(alpha, beta, gamma) {
        const maxOffset = 80;
        this.x = this.baseX + (gamma * maxOffset) / 90;
        this.y = this.baseY + (beta * maxOffset) / 90;
    }
    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

// ==================== 初始化背景蛛网粒子 ====================
function initParticles(width, height) {
    particles = [];
    const count = Math.floor(particleCount * (width / 1920) * (height / 1080));
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(
            Math.random() * width,
            Math.random() * height,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5,
            Math.random() * 2 + 1
        ));
    }
}

// ==================== 绘制背景蛛网连线 ====================
function drawLines(ctx, maxDist = 120) {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < maxDist) {
                const opacity = 1 - dist / maxDist;
                ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.3})`;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
            }
        }
    }
}

// ==================== 背景蛛网动画循环 ====================
function animate() {
    try {
        const canvas = document.getElementById('webCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);

        if (backgroundEnabled) {
            for (let p of particles) {
                p.update(width, height);
            }
            drawLines(ctx, 150);
            for (let p of particles) {
                p.draw(ctx);
            }
        }

        for (let i = explosionParticles.length - 1; i >= 0; i--) {
            const p = explosionParticles[i];
            p.update();
            p.draw(ctx);
            if (!p.isAlive()) {
                explosionParticles.splice(i, 1);
            }
        }

        animationId = requestAnimationFrame(animate);
    } catch (error) {
        console.error('动画循环出错:', error);
        animationId = requestAnimationFrame(animate);
    }
}

// ==================== 陀螺仪动画循环 ====================
function animateGyro() {
    if (!gyroCanvas || !gyroCtx) return;
    const width = gyroCanvas.width;
    const height = gyroCanvas.height;

    gyroCtx.clearRect(0, 0, width, height);

    if (gyroEnabled) {
        for (let p of gyroParticles) {
            p.update(currentAlpha, currentBeta, currentGamma);
            p.draw(gyroCtx);
        }
    }

    gyroAnimationId = requestAnimationFrame(animateGyro);
}

// ==================== 调整陀螺仪画布大小 ====================
function resizeGyroCanvas() {
    if (!gyroCanvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    gyroCanvas.width = width;
    gyroCanvas.height = height;
    
    gyroParticles = [];
    for (let i = 0; i < GYRO_PARTICLE_COUNT; i++) {
        gyroParticles.push(new GyroParticle(width, height));
    }
}

// ==================== 启动/停止背景蛛网动画 ====================
function startAnimation() {
    if (animationId) cancelAnimationFrame(animationId);
    animate();
}
function stopAnimation() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

// ==================== 调整背景蛛网画布大小 ====================
function resizeCanvas() {
    const canvas = document.getElementById('webCanvas');
    if (!canvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    initParticles(width, height);
}

// ==================== 设置弹窗功能 ====================
function showSetting() {
    document.getElementById('setting-modal').classList.remove('hidden');
}
function closeSetting() {
    document.getElementById('setting-modal').classList.add('hidden');
}

function toggleWeb() {
    backgroundEnabled = document.getElementById('web-toggle').checked;
    console.log('背景蛛网:', backgroundEnabled);
}

function toggleGyro() {
    gyroEnabled = document.getElementById('gyro-toggle').checked;
    console.log('运动粒子:', gyroEnabled);
}

function toggleClickEffect() {
    clickEffectEnabled = document.getElementById('click-effect-toggle').checked;
    console.log('点击特效:', clickEffectEnabled);
}

// ==================== 搜索功能（原）====================
function showSearch() {
    document.getElementById('search-modal').classList.remove('hidden');
    setTimeout(() => document.getElementById('search-input').focus(), 100);
}
function closeSearch() {
    document.getElementById('search-modal').classList.add('hidden');
}
function performSearch() {
    const query = document.getElementById('search-input').value.trim();
    if (!query) { alert('请输入搜索关键词'); return; }
    window.open(`https://cn.bing.com/search?q=${encodeURIComponent(query)}`, '_blank');
    closeSearch();
}
function handleSearchKeyPress(e) {
    if (e.key === 'Enter') performSearch();
}

// ==================== 在线音乐卡片控制 ====================
function openMusicSearch() {
    const card = document.getElementById('music-search-card');
    const iframe = document.getElementById('music-search-iframe');
    iframe.src = 'https://s.myhkw.cn/?name=&type=netease';
    card.classList.remove('hidden');
}
function closeMusicSearch() {
    const card = document.getElementById('music-search-card');
    card.classList.add('hidden');
    const iframe = document.getElementById('music-search-iframe');
    iframe.src = 'about:blank';
}
function openMusicPlay() {
    const card = document.getElementById('music-play-card');
    const iframe = document.getElementById('music-play-iframe');
    iframe.src = 'https://tonzhon.whamon.com';
    card.classList.remove('hidden');
}
function closeMusicPlay() {
    const card = document.getElementById('music-play-card');
    card.classList.add('hidden');
    const iframe = document.getElementById('music-play-iframe');
    iframe.src = 'about:blank';
}

// ==================== 点击外部关闭卡片 ====================
document.addEventListener('click', function(e) {
    const searchCard = document.getElementById('music-search-card');
    const searchButton = document.getElementById('btn-music-search');
    if (!searchCard.classList.contains('hidden') && 
        !searchCard.contains(e.target) && 
        e.target !== searchButton && 
        !searchButton.contains(e.target)) {
        closeMusicSearch();
    }

    const playCard = document.getElementById('music-play-card');
    const playButton = document.getElementById('btn-music-play');
    if (!playCard.classList.contains('hidden') && 
        !playCard.contains(e.target) && 
        e.target !== playButton && 
        !playButton.contains(e.target)) {
        closeMusicPlay();
    }
});

// ==================== 本地音乐播放器功能 ====================
let musicSearchInput = document.getElementById('music-search-input');
let searchResultsDiv = document.getElementById('music-search-results');

function handleMusicSearchKeyPress(e) {
    if (e.key === 'Enter') searchMusic();
}

function searchMusic() {
    searchResultsDiv.style.display = 'block';
    searchResultsDiv.innerHTML = '';
    LOCAL_SONGS.forEach(song => {
        const item = document.createElement('div');
        item.className = 'result-item';
        item.innerHTML = `
            <img class="item-cover" src="${song.cover}" alt="cover">
            <div class="item-info">
                <div class="item-name">${song.name}</div>
                <div class="item-artist">${song.artist}</div>
            </div>
        `;
        item.onclick = () => playSong(song.src, song.name, song.artist, song.cover);
        searchResultsDiv.appendChild(item);
    });
}

function playSong(src, name, artist, cover) {
    if (!src) {
        alert('该歌曲无法播放（文件不存在）');
        return;
    }
    currentAudio.src = src;
    currentAudio.play().catch(e => {
        console.log('播放失败，请检查音乐文件是否存在');
        alert('播放失败，请确保音乐文件与网页在同一文件夹');
    });
    isPlaying = true;
    playBtn.textContent = '⏸';
    document.getElementById('music-name').textContent = name;
    document.getElementById('music-artist').textContent = artist;
    progressBar.value = 0;
    currentAudio.onended = () => {
        isPlaying = false;
        playBtn.textContent = '▶';
        progressBar.value = 0;
    };
}

function togglePlay(e) {
    if (e) e.stopPropagation();
    if (!currentAudio.src) {
        alert('请先搜索并选择一首歌曲');
        return;
    }
    if (isPlaying) {
        currentAudio.pause();
        playBtn.textContent = '▶';
    } else {
        currentAudio.play().catch(() => {});
        playBtn.textContent = '⏸';
    }
    isPlaying = !isPlaying;
}

function updateProgress() {
    if (!currentAudio || !currentAudio.duration) return;
    progressBar.value = (currentAudio.currentTime / currentAudio.duration) * 100;
}
progressBar.addEventListener('input', (e) => {
    if (!currentAudio || !currentAudio.duration) return;
    currentAudio.currentTime = (e.target.value / 100) * currentAudio.duration;
});
currentAudio.addEventListener('timeupdate', updateProgress);

function toggleInfo(e) {
    e.stopPropagation();
    document.getElementById('music-player-card').classList.toggle('expanded');
}

// ==================== 每日一句 ====================
function loadRandomText() {
    const quotes = [
        '✨ 每一天都是新的开始', '🌸 保持热爱，奔赴山海',
        '🌟 你本来就很棒', '🍀 好运藏在努力里',
        '🌈 生活明朗，万物可爱', '🌙 今晚月色真美',
        '☕️ 一杯咖啡，一本好书', '🎵 音乐是生活的解药'
    ];
    document.getElementById('scroll-tip').textContent = quotes[Math.floor(Math.random() * quotes.length)];
}

// ==================== 时间显示 ====================
function updateDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekday = weekdays[now.getDay()];
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('datetime-display').textContent = `${year}.${month}.${day} ${weekday} ${hours}:${minutes}:${seconds}`;
}

// ==================== 语言切换 ====================
const translations = {
    cn: {
        brand: '鸣依个人主页', title: '鸣依<br>个人主页', subtitle: '鸣依个人主页面',
        updateTip: '持续更新优化', qqBtn: '鸣依QQ', supportBtn: '每日一句',
        scrollTip: '欢迎来到鸣依的小世界', settingTitle: '设置',
        webText: '背景蛛网', gyroText: '运动粒子', clickEffectText: '点击特效',
        searchTitle: '搜索', searchPlaceholder: '输入关键词...', searchBtn: '搜索'
    },
    en: {
        brand: 'Mingyi Homepage', title: 'Mingyi<br>Homepage', subtitle: 'Mingyi\'s Personal Page',
        updateTip: 'Continuously updated', qqBtn: 'Mingyi QQ', supportBtn: 'Daily Quote',
        scrollTip: 'Welcome to Mingyi\'s world', settingTitle: 'Settings',
        webText: 'Background Web', gyroText: 'Motion Particles', clickEffectText: 'Click Effect',
        searchTitle: 'Search', searchPlaceholder: 'Enter keywords...', searchBtn: 'Search'
    },
    jp: {
        brand: '鳴依個人ホームページ', title: '鳴依<br>個人ホームページ', subtitle: '鳴依個人ページ',
        updateTip: '継続的に更新中', qqBtn: '鳴依QQ', supportBtn: '日替わり一言',
        scrollTip: '鳴依の小さな世界へようこそ', settingTitle: '設定',
        webText: '背景クモの巣', gyroText: 'モーションパーティクル', clickEffectText: 'クリックエフェクト',
        searchTitle: '検索', searchPlaceholder: 'キーワードを入力...', searchBtn: '検索'
    }
};
function updateContentLanguage(lang) {
    const t = translations[lang];
    document.getElementById('nav-brand').innerText = t.brand;
    document.getElementById('page-title').innerHTML = t.title;
    document.getElementById('page-subtitle').innerText = t.subtitle;
    document.getElementById('update-tip').innerText = t.updateTip;
    document.getElementById('btn-qq').innerText = t.qqBtn;
    document.getElementById('btn-support').innerText = t.supportBtn;
    document.getElementById('scroll-tip').innerText = t.scrollTip;
    document.getElementById('setting-title').innerText = t.settingTitle;
    document.getElementById('web-text').innerText = t.webText;
    document.getElementById('gyro-text').innerText = t.gyroText;
    document.getElementById('click-effect-text').innerText = t.clickEffectText;
    document.getElementById('search-title').innerText = t.searchTitle;
    document.getElementById('search-input').placeholder = t.searchPlaceholder;
    document.getElementById('search-btn').innerText = t.searchBtn;
    const currentLangSpan = document.getElementById('current-lang');
    if (lang === 'cn') currentLangSpan.innerText = '中文';
    else if (lang === 'en') currentLangSpan.innerText = 'English';
    else if (lang === 'jp') currentLangSpan.innerText = '日本語';
}
function switchLanguage(lang) {
    updateContentLanguage(lang);
    closeLanguageDropdown();
}

// ==================== 语言下拉菜单 ====================
function toggleLanguageDropdown() {
    document.getElementById('lang-dropdown').classList.toggle('hidden');
}
function closeLanguageDropdown() {
    document.getElementById('lang-dropdown').classList.add('hidden');
}

// ==================== 点击特效生成 ====================
let lastClickTime = 0;
const CLICK_THROTTLE = 50;

function onDocumentClick(e) {
    if (!clickEffectEnabled) return;
    const now = Date.now();
    if (now - lastClickTime < CLICK_THROTTLE) return;
    lastClickTime = now;

    const x = e.clientX;
    const y = e.clientY;
    const count = 8 + Math.floor(Math.random() * 5);

    if (explosionParticles.length + count > MAX_EXPLOSION_PARTICLES) {
        const removeCount = explosionParticles.length + count - MAX_EXPLOSION_PARTICLES;
        explosionParticles.splice(0, removeCount);
    }
    for (let i = 0; i < count; i++) {
        explosionParticles.push(new ExplosionParticle(x, y));
    }
}

// ==================== 点击外部关闭语言下拉 ====================
document.addEventListener('click', function(e) {
    const card = document.getElementById('language-card');
    const dropdown = document.getElementById('lang-dropdown');
    if (card && !card.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});

// ==================== 未开发模块点击提示 ====================
document.querySelectorAll('.unfinished-module').forEach(module => {
    module.addEventListener('click', () => {
        alert('此功能尚未开发，敬请期待！');
    });
});

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    updateContentLanguage('cn');

    // 绘制logo
    const leafCanvas = document.getElementById('leafCanvas');
    if (leafCanvas) {
        const ctx = leafCanvas.getContext('2d');
        ctx.fillStyle = '#4a6fa5';
        ctx.beginPath();
        ctx.arc(20, 20, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('鸣', 20, 20);
    }

    // 初始化背景蛛网
    const webCanvas = document.getElementById('webCanvas');
    if (webCanvas) {
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        startAnimation();
    }

    // 初始化陀螺仪粒子
    gyroCanvas = document.getElementById('gyroCanvas');
    if (!gyroCanvas) {
        gyroCanvas = document.createElement('canvas');
        gyroCanvas.id = 'gyroCanvas';
        document.body.appendChild(gyroCanvas);
    }
    gyroCtx = gyroCanvas.getContext('2d');
    resizeGyroCanvas();
    window.addEventListener('resize', resizeGyroCanvas);
    animateGyro();

    // 请求陀螺仪权限
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
            .then(permissionState => {
                if (permissionState === 'granted') {
                    window.addEventListener('deviceorientation', handleOrientation);
                }
            })
            .catch(console.error);
    } else {
        window.addEventListener('deviceorientation', handleOrientation);
    }

    function handleOrientation(event) {
        currentAlpha = event.alpha || 0;
        currentBeta = event.beta || 0;
        currentGamma = event.gamma || 0;
    }

    // 读取开关初始状态
    const webToggle = document.getElementById('web-toggle');
    backgroundEnabled = webToggle.checked;
    const gyroToggle = document.getElementById('gyro-toggle');
    gyroEnabled = gyroToggle.checked;
    const clickToggle = document.getElementById('click-effect-toggle');
    clickEffectEnabled = clickToggle.checked;

    document.addEventListener('click', onDocumentClick);

    const langCard = document.getElementById('language-card');
    langCard.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLanguageDropdown();
    });

    document.querySelectorAll('.lang-option').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            const lang = opt.getAttribute('data-lang');
            switchLanguage(lang);
        });
    });

    updateDateTime();
    setInterval(updateDateTime, 1000);

    // 音乐播放器默认折叠
    const musicCard = document.getElementById('music-player-card');
    musicCard.classList.remove('expanded');
});

// 5秒后隐藏加载动画
setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.classList.add('hidden');
    }
}, 5000);

window.addEventListener('beforeunload', () => {
    stopAnimation();
    if (gyroAnimationId) cancelAnimationFrame(gyroAnimationId);
    document.removeEventListener('click', onDocumentClick);
});