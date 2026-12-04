(function () {
    const canvas = document.getElementById('galaxyCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    let mouseX = width / 2;
    let mouseY = height / 2;
    let targetMouseX = width / 2;
    let targetMouseY = height / 2;
    let scrollOffsetY = window.scrollY;
    let hyperspaceMode = false;
    let stars = [];

    const starPalette = [
        { color: '#ffffff', weight: 0.45 },
        { color: '#38bdf8', weight: 0.25 },
        { color: '#a855f7', weight: 0.18 },
        { color: '#fbbf24', weight: 0.12 }
    ];

    function pickStarColor() {
        const r = Math.random();
        let acc = 0;
        for (const item of starPalette) {
            acc += item.weight;
            if (r <= acc) return item.color;
        }
        return '#ffffff';
    }

    class Star {
        constructor(layer) {
            this.layer = layer;
            this.reset(true);
        }
        reset(initial) {
            this.x = Math.random() * width;
            this.y = initial ? Math.random() * height : -10;
            this.color = pickStarColor();
            this.twinkleSpeed = 0.015 + Math.random() * 0.035;
            this.twinklePhase = Math.random() * Math.PI * 2;
            if (this.layer === 1) {
                this.radius = 0.5 + Math.random() * 0.8;
                this.baseAlpha = 0.25 + Math.random() * 0.35;
                this.speedY = 0.04 + Math.random() * 0.06;
                this.parallaxFactor = 0.012;
            } else if (this.layer === 2) {
                this.radius = 1.1 + Math.random() * 1.1;
                this.baseAlpha = 0.5 + Math.random() * 0.4;
                this.speedY = 0.1 + Math.random() * 0.12;
                this.parallaxFactor = 0.028;
            } else {
                this.radius = 1.8 + Math.random() * 1.4;
                this.baseAlpha = 0.8 + Math.random() * 0.2;
                this.speedY = 0.18 + Math.random() * 0.18;
                this.parallaxFactor = 0.05;
            }
        }
        update() {
            const speedMultiplier = hyperspaceMode ? 14 : 1;
            this.y += this.speedY * speedMultiplier;
            this.twinklePhase += this.twinkleSpeed * (hyperspaceMode ? 2 : 1);
            if (this.y > height + 20) this.reset(false);
        }
        draw(offsetX, offsetY) {
            const twinkle = Math.sin(this.twinklePhase) * 0.3 + 0.7;
            const alpha = Math.min(1, this.baseAlpha * twinkle);
            let drawX = (this.x + offsetX * this.parallaxFactor) % width;
            let drawY = (this.y + offsetY * this.parallaxFactor - scrollOffsetY * this.parallaxFactor * 0.6) % height;
            if (drawX < 0) drawX += width;
            if (drawY < 0) drawY += height;
            ctx.save();
            ctx.globalAlpha = alpha;
            if (hyperspaceMode && this.layer >= 2) {
                const grad = ctx.createLinearGradient(drawX, drawY - 26, drawX, drawY + 4);
                grad.addColorStop(0, 'transparent');
                grad.addColorStop(1, this.color);
                ctx.strokeStyle = grad;
                ctx.lineWidth = this.radius;
                ctx.beginPath();
                ctx.moveTo(drawX, drawY - 26);
                ctx.lineTo(drawX, drawY + 4);
                ctx.stroke();
            } else {
                if (this.layer >= 2) {
                    ctx.shadowBlur = this.layer === 3 ? 14 : 6;
                    ctx.shadowColor = this.color;
                }
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(drawX, drawY, this.radius, 0, Math.PI * 2);
                ctx.fill();
                if (this.layer === 3) {
                    const spikeLen = this.radius * (5.5 + Math.sin(this.twinklePhase) * 2);
                    ctx.strokeStyle = this.color;
                    ctx.lineWidth = 0.8;
                    ctx.beginPath();
                    ctx.moveTo(drawX - spikeLen, drawY);
                    ctx.lineTo(drawX + spikeLen, drawY);
                    ctx.moveTo(drawX, drawY - spikeLen);
                    ctx.lineTo(drawX, drawY + spikeLen);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }
    }

    class ShootingStar {
        constructor() { this.active = false; }
        spawn() {
            this.active = true;
            this.x = Math.random() * width * 0.85;
            this.y = Math.random() * height * 0.45;
            this.len = 90 + Math.random() * 110;
            this.speed = 11 + Math.random() * 8;
            this.angle = (Math.PI / 5) + (Math.random() * 0.25);
            this.alpha = 1;
            this.color = Math.random() > 0.35 ? '#38bdf8' : '#fbbf24';
        }
        update() {
            if (!this.active) return;
            this.x += Math.cos(this.angle) * this.speed;
            this.y += Math.sin(this.angle) * this.speed;
            this.alpha -= 0.016;
            if (this.alpha <= 0 || this.x > width + 150 || this.y > height + 150) this.active = false;
        }
        draw() {
            if (!this.active) return;
            const tailX = this.x - Math.cos(this.angle) * this.len;
            const tailY = this.y - Math.sin(this.angle) * this.len;
            ctx.save();
            ctx.globalAlpha = Math.max(0, this.alpha);
            const grad = ctx.createLinearGradient(tailX, tailY, this.x, this.y);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(0.7, this.color);
            grad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 12;
            ctx.shadowColor = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    const shootingStars = [new ShootingStar(), new ShootingStar()];

    function initGalaxy() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        stars = [];
        const areaFactor = Math.min(1.5, (width * height) / (1440 * 900));
        const counts = reduceMotion ? [40, 12, 6] : [150, 65, 22];
        for (let i = 0; i < Math.floor(counts[0] * areaFactor); i++) stars.push(new Star(1));
        for (let i = 0; i < Math.floor(counts[1] * areaFactor); i++) stars.push(new Star(2));
        for (let i = 0; i < Math.floor(counts[2] * areaFactor); i++) stars.push(new Star(3));
    }

    function animateGalaxy() {
        ctx.clearRect(0, 0, width, height);
        mouseX += (targetMouseX - mouseX) * 0.05;
        mouseY += (targetMouseY - mouseY) * 0.05;
        const offsetX = (width / 2 - mouseX);
        const offsetY = (height / 2 - mouseY);
        for (const star of stars) {
            if (!reduceMotion) star.update();
            star.draw(offsetX, offsetY);
        }
        if (!reduceMotion && Math.random() < (hyperspaceMode ? 0.04 : 0.007)) {
            const idle = shootingStars.find((s) => !s.active);
            if (idle) idle.spawn();
        }
        for (const s of shootingStars) {
            s.update();
            s.draw();
        }
        if (!reduceMotion) requestAnimationFrame(animateGalaxy);
    }

    window.showToast = function showToast(message, type) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'pointer-events-auto px-4 py-3 rounded-xl bg-[#070c1c]/95 border border-sky-400/40 text-white text-xs font-medium shadow-[0_0_25px_rgba(56,189,248,0.25)] backdrop-blur-xl flex items-center gap-2.5';
        toast.innerHTML = `<span class="w-2 h-2 rounded-full ${type === 'info' ? 'bg-sky-400' : 'bg-emerald-400'}"></span><span></span>`;
        toast.lastElementChild.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3200);
    };

    window.toggleHyperspace = function toggleHyperspace() {
        hyperspaceMode = !hyperspaceMode;
        const label = document.getElementById('hyperspaceLabel');
        const btn = document.getElementById('hyperspaceBtn');
        if (label) label.textContent = hyperspaceMode ? 'Hiperespacio' : 'Estelar';
        btn?.classList.toggle('bg-sky-400/25', hyperspaceMode);
        window.showToast(hyperspaceMode ? 'Modo Hiperespacio activado' : 'Modo espacio profundo', 'info');
    };

    window.toggleMobileMenu = function toggleMobileMenu() {
        document.getElementById('mobileMenu')?.classList.toggle('hidden');
    };

    window.attachSpotlightEffect = function attachSpotlightEffect() {
        document.querySelectorAll('.glass-card').forEach((card) => {
            card.onmousemove = (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
            };
        });
    };

    window.refreshIcons = function refreshIcons() {
        if (window.lucide) window.lucide.createIcons();
        window.attachSpotlightEffect();
    };

    window.openSearchModal = function openSearchModal() {
        const modal = document.getElementById('searchModal');
        if (!modal) return;
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        const input = document.getElementById('globalSearchInput');
        if (input) {
            input.value = '';
            input.focus();
        }
        if (typeof window.renderGlobalSearch === 'function') window.renderGlobalSearch('');
    };

    window.closeSearchModal = function closeSearchModal() {
        const modal = document.getElementById('searchModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    };

    window.handleNewsletterSubmit = function handleNewsletterSubmit(event) {
        event.preventDefault();
        const input = document.getElementById('newsletterEmail');
        const email = input ? input.value.trim() : '';
        if (input) input.value = '';
        window.showToast(email ? `Listo, ${email}. Te avisamos el viernes.` : 'Suscripción anotada.', 'success');
    };

    document.getElementById('mobileMenuBtn')?.addEventListener('click', window.toggleMobileMenu);
    window.addEventListener('resize', initGalaxy);
    window.addEventListener('mousemove', (e) => {
        targetMouseX = e.clientX;
        targetMouseY = e.clientY;
    });
    window.addEventListener('scroll', () => { scrollOffsetY = window.scrollY; }, { passive: true });
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            window.openSearchModal();
        }
    });
    document.getElementById('searchModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'searchModal') window.closeSearchModal();
    });

    initGalaxy();
    animateGalaxy();
    window.refreshIcons();
})();
