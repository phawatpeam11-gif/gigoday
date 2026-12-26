const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endMessage = document.getElementById('end-message');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

// ตั้งค่าแผนที่ใหญ่ (เลื่อนกล้องตามตัวละคร)
const WORLD_WIDTH = 2200;
const WORLD_HEIGHT = 1800;
const TOTAL_HOUSES = 128;
const GAME_DURATION = 360; // 6 นาที = 360 วินาที

let gameState = 'start'; // start, playing, won, lost
let timeLeft = GAME_DURATION;
let stolenCount = 0;
let lastTime = 0;

// ปุ่มที่กด
const keys = {};
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'Space' && gameState === 'playing') {
        e.preventDefault();
        trySteal();
    }
});
window.addEventListener('keyup', e => {
    keys[e.code] = false;
});

// ข้อมูลตัวละคร Gigo (Krampus)
const gigo = {
    x: 160,
    y: 160,
    radius: 18,
    speed: 280,
    stunTimer: 0
};

// กล้อง
const camera = { x: 0, y: 0 };

// รายการสิ่งของในฉาก
let houses = [];
let elves = [];
let snowflakes = [];
let floatingTexts = [];

// สร้างหิมะตก
for (let i = 0; i < 80; i++) {
    snowflakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2.5 + 1,
        speed: Math.random() * 40 + 25
    });
}

// ฟังก์ชันสร้างบ้าน 128 หลังแบบจัดเรียงเป็นบล็อกหมู่บ้านรอบๆ ถ้ำบนเขา
function createHouses() {
    houses = [];
    const cols = 16;
    const rows = 8; // 16 * 8 = 128 หลังพอดี
    const startX = 280;
    const startY = 260;
    const gapX = 115;
    const gapY = 180;

    let id = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const offsetX = (Math.random() - 0.5) * 20;
            const offsetY = (Math.random() - 0.5) * 25;
            houses.push({
                id: id++,
                x: startX + c * gapX + offsetX,
                y: startY + r * gapY + offsetY,
                w: 58,
                h: 48,
                stolen: false,
                roofColor: Math.random() > 0.5 ? '#c1121f' : '#2a9d8f'
            });
        }
    }
}

// สร้างเอลฟ์ยามเดินลาดตระเวน
function createElves() {
    elves = [];
    for (let i = 0; i < 16; i++) {
        const startX = 350 + Math.random() * (WORLD_WIDTH - 500);
        const startY = 300 + Math.random() * (WORLD_HEIGHT - 450);
        elves.push({
            x: startX,
            y: startY,
            radius: 14,
            vx: (Math.random() > 0.5 ? 1 : -1) * (90 + Math.random() * 60),
            vy: (Math.random() > 0.5 ? 1 : -1) * (60 + Math.random() * 50)
        });
    }
}

function addFloatingText(text, x, y, color = '#7ae582') {
    floatingTexts.push({ text, x, y, color, life: 1.0 });
}

function startGame() {
    gameState = 'playing';
    timeLeft = GAME_DURATION;
    stolenCount = 0;
    gigo.x = 160;
    gigo.y = 160;
    gigo.stunTimer = 0;
    floatingTexts = [];

    createHouses();
    createElves();
    updateHUD();

    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function trySteal() {
    if (gigo.stunTimer > 0) return;

    let closest = null;
    let minDist = 75;

    for (const h of houses) {
        if (h.stolen) continue;
        const hx = h.x + h.w / 2;
        const hy = h.y + h.h / 2;
        const dist = Math.hypot(gigo.x - hx, gigo.y - hy);
        if (dist < minDist) {
            minDist = dist;
            closest = h;
        }
    }

    if (closest) {
        closest.stolen = true;
        stolenCount++;
        addFloatingText('ขโมยสำเร็จ! 🎁', closest.x + 25, closest.y - 10, '#ffd166');
        updateHUD();

        if (stolenCount >= TOTAL_HOUSES) {
            endGame(true);
        }
    }
}

function endGame(won) {
    gameState = won ? 'won' : 'lost';
    endScreen.classList.remove('hidden');

    if (won) {
        const used = Math.floor(GAME_DURATION - timeLeft);
        const m = String(Math.floor(used / 60)).padStart(2, '0');
        const s = String(used % 60).padStart(2, '0');
        endTitle.textContent = '🎉 ภารกิจสำเร็จ! คริสต์มาสถูกขโมยแล้ว!';
        endTitle.style.color = '#7ae582';
        endMessage.textContent = `Gigo ขโมยคริสต์มาสได้ครบทั้ง 128 บ้าน โดยใช้เวลาไป ${m}:${s} นาที! พวกเอลฟ์ต้องร้องไห้แน่ๆ คืนนี้!`;
    } else {
        endTitle.textContent = '⏰ หมดเวลา! เช้าแล้ว!';
        endTitle.style.color = '#ef233c';
        endMessage.textContent = `พระอาทิตย์ขึ้นแล้ว! Gigo ขโมยไปได้ทั้งหมด ${stolenCount} / 128 บ้าน กลับถ้ำบนภูเขาไปวางแผนใหม่นะ!`;
    }
}

function updateHUD() {
    scoreEl.textContent = `${stolenCount} / ${TOTAL_HOUSES}`;
    const t = Math.max(0, Math.ceil(timeLeft));
    const min = String(Math.floor(t / 60)).padStart(2, '0');
    const sec = String(t % 60).padStart(2, '0');
    timerEl.textContent = `${min}:${sec}`;
}

function update(dt) {
    // อัปเดตเวลา
    timeLeft -= dt;
    if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        endGame(false);
        return;
    }
    updateHUD();

    // อัปเดต Gigo
    if (gigo.stunTimer > 0) {
        gigo.stunTimer -= dt;
    } else {
        let dx = 0;
        let dy = 0;
        if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) dy += 1;
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            gigo.x += (dx / len) * gigo.speed * dt;
            gigo.y += (dy / len) * gigo.speed * dt;
        }
    }

    // จำกัดขอบเขตแผนที่
    gigo.x = Math.max(gigo.radius, Math.min(WORLD_WIDTH - gigo.radius, gigo.x));
    gigo.y = Math.max(gigo.radius, Math.min(WORLD_HEIGHT - gigo.radius, gigo.y));

    // กล้องตาม Gigo
    camera.x = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, gigo.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(WORLD_HEIGHT - canvas.height, gigo.y - canvas.height / 2));

    // อัปเดตเอลฟ์ยาม
    for (const elf of elves) {
        elf.x += elf.vx * dt;
        elf.y += elf.vy * dt;

        if (elf.x < 240 || elf.x > WORLD_WIDTH - 40) elf.vx *= -1;
        if (elf.y < 220 || elf.y > WORLD_HEIGHT - 40) elf.vy *= -1;

        // ตรวจจับการชนกับ Gigo
        const dist = Math.hypot(gigo.x - elf.x, gigo.y - elf.y);
        if (dist < gigo.radius + elf.radius && gigo.stunTimer <= 0) {
            gigo.stunTimer = 1.2;
            timeLeft = Math.max(0, timeLeft - 5);
            addFloatingText('โดนเอลฟ์จับได้! -5 วิ', gigo.x, gigo.y - 25, '#ff4d6d');
        }
    }

    // อัปเดตข้อความลอย
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].y -= 35 * dt;
        floatingTexts[i].life -= dt;
        if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
    }

    // อัปเดตหิมะ
    for (const s of snowflakes) {
        s.y += s.speed * dt;
        if (s.y > canvas.height) {
            s.y = -5;
            s.x = Math.random() * canvas.width;
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // พื้นหิมะยามค่ำคืน
    ctx.fillStyle = '#1b2b44';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // โซนภูเขาและถ้ำของ Gigo (มุมซ้ายบน)
    ctx.fillStyle = '#2d3748';
    ctx.beginPath();
    ctx.arc(140, 140, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(120, 120, 65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ถ้ำของ Gigo', 120, 125);

    // วาดบ้านทั้ง 128 หลัง
    for (const h of houses) {
        // ตัวบ้าน
        ctx.fillStyle = h.stolen ? '#334155' : '#fefae0';
        ctx.fillRect(h.x, h.y, h.w, h.h);

        // หลังคา
        ctx.fillStyle = h.stolen ? '#1e293b' : h.roofColor;
        ctx.beginPath();
        ctx.moveTo(h.x - 6, h.y);
        ctx.lineTo(h.x + h.w / 2, h.y - 22);
        ctx.lineTo(h.x + h.w + 6, h.y);
        ctx.closePath();
        ctx.fill();

        // หน้าต่าง / ไฟคริสต์มาส
        if (!h.stolen) {
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(h.x + 10, h.y + 12, 14, 14);
            ctx.fillRect(h.x + 34, h.y + 12, 14, 14);

            // วงแสงเมื่อ Gigo เข้าใกล้
            const dist = Math.hypot(gigo.x - (h.x + h.w / 2), gigo.y - (h.y + h.h / 2));
            if (dist < 75) {
                ctx.strokeStyle = '#ffd166';
                ctx.lineWidth = 3;
                ctx.strokeRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8);
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 12px sans-serif';
                ctx.fillText('[SPACE]', h.x + h.w / 2, h.y - 28);
            }
        } else {
            ctx.fillStyle = '#475569';
            ctx.fillRect(h.x + 10, h.y + 12, 14, 14);
            ctx.fillRect(h.x + 34, h.y + 12, 14, 14);
        }
    }

    // วาดเอลฟ์ยาม
    for (const elf of elves) {
        ctx.fillStyle = '#2dc653';
        ctx.beginPath();
        ctx.arc(elf.x, elf.y, elf.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef233c';
        ctx.beginPath();
        ctx.arc(elf.x, elf.y - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '11px sans-serif';
        ctx.fillText('เอลฟ์', elf.x, elf.y - 18);
    }

    // วาด Gigo (Krampus)
    ctx.save();
    ctx.translate(gigo.x, gigo.y);
    if (gigo.stunTimer > 0 && Math.floor(performance.now() / 100) % 2 === 0) {
        ctx.globalAlpha = 0.5;
    }
    // ตัว
    ctx.fillStyle = '#4a0404';
    ctx.beginPath();
    ctx.arc(0, 0, gigo.radius, 0, Math.PI * 2);
    ctx.fill();
    // เขา Krampus
    ctx.strokeStyle = '#e5e5e5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(-18, -28);
    ctx.moveTo(10, -10);
    ctx.lineTo(18, -28);
    ctx.stroke();
    // ตาแดงเรืองแสง
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(-6, -3, 3, 0, Math.PI * 2);
    ctx.arc(6, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // วาดข้อความลอย
    for (const ft of floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // วาดหิมะตกบนหน้าจอ
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (const s of snowflakes) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Minimap มุมขวาล่าง
    drawMinimap();
}

function drawMinimap() {
    const mw = 150;
    const mh = 120;
    const mx = canvas.width - mw - 14;
    const my = canvas.height - mh - 14;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, mw, mh);

    for (const h of houses) {
        ctx.fillStyle = h.stolen ? '#475569' : '#ffd166';
        ctx.fillRect(
            mx + (h.x / WORLD_WIDTH) * mw,
            my + (h.y / WORLD_HEIGHT) * mh,
            3,
            3
        );
    }

    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.arc(
        mx + (gigo.x / WORLD_WIDTH) * mw,
        my + (gigo.y / WORLD_HEIGHT) * mh,
        4,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function gameLoop(now) {
    if (gameState !== 'playing') return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
