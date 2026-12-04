document.addEventListener('DOMContentLoaded', function() {
    const AUTH_KEY = 'you-space-auth';
    const THEME_KEY = 'you-space-theme';
    const INTRO_KEY = 'you-space-intro-seen';
    const VIP_CATEGORY = 'Herramientas Exclusivas VIP';
    const RENDER_API_BASE = 'https://you-space2-prod.onrender.com';
    const DEFAULT_CATEGORIES = [
        'Generación de Video e IA',
        'Chatbots',
        'Cursos',
        'Tips para PC',
        'Impresoras 3D',
        'Herramientas de Reparación',
        'Presentaciones y Datos',
        'Crear Páginas Web',
        'Ofertas y Viajes',
        'Imagen 3D',
        'Audio y Edición',
        'Diseño Gráfico',
        'Programación e IA',
        'Seguridad Digital',
        'Recursos de IA',
        VIP_CATEGORY
    ];
    let CATEGORIES = [];
    let apiBase = '';

    let authToken = null;
    let activeUser = { username: 'Invitado', role: 'invitado', plan: 'free', vipStatus: 'none', vipActive: false };
    let activeCategory = 'all';
    let cachedTools = [];
    let allTools = [];
    let newsItems = [];
    let newsFilter = 'Todas';
    let catalogGroup = 'all';
    let currentPanel = 'home';
    const CATEGORY_META = {
        'Audio y Edición': { icon: 'headphones', group: 'ia', desc: 'Síntesis de voz, limpieza acústica, masterización y música generativa.' },
        'Chatbots': { icon: 'message-square-code', group: 'ia', desc: 'Modelos conversacionales avanzados, asistentes personales y agentes.' },
        'Crear Páginas Web': { icon: 'globe', group: 'dev', desc: 'Constructores visuales con IA, despliegue instantáneo y diseño UI.' },
        'Cursos': { icon: 'graduation-cap', group: 'biz', desc: 'Formación gratuita y certificada en IA, ingeniería de prompts y tech.' },
        'Diseño Gráfico': { icon: 'palette', group: 'ia', desc: 'Generación de imágenes, vectorización, retoque y branding con IA.' },
        'Dropshipping': { icon: 'shopping-bag', group: 'biz', desc: 'Investigación de productos ganadores, automatización y tiendas.' },
        'Freelance': { icon: 'briefcase', group: 'biz', desc: 'Productividad, gestión de clientes, facturación y propuestas.' },
        'Generación de Video e IA': { icon: 'clapperboard', group: 'ia', desc: 'Texto a vídeo, avatares digitales, doblaje y edición automática.' },
        'Generación de Vídeo e IA': { icon: 'clapperboard', group: 'ia', desc: 'Texto a vídeo, avatares digitales, doblaje y edición automática.' },
        'Herramientas Exclusivas VIP': { icon: 'crown', group: 'vip', desc: 'Bóveda Supernova VIP: flujos, prompts maestros y recursos privados.' },
        'Herramientas de Reparación': { icon: 'wrench', group: 'dev', desc: 'Diagnóstico de hardware, recuperación de datos y mantenimiento.' },
        'Imagen 3D': { icon: 'box', group: 'dev', desc: 'Modelado 3D desde texto o imagen, texturas y entornos.' },
        'Impresoras 3D': { icon: 'printer', group: 'dev', desc: 'Slicers avanzados, repositorios STL y calibración de filamento.' },
        'Ofertas y Viajes': { icon: 'plane', group: 'biz', desc: 'Rastreadores de vuelos, itinerarios con IA y alertas.' },
        'Presentaciones y Datos': { icon: 'bar-chart-3', group: 'biz', desc: 'Diapositivas automáticas, dashboards e infografías.' },
        'Programación e IA': { icon: 'terminal', group: 'dev', desc: 'Editores de código con IA, autocompletado, debugging y Git.' },
        'Recursos de IA': { icon: 'cpu', group: 'ia', desc: 'Repositorios de modelos, datasets, benchmarks y directorios.' },
        'Seguridad Digital': { icon: 'shield-check', group: 'dev', desc: 'Gestores de contraseñas, análisis de malware y privacidad.' },
        'Tips para PC': { icon: 'laptop', group: 'dev', desc: 'Optimización de Windows, utilidades ligeras y atajos esenciales.' }
    };

    function categoryMeta(name) {
        return CATEGORY_META[name] || { icon: 'sparkles', group: 'biz', desc: 'Herramientas de esta categoría.' };
    }

    function toolsFor(name) {
        return allTools.filter((tool) => tool.categoria === name);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }

    function getToday() {
        const now = new Date();
        return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    }

    function saveAuthState(data) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(data));
    }

    function getAuthState() {
        try {
            const raw = localStorage.getItem(AUTH_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (_error) {
            return null;
        }
    }

    function clearAuthState() {
        localStorage.removeItem(AUTH_KEY);
    }

    function isAdmin() {
        return activeUser.role === 'admin';
    }

    function hasVipAccess() {
        return isAdmin() || activeUser.vipActive;
    }

    async function fetchWithTimeout(url, options, timeoutMs) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs || 10000);
        try {
            return await fetch(url, { ...(options || {}), signal: controller.signal });
        } finally {
            clearTimeout(timer);
        }
    }

    async function pingApi(base) {
        const response = await fetchWithTimeout(`${base}/api/health`, { cache: 'no-store' }, 5000);
        if (!response.ok) throw new Error('API no disponible');
        const data = await response.json();
        if (!data || data.ok !== true) throw new Error('API no disponible');
    }

    async function resolveApiBase() {
        try {
            await pingApi('');
            apiBase = '';
            return apiBase;
        } catch (_sameOriginError) {
            try {
                await pingApi(RENDER_API_BASE);
                apiBase = RENDER_API_BASE;
                return apiBase;
            } catch (_renderError) {
                apiBase = '';
                throw new Error('No se pudo conectar con el servidor. Usa https://www.miespacio.blog o https://you-space2-prod.onrender.com');
            }
        }
    }

    async function apiRequest(path, options) {
        const config = options || {};
        const headers = { ...(config.headers || {}) };
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        if (config.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

        let response;
        try {
            response = await fetchWithTimeout(`${apiBase}${path}`, {
                method: config.method || 'GET',
                headers,
                body: config.body,
                cache: 'no-store'
            }, 15000);
        } catch (_networkError) {
            if (!apiBase) {
                try {
                    await pingApi(RENDER_API_BASE);
                    apiBase = RENDER_API_BASE;
                    response = await fetchWithTimeout(`${apiBase}${path}`, {
                        method: config.method || 'GET',
                        headers,
                        body: config.body,
                        cache: 'no-store'
                    }, 15000);
                } catch (_retryError) {
                    throw new Error('Sin conexión con el servidor. Prueba https://you-space2-prod.onrender.com');
                }
            } else {
                throw new Error('Sin conexión con el servidor. Revisa tu red e inténtalo de nuevo.');
            }
        }

        let data = null;
        if (response.status !== 204) {
            const text = await response.text();
            if (text) {
                try {
                    data = JSON.parse(text);
                } catch (_err) {
                    data = { message: text };
                }
            }
        }
        if (!response.ok) {
            const msg = (data && (data.error || data.message)) || `Error en solicitud (${response.status})`;
            throw new Error(msg);
        }
        return data;
    }

    function showInfoModal(title, text) {
        const overlay = document.getElementById('modal-overlay');
        if (!overlay) return;
        overlay.querySelector('.modal-title').textContent = title;
        document.getElementById('modal-text').textContent = text;
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeInfoModal() {
        document.getElementById('modal-overlay')?.classList.remove('active');
        document.body.style.overflow = '';
    }

    function categoryIcon(name) {
        const key = String(name || '').toLowerCase();
        if (key.includes('video')) return '🎬';
        if (key.includes('chat')) return '💬';
        if (key.includes('curso')) return '🎓';
        if (key.includes('pc')) return '💻';
        if (key.includes('impresora')) return '🖨️';
        if (key.includes('repar')) return '🛠️';
        if (key.includes('present')) return '📊';
        if (key.includes('web')) return '🌐';
        if (key.includes('viaj') || key.includes('oferta')) return '✈️';
        if (key.includes('3d')) return '🧊';
        if (key.includes('audio')) return '🎧';
        if (key.includes('diseño')) return '🎨';
        if (key.includes('program')) return '⌨️';
        if (key.includes('seguridad')) return '🔐';
        if (key.includes('recurso')) return '🧠';
        if (key.includes('vip')) return '⭐';
        return '📁';
    }

    function renderCategoryCards(categories) {
        const container = document.getElementById('categoriesGrid');
        if (!container) return;
        const query = (document.getElementById('categorySearchInput')?.value || '').trim().toLowerCase();
        const filtered = categories.filter((category) => {
            const meta = categoryMeta(category);
            if (catalogGroup !== 'all' && meta.group !== catalogGroup) return false;
            if (!query) return true;
            const tools = toolsFor(category);
            return category.toLowerCase().includes(query)
                || meta.desc.toLowerCase().includes(query)
                || tools.some((tool) => tool.nombre.toLowerCase().includes(query) || (tool.descripcion || '').toLowerCase().includes(query));
        });
        const totalTools = filtered.reduce((sum, category) => sum + toolsFor(category).length, 0);
        const counter = document.getElementById('categoryCounter');
        if (counter) counter.textContent = `${filtered.length} categorías · ${totalTools} herramientas`;
        const modules = document.getElementById('stat-modules');
        const statTools = document.getElementById('stat-tools');
        if (modules) modules.textContent = String(categories.length || 0);
        if (statTools) statTools.textContent = allTools.length ? `+${allTools.length}` : '—';
        if (!filtered.length) {
            container.innerHTML = '<div class="col-span-full glass-card rounded-2xl p-10 text-center text-slate-300">No hay categorías para esa búsqueda.</div>';
            return;
        }
        container.innerHTML = filtered.map((category) => {
            const meta = categoryMeta(category);
            const tools = toolsFor(category);
            const isVip = category === VIP_CATEGORY;
            const preview = tools.slice(0, 2).map((tool) => tool.nombre).join(', ');
            return `
                <button type="button" data-category="${escapeHtml(category)}" class="glass-card ${isVip ? 'vip-card' : ''} rounded-2xl p-5 cursor-pointer group flex flex-col justify-between text-left">
                    <div>
                        <div class="flex items-start justify-between gap-3 mb-4">
                            <div class="w-11 h-11 rounded-xl flex items-center justify-center ${isVip ? 'bg-amber-400/20 border border-amber-300/60 text-amber-300' : 'bg-sky-400/10 border border-sky-400/30 text-sky-300'}">
                                <i data-lucide="${meta.icon}" class="w-5 h-5"></i>
                            </div>
                            <div class="flex items-center gap-1.5">
                                ${isVip ? '<span class="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 font-mono font-bold text-[10px]">★ VIP</span>' : ''}
                                <span class="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.08] font-mono text-[11px] text-slate-300">${tools.length} tools</span>
                            </div>
                        </div>
                        <h3 class="font-display text-xl font-bold mb-1.5 ${isVip ? 'text-amber-300' : 'text-white'}">${escapeHtml(category)}</h3>
                        <p class="text-base text-slate-400 leading-relaxed line-clamp-2">${escapeHtml(meta.desc)}</p>
                    </div>
                    <div class="pt-4 mt-4 border-t border-white/[0.07] flex items-center justify-between text-[11px]">
                        <span class="text-slate-400 truncate max-w-[160px]">${escapeHtml(preview || 'Explorar herramientas')}</span>
                        <span class="${isVip ? 'text-amber-300' : 'text-sky-300'} font-medium">Explorar</span>
                    </div>
                </button>
            `;
        }).join('');
        window.refreshIcons?.();
    }

    async function loadCategories() {
        try {
            const categories = await apiRequest('/api/categories');
            CATEGORIES = Array.isArray(categories) ? categories.filter(Boolean) : [];
            if (!CATEGORIES.length) CATEGORIES = DEFAULT_CATEGORIES.slice();
            renderCategoryCards(CATEGORIES);
        } catch (_error) {
            CATEGORIES = DEFAULT_CATEGORIES.slice();
            renderCategoryCards(CATEGORIES);
        }
    }

    async function loadAllTools() {
        try {
            allTools = await apiRequest('/api/tools');
            if (!Array.isArray(allTools)) allTools = [];
        } catch (_error) {
            allTools = [];
        }
        renderCategoryCards(CATEGORIES);
    }

    function closeAllPanels() {
        document.getElementById('site-home')?.classList.add('hidden');
        document.getElementById('app-panels')?.classList.remove('hidden');
        document.getElementById('tools-panel')?.classList.remove('active');
        document.getElementById('community-panel')?.classList.remove('active');
        document.getElementById('admin-panel')?.classList.remove('active');
    }

    function showHome() {
        currentPanel = 'home';
        document.getElementById('site-home')?.classList.remove('hidden');
        document.getElementById('app-panels')?.classList.add('hidden');
        document.getElementById('tools-panel')?.classList.remove('active');
        document.getElementById('community-panel')?.classList.remove('active');
        document.getElementById('admin-panel')?.classList.remove('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function showToolsPanel() {
        currentPanel = 'tools';
        closeAllPanels();
        document.getElementById('tools-panel')?.classList.add('active');
        await refreshTools();
        renderAccessUI();
    }

    async function showCommunityPanel() {
        currentPanel = 'community';
        closeAllPanels();
        document.getElementById('community-panel')?.classList.add('active');
        await loadForumComments();
    }

    async function loadAdminUsers() {
        const tbody = document.getElementById('admin-users-tbody');
        if (!tbody) return;
        try {
            const users = await apiRequest('/api/admin/users');
            if (!users.length) {
                tbody.innerHTML = '<tr><td colspan="5">No hay usuarios registrados.</td></tr>';
                return;
            }
            tbody.innerHTML = users.map((u) => `
                <tr>
                    <td><strong>${escapeHtml(u.username)}</strong></td>
                    <td>${escapeHtml(u.role)}</td>
                    <td>${escapeHtml(u.plan)}</td>
                    <td>${escapeHtml(u.vipStatus)}</td>
                    <td>${escapeHtml(u.createdAt || '—')}</td>
                </tr>
            `).join('');
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`;
        }
    }

    async function loadAdminCategories() {
        const tbody = document.getElementById('admin-categories-tbody');
        if (!tbody) return;
        try {
            const list = await apiRequest('/api/admin/categories');
            if (!list.length) {
                tbody.innerHTML = '<tr><td colspan="4">No hay categorías.</td></tr>';
                return;
            }
            tbody.innerHTML = list.map((c) => `
                <tr>
                    <td><strong>${escapeHtml(c.name)}</strong></td>
                    <td>${escapeHtml(c.accessLevel)}</td>
                    <td>${escapeHtml(String(c.toolsCount || 0))}</td>
                    <td>
                        ${c.name === VIP_CATEGORY ? '<span class="tool-no-video">Protegida</span>' : `
                            <div class="tool-actions">
                                <button class="tool-btn tool-btn-edit" data-cat-rename="${escapeHtml(c.name)}">Renombrar</button>
                                <button class="tool-btn tool-btn-delete" data-cat-delete="${escapeHtml(c.name)}">Eliminar</button>
                            </div>
                        `}
                    </td>
                </tr>
            `).join('');

            tbody.querySelectorAll('[data-cat-rename]').forEach((btn) => btn.addEventListener('click', async function() {
                const oldName = this.getAttribute('data-cat-rename');
                const newName = prompt(`Nuevo nombre para "${oldName}"`, oldName);
                if (!newName || newName.trim() === oldName) return;
                try {
                    await apiRequest('/api/admin/categories', {
                        method: 'PATCH',
                        body: JSON.stringify({ oldName, newName: newName.trim() })
                    });
                    if (activeCategory === oldName) activeCategory = newName.trim();
                    await loadCategories();
                    await loadAdminCategories();
                    if (currentPanel === 'tools') await refreshTools();
                } catch (error) {
                    showInfoModal('Categorías', error.message);
                }
            }));

            tbody.querySelectorAll('[data-cat-delete]').forEach((btn) => btn.addEventListener('click', async function() {
                const name = this.getAttribute('data-cat-delete');
                const replacementCategory = prompt(
                    `Eliminar "${name}".\nSi quieres mover herramientas, escribe categoría destino.\nSi lo dejas vacío, se borran herramientas de esta categoría.`,
                    ''
                );
                if (replacementCategory === null) return;
                if (!confirm(`¿Confirmas eliminar la categoría "${name}"?`)) return;
                try {
                    await apiRequest('/api/admin/categories', {
                        method: 'DELETE',
                        body: JSON.stringify({ name, replacementCategory: replacementCategory.trim() })
                    });
                    if (activeCategory === name) activeCategory = 'all';
                    await loadCategories();
                    await loadAdminCategories();
                    if (currentPanel === 'tools') await refreshTools();
                } catch (error) {
                    showInfoModal('Categorías', error.message);
                }
            }));
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="4">${escapeHtml(error.message)}</td></tr>`;
        }
    }

    async function showAdminPanel() {
        if (!authToken || !isAdmin()) {
            showInfoModal('Administración', 'Inicia sesión con una cuenta de administrador para ver este panel.');
            openAuthModal();
            return;
        }
        currentPanel = 'admin';
        closeAllPanels();
        document.getElementById('admin-panel')?.classList.add('active');
        await loadAdminUsers();
        await loadAdminCategories();
    }

    function renderAccessUI() {
        const accessBtn = document.getElementById('user-access-btn');
        const addBtn = document.getElementById('tools-add-btn');
        const tier = hasVipAccess() ? 'VIP' : (activeUser.plan === 'vip' ? 'VIP pendiente' : 'Gratis');
        const label = `Acceso: ${activeUser.username} (${activeUser.role} - ${tier})`;
        const session = document.getElementById('session-label');
        const sessionMobile = document.getElementById('session-label-mobile');
        if (session) session.textContent = label;
        if (sessionMobile) sessionMobile.textContent = label;
        if (accessBtn) {
            accessBtn.setAttribute('aria-label', label);
            accessBtn.title = label;
            accessBtn.classList.toggle('bg-amber-400/10', hasVipAccess());
            accessBtn.classList.toggle('border-amber-400/35', hasVipAccess());
        }
        if (addBtn) addBtn.classList.toggle('hidden', !isAdmin());
        document.getElementById('nav-admin')?.classList.toggle('hidden', !isAdmin());
        document.getElementById('nav-admin-mobile')?.classList.toggle('hidden', !isAdmin());
    }

    function renderToolsTable(list, customMessage) {
        const tbody = document.getElementById('tools-tbody');
        const label = document.getElementById('tools-panel-category');
        if (!tbody) return;
        label.textContent = `Categoría activa: ${activeCategory === 'all' ? 'Todas las categorías' : activeCategory}`;

        if (customMessage) {
            tbody.innerHTML = `<tr><td colspan="6">${escapeHtml(customMessage)}</td></tr>`;
            return;
        }

        if (!list || list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">No hay herramientas en esta categoría.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((t) => `
            <tr data-id="${t.id}">
                <td><strong>${escapeHtml(t.nombre)}</strong></td>
                <td>${escapeHtml(t.descripcion)}</td>
                <td><a href="${escapeHtml(t.url)}" target="_blank" rel="noopener" class="tool-btn tool-btn-visitar">Visitar</a></td>
                <td>${t.videoUrl ? `<a href="${escapeHtml(t.videoUrl)}" target="_blank" rel="noopener" class="tool-btn tool-btn-video">▶ Ver Video</a>` : '<span class="tool-no-video">—</span>'}</td>
                <td>${escapeHtml(t.fecha)}</td>
                <td>${isAdmin() ? `<div class="tool-actions"><button class="tool-btn tool-btn-edit" data-edit="${t.id}">✎</button><button class="tool-btn tool-btn-delete" data-delete="${t.id}">🗑</button></div>` : '<span class="tool-no-video">Sin permisos de edición</span>'}</td>
            </tr>
        `).join('');

        if (!isAdmin()) return;
        tbody.querySelectorAll('[data-delete]').forEach((btn) => btn.addEventListener('click', async function() {
            if (!confirm('¿Eliminar esta herramienta?')) return;
            try {
                await apiRequest(`/api/tools/${encodeURIComponent(this.dataset.delete)}`, { method: 'DELETE' });
                await refreshTools();
            } catch (error) {
                showInfoModal('Error', error.message);
            }
        }));

        tbody.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', async function() {
            const current = list.find((tool) => tool.id === this.dataset.edit);
            if (!current) return;
            const payload = await askToolData(current);
            if (!payload) return;
            try {
                await apiRequest(`/api/tools/${encodeURIComponent(current.id)}`, { method: 'PUT', body: JSON.stringify(payload) });
                await refreshTools();
            } catch (error) {
                showInfoModal('Error', error.message);
            }
        }));
    }

    async function refreshTools() {
        try {
            const query = activeCategory === 'all' ? '' : `?categoria=${encodeURIComponent(activeCategory)}`;
            cachedTools = await apiRequest(`/api/tools${query}`);
            renderToolsTable(cachedTools);
        } catch (error) {
            if (activeCategory === VIP_CATEGORY) {
                renderToolsTable([], 'Esta sección es exclusiva para usuarios VIP.');
                openSubscriptionModal();
                return;
            }
            renderToolsTable([], error.message || 'No se pudieron cargar herramientas');
        }
    }

    async function askToolData(current) {
        return new Promise((resolve) => {
            const overlay = document.getElementById('tool-form-overlay');
            const form = document.getElementById('tool-form');
            const categoria = document.getElementById('tool-categoria');
            const nombre = document.getElementById('tool-nombre');
            const descripcion = document.getElementById('tool-descripcion');
            const url = document.getElementById('tool-url');
            const videoUrl = document.getElementById('tool-video-url');
            const fecha = document.getElementById('tool-fecha');
            const cancel = document.getElementById('tool-form-cancel');

            document.getElementById('tool-form-title').textContent = current && current.id ? 'Editar herramienta' : 'Nueva herramienta';
            const available = CATEGORIES.length ? CATEGORIES : [VIP_CATEGORY];
            categoria.innerHTML = available.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
            categoria.value = current.categoria || (activeCategory === 'all' ? available[0] : activeCategory);
            nombre.value = current.nombre || '';
            descripcion.value = current.descripcion || '';
            url.value = current.url || 'https://';
            videoUrl.value = current.videoUrl || '';
            fecha.value = current.fecha || getToday();

            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';

            function cleanup(result) {
                overlay.classList.remove('active');
                document.body.style.overflow = '';
                form.removeEventListener('submit', onSubmit);
                cancel.removeEventListener('click', onCancel);
                overlay.removeEventListener('click', onOverlay);
                resolve(result);
            }
            function onSubmit(e) {
                e.preventDefault();
                cleanup({
                    categoria: categoria.value.trim(),
                    nombre: nombre.value.trim(),
                    descripcion: descripcion.value.trim(),
                    url: url.value.trim(),
                    videoUrl: videoUrl.value.trim(),
                    fecha: fecha.value.trim()
                });
            }
            function onCancel() { cleanup(null); }
            function onOverlay(e) { if (e.target === overlay) cleanup(null); }
            form.addEventListener('submit', onSubmit);
            cancel.addEventListener('click', onCancel);
            overlay.addEventListener('click', onOverlay);
        });
    }

    async function loadForumComments() {
        const list = document.getElementById('forum-list');
        try {
            const comments = await apiRequest('/api/forum/comments');
            if (!comments.length) {
                list.innerHTML = '<div class="forum-comment">Aún no hay comentarios. Sé el primero en participar.</div>';
                return;
            }
            list.innerHTML = comments.map((item) => `
                <article class="forum-comment">
                    <div class="forum-comment-meta">@${escapeHtml(item.username)} - ${escapeHtml(item.createdAt)}</div>
                    <div class="forum-comment-content">${escapeHtml(item.content)}</div>
                </article>
            `).join('');
        } catch (error) {
            list.innerHTML = `<div class="forum-comment">${escapeHtml(error.message)}</div>`;
        }
    }

    function openAuthModal() {
        const overlay = document.getElementById('auth-overlay');
        const mode = document.getElementById('auth-mode');
        const planWrapper = document.getElementById('auth-plan-wrapper');
        const logoutBtn = document.getElementById('auth-logout-btn');
        const errorEl = document.getElementById('auth-error');
        const form = document.getElementById('auth-form');
        const cancel = document.getElementById('auth-cancel');

        document.getElementById('auth-username').value = '';
        document.getElementById('auth-password').value = '';
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.classList.add('hidden');
        }
        mode.value = 'login';
        planWrapper.classList.add('hidden');
        logoutBtn.classList.toggle('hidden', activeUser.role === 'invitado');

        function close() {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
            mode.removeEventListener('change', onModeChange);
            form.removeEventListener('submit', onSubmit);
            cancel.removeEventListener('click', onCancel);
            logoutBtn.removeEventListener('click', onLogout);
            overlay.removeEventListener('click', onOverlay);
        }
        function onModeChange() {
            planWrapper.classList.toggle('hidden', mode.value !== 'register');
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.add('hidden');
            }
        }
        async function onSubmit(e) {
            e.preventDefault();
            const username = document.getElementById('auth-username').value.trim();
            const password = document.getElementById('auth-password').value;
            const plan = document.getElementById('auth-plan').value;
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.add('hidden');
            }
            try {
                const payload = mode.value === 'register'
                    ? await apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify({ username, password, plan }) })
                    : await apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
                if (!payload || !payload.token || !payload.user) {
                    throw new Error('Respuesta inválida del servidor al iniciar sesión. Intenta nuevamente en unos segundos.');
                }
                authToken = payload.token;
                activeUser = payload.user;
                saveAuthState({ token: authToken, user: activeUser });
                renderAccessUI();
                if (currentPanel === 'tools') await refreshTools();
                if (currentPanel === 'community') await loadForumComments();
                close();
                if (activeUser.plan === 'vip' && !activeUser.vipActive) openSubscriptionModal();
            } catch (error) {
                if (errorEl) {
                    errorEl.textContent = error.message || 'No se pudo completar el acceso.';
                    errorEl.classList.remove('hidden');
                }
            }
        }
        function onCancel() { close(); }
        function onOverlay(e) { if (e.target === overlay) close(); }
        function onLogout() {
            authToken = null;
            activeUser = { username: 'Invitado', role: 'invitado', plan: 'free', vipStatus: 'none', vipActive: false };
            clearAuthState();
            renderAccessUI();
            close();
        }

        mode.addEventListener('change', onModeChange);
        form.addEventListener('submit', onSubmit);
        cancel.addEventListener('click', onCancel);
        logoutBtn.addEventListener('click', onLogout);
        overlay.addEventListener('click', onOverlay);
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function openSubscriptionModal() {
        const overlay = document.getElementById('subscription-overlay');
        const closeBtn = document.getElementById('subscription-close');
        const mpBtn = document.getElementById('subscription-mercadopago-btn');
        const stripeBtn = document.getElementById('subscription-stripe-btn');
        const paypalBtn = document.getElementById('subscription-paypal-btn');
        const activateInfoBtn = document.getElementById('subscription-activate-info');
        const planButtons = Array.from(document.querySelectorAll('#subscription-plans .subscription-plan'));
        const billingButtons = Array.from(document.querySelectorAll('#subscription-billing-toggle .subscription-billing-btn'));
        const dynamicSavingCard = document.getElementById('subscription-dynamic-saving');
        const dynamicSavingValue = document.getElementById('subscription-saving-value');
        const dynamicSavingNote = document.getElementById('subscription-saving-note');
        let selectedPlanId = 'vip-monthly';
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        function animatePercent(toValue) {
            if (!dynamicSavingValue) return;
            const fromValue = parseInt(dynamicSavingValue.textContent, 10) || 0;
            const start = performance.now();
            const duration = 260;

            function tick(now) {
                const progress = Math.min((now - start) / duration, 1);
                const current = Math.round(fromValue + (toValue - fromValue) * progress);
                dynamicSavingValue.textContent = `${current}%`;
                if (progress < 1) requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }

        function syncPlanUI(planId) {
            selectedPlanId = planId === 'vip-yearly' ? 'vip-yearly' : 'vip-monthly';
            planButtons.forEach((btn) => btn.classList.toggle('active', btn.getAttribute('data-plan') === selectedPlanId));
            billingButtons.forEach((btn) => btn.classList.toggle('active', btn.getAttribute('data-plan') === selectedPlanId));
            if (dynamicSavingCard && dynamicSavingNote) {
                const isYearly = selectedPlanId === 'vip-yearly';
                dynamicSavingCard.classList.toggle('yearly', isYearly);
                animatePercent(isYearly ? 17 : 0);
                dynamicSavingNote.textContent = isYearly
                    ? 'Ahorro aproximado de $9.89 USD frente al pago mensual.'
                    : 'Selecciona plan anual para ver ahorro estimado.';
            }
        }

        function close() {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
            closeBtn.removeEventListener('click', onClose);
            mpBtn.removeEventListener('click', onMercadoPago);
            stripeBtn.removeEventListener('click', onStripe);
            paypalBtn.removeEventListener('click', onPaypal);
            activateInfoBtn.removeEventListener('click', onActivateInfo);
            overlay.removeEventListener('click', onOverlay);
            planButtons.forEach((btn) => btn.removeEventListener('click', onPlanSelect));
            billingButtons.forEach((btn) => btn.removeEventListener('click', onBillingSelect));
        }
        function onClose() { close(); }
        function onOverlay(e) { if (e.target === overlay) close(); }
        function onPlanSelect(e) {
            const planId = e.currentTarget.getAttribute('data-plan') || 'vip-monthly';
            syncPlanUI(planId);
        }
        function onBillingSelect(e) {
            const planId = e.currentTarget.getAttribute('data-plan') || 'vip-monthly';
            syncPlanUI(planId);
        }
        async function startCheckout(provider, providerName) {
            try {
                if (!authToken) {
                    close();
                    openAuthModal();
                    return;
                }
                const payload = await apiRequest('/api/subscription/create-checkout', {
                    method: 'POST',
                    body: JSON.stringify({ planId: selectedPlanId, provider })
                });
                const checkoutUrl = payload.checkoutUrl || payload.sandboxCheckoutUrl;
                if (!checkoutUrl) {
                    close();
                    showInfoModal('Pagos', `No se pudo generar el enlace de pago para ${providerName}. Revisa la configuración del servidor.`);
                    return;
                }
                window.location.href = checkoutUrl;
            } catch (error) {
                close();
                showInfoModal('Pagos', error.message || `No se pudo iniciar el checkout de ${providerName}.`);
            }
        }
        function onMercadoPago() { return startCheckout('mercadopago', 'Mercado Pago'); }
        function onStripe() {
            return startCheckout('stripe', 'Stripe');
        }
        function onPaypal() {
            return startCheckout('paypal', 'PayPal');
        }
        function onActivateInfo() {
            close();
            showInfoModal('Activación VIP', 'El acceso VIP se activa automáticamente cuando el proveedor de pago confirma la transacción.');
        }

        closeBtn.addEventListener('click', onClose);
        mpBtn.addEventListener('click', onMercadoPago);
        stripeBtn.addEventListener('click', onStripe);
        paypalBtn.addEventListener('click', onPaypal);
        activateInfoBtn.addEventListener('click', onActivateInfo);
        overlay.addEventListener('click', onOverlay);
        planButtons.forEach((btn) => btn.addEventListener('click', onPlanSelect));
        billingButtons.forEach((btn) => btn.addEventListener('click', onBillingSelect));
        syncPlanUI(selectedPlanId);
    }

    async function restoreSession() {
        const saved = getAuthState();
        if (!saved || !saved.token) return;
        authToken = saved.token;
        try {
            activeUser = await apiRequest('/api/auth/me');
            saveAuthState({ token: authToken, user: activeUser });
        } catch (_error) {
            authToken = null;
            clearAuthState();
        }
    }

    function initTheme() {
        const saved = localStorage.getItem(THEME_KEY) || 'dark';
        const knob = document.querySelector('.toggle-knob');
        const icon = document.querySelector('.theme-icon');
        document.body.setAttribute('data-theme', saved);
        const dark = saved === 'dark';
        knob?.classList.toggle('active', dark);
        if (icon) icon.textContent = dark ? '🌙' : '☀️';
    }

    document.getElementById('modal-close')?.addEventListener('click', closeInfoModal);
    document.getElementById('modal-overlay')?.addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') closeInfoModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInfoModal(); });

    document.getElementById('tools-back')?.addEventListener('click', showHome);
    document.getElementById('community-back')?.addEventListener('click', showHome);
    document.getElementById('admin-back')?.addEventListener('click', showHome);
    document.getElementById('user-access-btn')?.addEventListener('click', openAuthModal);

    document.getElementById('admin-account-form')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const errEl = document.getElementById('admin-account-error');
        const currentPassword = document.getElementById('admin-current-password').value;
        const newUsername = document.getElementById('admin-new-username').value.trim().toLowerCase();
        const newPassword = document.getElementById('admin-new-password').value;
        const newPassword2 = document.getElementById('admin-new-password2').value;
        if (errEl) {
            errEl.textContent = '';
            errEl.classList.add('hidden');
        }
        if (!newUsername && !newPassword) {
            if (errEl) {
                errEl.textContent = 'Indica un nuevo usuario o una nueva contraseña.';
                errEl.classList.remove('hidden');
            }
            return;
        }
        if (newPassword && newPassword !== newPassword2) {
            if (errEl) {
                errEl.textContent = 'Las contraseñas nuevas no coinciden.';
                errEl.classList.remove('hidden');
            }
            return;
        }
        try {
            const payload = {
                currentPassword,
                ...(newUsername ? { newUsername } : {}),
                ...(newPassword ? { newPassword } : {})
            };
            const res = await apiRequest('/api/admin/account', { method: 'PATCH', body: JSON.stringify(payload) });
            authToken = res.token;
            activeUser = res.user;
            saveAuthState({ token: authToken, user: activeUser });
            renderAccessUI();
            document.getElementById('admin-current-password').value = '';
            document.getElementById('admin-new-username').value = '';
            document.getElementById('admin-new-password').value = '';
            document.getElementById('admin-new-password2').value = '';
            await loadAdminUsers();
            showInfoModal('Cuenta actualizada', 'Tus datos de administrador se guardaron. Si cambiaste la contraseña, ya puedes usarla en el próximo inicio de sesión.');
        } catch (error) {
            if (errEl) {
                errEl.textContent = error.message || 'No se pudo guardar.';
                errEl.classList.remove('hidden');
            }
        }
    });

    document.getElementById('admin-category-create-form')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const input = document.getElementById('admin-category-new-name');
        const name = input.value.trim();
        if (!name) return;
        try {
            await apiRequest('/api/admin/categories', {
                method: 'POST',
                body: JSON.stringify({ name })
            });
            input.value = '';
            await loadCategories();
            await loadAdminCategories();
        } catch (error) {
            showInfoModal('Categorías', error.message);
        }
    });

    document.getElementById('categoriesGrid')?.addEventListener('click', (e) => {
        const card = e.target.closest('[data-category]');
        if (!card) return;
        openCategoryModal(card.getAttribute('data-category'));
    });

    document.querySelectorAll('[data-nav]').forEach((link) => {
        link.addEventListener('click', async (e) => {
            const nav = link.getAttribute('data-nav');
            if (nav === 'inicio') {
                e.preventDefault();
                return showHome();
            }
            if (nav === 'comunidad') return showCommunityPanel();
            if (nav === 'admin') return showAdminPanel();
            if (nav === 'suscripcion') {
                e.preventDefault();
                openSubscriptionModal();
            }
        });
    });

    document.querySelector('.logo')?.addEventListener('click', (e) => {
        e.preventDefault();
        showHome();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.querySelector('.cta-button')?.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelector('.cards-grid')?.scrollIntoView({ behavior: 'smooth' });
    });

    function formatNewsDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    }

    function timeAgo(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        const mins = Math.max(1, Math.round((Date.now() - date.getTime()) / 60000));
        if (mins < 60) return `Hace ${mins} min`;
        const hours = Math.round(mins / 60);
        if (hours < 24) return `Hace ${hours} h`;
        const days = Math.round(hours / 24);
        return `Hace ${days} d`;
    }

    function newsTopic(item) {
        const text = `${item.title} ${item.summary}`.toLowerCase();
        if (/europa|regul|ucrania|gobierno|ue\b|bruselas/.test(text)) return 'Europa & Regulación';
        if (/cripto|bitcoin|seguridad|ciber|hack/.test(text)) return 'Cripto & Seguridad';
        if (/empresa|compra|negocio|mercado|startup/.test(text)) return 'Empresas';
        return 'Modelos & IA';
    }

    function renderNews(items, updatedAt) {
        const grid = document.getElementById('newsBentoGrid');
        const stamp = document.getElementById('lastUpdatedText');
        if (!grid) return;
        const visible = newsFilter === 'Todas' ? items : items.filter((item) => newsTopic(item) === newsFilter);
        if (!visible.length) {
            grid.innerHTML = '<p class="col-span-full text-slate-400">No hay titulares en este filtro.</p>';
        } else {
            grid.innerHTML = visible.map((item, index) => {
                const featured = index === 0 && newsFilter === 'Todas';
                const span = featured ? 'lg:col-span-6 lg:row-span-2' : (newsFilter === 'Todas' ? 'lg:col-span-3' : 'lg:col-span-4');
                const ago = timeAgo(item.published);
                return `
                    <article data-news-index="${index}" class="${span} glass-card rounded-3xl p-6 flex flex-col justify-between cursor-pointer group">
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-4">
                                <span class="px-2.5 py-1 rounded-md bg-sky-400/15 border border-sky-400/35 text-sky-300 font-mono text-[11px] font-semibold">${escapeHtml(item.source || 'IA')}</span>
                                <span class="font-mono text-[11px] text-slate-400">${escapeHtml(ago)}</span>
                            </div>
                            ${featured ? `<div class="relative h-44 w-full rounded-2xl mb-5 overflow-hidden bg-gradient-to-br from-[#060c1f] via-[#131033] to-[#040814] border border-white/10 flex items-center justify-center">
                                <div class="absolute inset-0 opacity-30" style="background-image: radial-gradient(#38bdf8 1px, transparent 1px); background-size: 18px 18px;"></div>
                                <svg class="w-48 h-32 text-sky-300" viewBox="0 0 240 140" fill="none" aria-hidden="true">
                                    <circle cx="120" cy="70" r="48" stroke="currentColor" stroke-width="1" stroke-dasharray="4 5"></circle>
                                    <circle cx="120" cy="70" r="28" stroke="#a855f7" stroke-width="1.5"></circle>
                                    <path d="M35 70H92M148 70H205M120 12V42M120 98V128" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"></path>
                                    <circle cx="120" cy="70" r="6" fill="#fbbf24"></circle>
                                </svg>
                            </div>` : ''}
                            <h3 class="font-display ${featured ? 'text-3xl' : 'text-xl'} font-bold leading-snug text-white mb-2">${escapeHtml(item.title)}</h3>
                            ${item.summary ? `<p class="text-base text-slate-400 leading-relaxed line-clamp-3">${escapeHtml(item.summary)}</p>` : ''}
                        </div>
                        <div class="pt-4 mt-4 border-t border-white/[0.08] text-xs text-sky-300">Leer</div>
                    </article>
                `;
            }).join('');
        }
        if (stamp && updatedAt) stamp.textContent = `Actualizado ${formatNewsDate(updatedAt)}`;
        const allBtn = document.querySelector('.news-filter-btn[data-filter="Todas"]');
        if (allBtn) allBtn.textContent = `Todas (${items.length})`;
        window.refreshIcons?.();
    }

    async function loadNews() {
        const icon = document.getElementById('refreshIcon');
        icon?.classList.add('animate-spin');
        try {
            const data = await apiRequest('/api/news');
            newsItems = Array.isArray(data.items) ? data.items : [];
            renderNews(newsItems, data.updatedAt);
        } catch (_error) {
            const grid = document.getElementById('newsBentoGrid');
            if (grid) grid.innerHTML = '<p class="col-span-full text-slate-400">No se pudieron cargar las noticias. Inténtalo de nuevo en unos minutos.</p>';
        } finally {
            icon?.classList.remove('animate-spin');
        }
    }

    function openNewsModal(index) {
        const item = (newsFilter === 'Todas' ? newsItems : newsItems.filter((entry) => newsTopic(entry) === newsFilter))[index];
        if (!item) return;
        document.getElementById('modalNewsSource').textContent = item.source || 'IA';
        document.getElementById('modalNewsCategory').textContent = newsTopic(item);
        document.getElementById('modalNewsTitle').textContent = item.title;
        document.getElementById('modalNewsTime').textContent = timeAgo(item.published);
        document.getElementById('modalNewsBody').textContent = item.summary || '';
        const link = document.getElementById('modalNewsLink');
        if (link) link.href = item.link || '#';
        const modal = document.getElementById('newsModal');
        modal?.classList.remove('hidden');
        modal?.classList.add('flex');
    }

    function closeNewsModal() {
        const modal = document.getElementById('newsModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    }

    async function openCategoryModal(categoryName) {
        if (!categoryName) return;
        if (categoryName === 'Generación de Vídeo e IA') categoryName = 'Generación de Video e IA';
        const exact = CATEGORIES.find((name) => name.toLowerCase() === categoryName.toLowerCase());
        if (exact) categoryName = exact;
        if (categoryName === VIP_CATEGORY && !hasVipAccess()) {
            openSubscriptionModal();
            return;
        }
        const meta = categoryMeta(categoryName);
        document.getElementById('catModalTitle').textContent = categoryName;
        document.getElementById('catModalDesc').textContent = meta.desc;
        const vipBadge = document.getElementById('catModalVipBadge');
        const iconBox = document.getElementById('catModalIconBox');
        const isVip = categoryName === VIP_CATEGORY;
        vipBadge?.classList.toggle('hidden', !isVip);
        if (iconBox) iconBox.innerHTML = `<i data-lucide="${meta.icon}" class="w-6 h-6"></i>`;
        const manage = document.getElementById('cat-manage-btn');
        if (manage) {
            manage.classList.toggle('hidden', !isAdmin());
            manage.onclick = async () => {
                closeCategoryModal();
                activeCategory = categoryName;
                await showToolsPanel();
            };
        }
        const list = document.getElementById('catModalToolsList');
        if (list) list.innerHTML = '<p class="text-slate-400 text-sm">Cargando herramientas…</p>';
        const modal = document.getElementById('categoryModal');
        modal?.classList.remove('hidden');
        modal?.classList.add('flex');
        try {
            const tools = await apiRequest(`/api/tools?categoria=${encodeURIComponent(categoryName)}`);
            if (!list) return;
            if (!tools.length) {
                list.innerHTML = '<p class="text-slate-400 text-sm col-span-full">Todavía no hay herramientas en esta categoría.</p>';
            } else {
                list.innerHTML = tools.map((tool) => `
                    <div class="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.09] flex flex-col justify-between gap-3">
                        <div>
                            <h4 class="font-display font-bold text-sm text-white mb-1">${escapeHtml(tool.nombre)}</h4>
                            <p class="text-xs text-slate-400 leading-relaxed">${escapeHtml(tool.descripcion || '')}</p>
                        </div>
                        <a href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer" class="text-xs font-medium ${isVip ? 'text-amber-300' : 'text-sky-300'}">Abrir herramienta</a>
                    </div>
                `).join('');
            }
        } catch (error) {
            if (list) list.innerHTML = `<p class="text-slate-400 text-sm">${escapeHtml(error.message)}</p>`;
        }
        window.refreshIcons?.();
    }

    function closeCategoryModal() {
        const modal = document.getElementById('categoryModal');
        modal?.classList.add('hidden');
        modal?.classList.remove('flex');
    }

    window.openCategoryModal = openCategoryModal;
    window.closeCategoryModal = closeCategoryModal;
    window.closeNewsModal = closeNewsModal;
    window.refreshNewsFeed = loadNews;
    window.renderGlobalSearch = function renderGlobalSearch(query) {
        const container = document.getElementById('globalSearchResults');
        if (!container) return;
        const q = String(query || '').trim().toLowerCase();
        const cats = CATEGORIES.filter((name) => !q || name.toLowerCase().includes(q) || toolsFor(name).some((tool) => tool.nombre.toLowerCase().includes(q))).slice(0, 5);
        const news = newsItems.filter((item) => !q || item.title.toLowerCase().includes(q) || (item.source || '').toLowerCase().includes(q)).slice(0, 4);
        let html = '';
        if (cats.length) {
            html += '<div class="px-2 py-1 font-mono text-[10px] uppercase text-slate-400">Categorías</div>';
            html += cats.map((name) => `<button type="button" data-jump-category="${escapeHtml(name)}" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-sky-400/15 text-sm text-white">${escapeHtml(name)}</button>`).join('');
        }
        if (news.length) {
            html += '<div class="px-2 py-1 mt-2 font-mono text-[10px] uppercase text-slate-400">Noticias</div>';
            html += news.map((item) => `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" class="block px-3 py-2.5 rounded-xl hover:bg-sky-400/15 text-xs text-white">${escapeHtml(item.title)}</a>`).join('');
        }
        container.innerHTML = html || '<div class="p-6 text-center text-xs text-slate-400">Sin resultados.</div>';
    };

    document.getElementById('newsBentoGrid')?.addEventListener('click', (e) => {
        const card = e.target.closest('[data-news-index]');
        if (!card) return;
        openNewsModal(Number(card.getAttribute('data-news-index')));
    });
    document.getElementById('newsModal')?.addEventListener('click', (e) => { if (e.target.id === 'newsModal') closeNewsModal(); });
    document.getElementById('categoryModal')?.addEventListener('click', (e) => { if (e.target.id === 'categoryModal') closeCategoryModal(); });
    document.getElementById('refreshBtn')?.addEventListener('click', () => loadNews());
    document.getElementById('categorySearchInput')?.addEventListener('input', () => renderCategoryCards(CATEGORIES));
    document.getElementById('globalSearchInput')?.addEventListener('input', (e) => window.renderGlobalSearch(e.target.value));
    document.getElementById('globalSearchResults')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-jump-category]');
        if (!btn) return;
        window.closeSearchModal?.();
        openCategoryModal(btn.getAttribute('data-jump-category'));
    });
    document.getElementById('open-forum-btn')?.addEventListener('click', () => showCommunityPanel());
    document.getElementById('user-access-btn-mobile')?.addEventListener('click', openAuthModal);
    document.querySelectorAll('.news-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            newsFilter = btn.dataset.filter || 'Todas';
            document.querySelectorAll('.news-filter-btn').forEach((other) => {
                other.className = 'news-filter-btn px-4 py-1.5 rounded-full text-xs font-medium bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] border border-white/[0.08] transition shrink-0';
            });
            btn.className = 'news-filter-btn active px-4 py-1.5 rounded-full text-xs bg-sky-400 text-slate-950 font-bold shadow-[0_0_20px_rgba(56,189,248,0.4)] transition shrink-0';
            renderNews(newsItems, Date.now());
        });
    });
    document.querySelectorAll('.cat-group-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            catalogGroup = btn.dataset.group || 'all';
            document.querySelectorAll('.cat-group-btn').forEach((other) => {
                other.className = other.dataset.group === 'vip'
                    ? 'cat-group-btn px-3.5 py-1.5 rounded-full text-xs font-medium bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 border border-amber-400/30 transition shrink-0'
                    : 'cat-group-btn px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] border border-white/[0.08] transition shrink-0';
            });
            btn.className = 'cat-group-btn active px-3.5 py-1.5 rounded-full text-xs font-bold bg-purple-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.45)] transition shrink-0';
            renderCategoryCards(CATEGORIES);
        });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeNewsModal();
            closeCategoryModal();
            window.closeSearchModal?.();
        }
    });

    loadNews();
    setInterval(loadNews, 20 * 60 * 1000);

    document.querySelector('.search-btn')?.addEventListener('click', () => {
        if (currentPanel !== 'tools') return showInfoModal('Búsqueda', 'Abre una categoría para buscar herramientas.');
        const term = prompt('Buscar herramienta por nombre o descripción:');
        if (term === null) return;
        const query = term.trim().toLowerCase();
        if (!query) return renderToolsTable(cachedTools);
        renderToolsTable(cachedTools.filter((t) => t.nombre.toLowerCase().includes(query) || t.descripcion.toLowerCase().includes(query)));
    });

    document.querySelector('.toggle-switch')?.addEventListener('click', function() {
        const current = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, current);
        initTheme();
    });

    document.getElementById('tools-add-btn')?.addEventListener('click', async () => {
        if (!isAdmin()) return;
        const defaultCategory = CATEGORIES[0] || VIP_CATEGORY;
        const payload = await askToolData({ categoria: activeCategory === 'all' ? defaultCategory : activeCategory });
        if (!payload) return;
        try {
            await apiRequest('/api/tools', { method: 'POST', body: JSON.stringify(payload) });
            await refreshTools();
        } catch (error) {
            showInfoModal('Error', error.message);
        }
    });

    document.getElementById('forum-form')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        if (!authToken) {
            showInfoModal('Comunidad', 'Para comentar debes crear un usuario gratis o VIP e iniciar sesión.');
            openAuthModal();
            return;
        }
        const input = document.getElementById('forum-input');
        const content = input.value.trim();
        if (!content) return;
        try {
            await apiRequest('/api/forum/comments', { method: 'POST', body: JSON.stringify({ content }) });
            input.value = '';
            await loadForumComments();
        } catch (error) {
            showInfoModal('Error', error.message);
        }
    });

    resolveApiBase().catch(() => null).finally(async function() {
        await restoreSession();
        await loadCategories();
        await loadAllTools();
        initTheme();
        renderAccessUI();
        showHome();
        const searchParams = new URLSearchParams(window.location.search);
        const paymentStatus = searchParams.get('payment');
        const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
        if (paymentStatus === 'success') {
            await restoreSession();
            renderAccessUI();
            if (authToken && paymentId) {
                try {
                    const confirmation = await apiRequest('/api/subscription/confirm-payment', {
                        method: 'POST',
                        body: JSON.stringify({ paymentId })
                    });
                    if (confirmation?.user) {
                        activeUser = confirmation.user;
                        saveAuthState({ token: authToken, user: activeUser });
                        renderAccessUI();
                    }
                    if (confirmation?.paymentStatus === 'approved') {
                        showInfoModal('Pago aprobado', 'Tu plan VIP fue activado correctamente.');
                    } else {
                        showInfoModal('Pago recibido', 'El pago fue recibido y está en validación. VIP se activará cuando Mercado Pago lo confirme.');
                    }
                } catch (_error) {
                    showInfoModal('Pago recibido', 'Recibimos el retorno del pago. Si VIP no se activa en unos minutos, vuelve a iniciar sesión.');
                }
            } else {
                showInfoModal('Pago recibido', 'Si Mercado Pago confirmó el pago, tu plan VIP quedará activo en unos segundos.');
            }
            window.history.replaceState({}, '', window.location.pathname);
        } else if (paymentStatus === 'pending') {
            showInfoModal('Pago pendiente', 'Tu pago está pendiente de confirmación. Te avisaremos cuando se active VIP.');
            window.history.replaceState({}, '', window.location.pathname);
        } else if (paymentStatus === 'failure') {
            showInfoModal('Pago no completado', 'No se pudo completar el pago. Puedes reintentar cuando quieras.');
            window.history.replaceState({}, '', window.location.pathname);
        }
        if (!localStorage.getItem(INTRO_KEY)) {
            localStorage.setItem(INTRO_KEY, '1');
            openSubscriptionModal();
        }

        // Inicializa unidades AdSense manuales si existen en el DOM
        try {
            const adNodes = document.querySelectorAll('ins.adsbygoogle');
            if (adNodes.length) {
                window.adsbygoogle = window.adsbygoogle || [];
                adNodes.forEach(() => {
                    window.adsbygoogle.push({});
                });
            }
        } catch (_adsError) {
            // Si el bloqueador de anuncios impide la carga, no romper la app
        }
    });
});
