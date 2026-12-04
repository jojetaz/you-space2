import fs from 'fs';

const mock = fs.readFileSync('C:/Users/jojet/Downloads/cod.txt', 'utf8');
const current = fs.readFileSync('C:/Users/jojet/OneDrive/Desktop/you-space2/index.html', 'utf8');
const cut = mock.indexOf('  <!-- ================= JAVASCRIPT');
if (cut < 0) throw new Error('No se encontró el script del mock');
let html = mock.slice(0, cut);

const headExtra = `  <meta name="google-adsense-account" content="ca-pub-5723813431084948">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
  <link rel="apple-touch-icon" href="/logo.png">
  <meta property="og:title" content="Miespacio">
  <meta property="og:image" content="https://www.miespacio.blog/logo.png">
  <meta property="og:url" content="https://www.miespacio.blog/">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Miespacio",
    "alternateName": "You-Space",
    "url": "https://www.miespacio.blog/"
  }
  </script>
  <link rel="stylesheet" href="app-panels.css">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5723813431084948" crossorigin="anonymous"></script>
`;

html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n${headExtra}`);
html = html.replace(
    '<title>You-Space | Tu espacio de herramientas tecnológicas e IA</title>',
    '<title>Miespacio - Tu Espacio de Herramientas Tecnológicas e IA</title>'
);
html = html.replace('<main class="relative z-10">', '<main id="site-home" class="relative z-10">');
html = html.replace(
    '<a href="#inicio" class="flex items-center gap-3 group shrink-0">',
    '<a href="#inicio" class="logo flex items-center gap-3 group shrink-0">'
);

html = html.replace(
    `<button onclick="openCategoryModal('Herramientas Exclusivas VIP')" class="px-3.5 py-1.5 rounded-full text-xs font-medium text-amber-300 hover:bg-amber-400/10 transition flex items-center gap-1.5">
          <i data-lucide="crown" class="w-3.5 h-3.5"></i> Suscripción
        </button>
        <button onclick="showToast('Telemetría Admin: Núcleo Galáctico y Feeds RSS operativos', 'info')" class="px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white transition">Admin</button>`,
    `<button type="button" data-nav="suscripcion" class="px-3.5 py-1.5 rounded-full text-xs font-medium text-amber-300 hover:bg-amber-400/10 transition flex items-center gap-1.5">
          <i data-lucide="crown" class="w-3.5 h-3.5"></i> Suscripción
        </button>
        <button type="button" id="nav-admin" data-nav="admin" class="px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white transition">Admin</button>`
);

html = html.replace(
    `<div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/35 shadow-[0_0_20px_-4px_rgba(251,191,36,0.4)] text-xs">
          <span class="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
          <span class="text-slate-300 font-medium">Acceso: <strong class="text-white">admin</strong> <span class="text-amber-300 font-mono text-[11px]">(admin - VIP)</span></span>
        </div>`,
    `<button type="button" id="user-access-btn" class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/15 text-xs text-slate-300">
          <span class="w-2 h-2 rounded-full bg-sky-400"></span>
          <span id="session-label">Acceso: Invitado</span>
        </button>`
);

html = html.replace(
    `<button onclick="toggleMobileMenu(); openCategoryModal('Herramientas Exclusivas VIP')" class="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-amber-300 hover:bg-amber-500/10">★ Herramientas Exclusivas VIP</button>`,
    `<button type="button" data-nav="suscripcion" onclick="toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-amber-300 hover:bg-amber-500/10">Suscripción VIP</button>
      <button type="button" id="nav-admin-mobile" data-nav="admin" onclick="toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-sky-500/10">Admin</button>`
);

html = html.replace(
    `<p class="text-[11px] text-slate-400 mt-2.5 flex items-center gap-1.5">
              <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-400"></i>
              Incluye acceso inmediato a nuestra guía de prompts galácticos.
            </p>`,
    `<p class="text-[11px] text-slate-400 mt-2.5 flex items-center gap-1.5">
              <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-400"></i>
              Incluye acceso inmediato a nuestra guía de prompts galácticos.
            </p>
            <button type="button" id="open-forum-btn" class="mt-3 text-xs text-sky-300 hover:underline">Entrar al foro de la comunidad</button>`
);

html = html.replace(
    '<div class="font-display text-2xl font-bold text-white">18</div>',
    '<div class="font-display text-2xl font-bold text-white" id="stat-modules">18</div>'
);
html = html.replace(
    '<div class="font-display text-2xl font-bold text-sky-300">+145</div>',
    '<div class="font-display text-2xl font-bold text-sky-300" id="stat-tools">—</div>'
);

const modalStart = current.indexOf('    <!-- Modal próximamente -->');
const modalEnd = current.indexOf('    <script src="script.js"></script>');
if (modalStart < 0 || modalEnd < 0) throw new Error('No se encontraron los modales actuales');
const modals = current.slice(modalStart, modalEnd);

const panels = `
  <div id="app-panels" class="app-panels hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
    <section class="tools-panel" id="tools-panel">
      <div class="tools-panel-header">
        <div>
          <h2 class="tools-panel-title">Herramientas</h2>
          <p class="tools-panel-category" id="tools-panel-category">Categoría activa</p>
        </div>
        <div class="tools-panel-actions">
          <button class="tool-btn tool-btn-add hidden" id="tools-add-btn" type="button">+ Agregar</button>
          <button class="tools-back-btn" id="tools-back" type="button">Volver</button>
        </div>
      </div>
      <div class="tools-table-wrapper">
        <table class="tools-table">
          <thead>
            <tr>
              <th>Nombre</th><th>Descripción</th><th>URL</th><th>Video</th><th>Fecha</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody id="tools-tbody"></tbody>
        </table>
      </div>
    </section>

    <section class="community-panel" id="community-panel">
      <div class="tools-panel-header">
        <div>
          <h2 class="tools-panel-title">Comunidad</h2>
          <p class="tools-panel-category">Foro abierto para comentarios.</p>
        </div>
        <div class="tools-panel-actions">
          <button class="tools-back-btn" id="community-back" type="button">Volver</button>
        </div>
      </div>
      <div class="forum-card">
        <form id="forum-form" class="forum-form">
          <textarea id="forum-input" rows="3" placeholder="Comparte una recomendación, duda o aporte..." required></textarea>
          <div class="forum-form-actions">
            <button type="submit" class="modal-close">Publicar</button>
          </div>
        </form>
        <div id="forum-list" class="forum-list"></div>
      </div>
    </section>

    <section class="community-panel" id="admin-panel">
      <div class="tools-panel-header">
        <div>
          <h2 class="tools-panel-title">Administración</h2>
          <p class="tools-panel-category">Usuarios, categorías y seguridad.</p>
        </div>
        <div class="tools-panel-actions">
          <button class="tools-back-btn" id="admin-back" type="button">Volver</button>
        </div>
      </div>
      <div class="admin-layout">
        <div class="forum-card">
          <h3 class="admin-subtitle">Usuarios registrados</h3>
          <div class="tools-table-wrapper">
            <table class="tools-table admin-users-table">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Plan</th><th>VIP</th><th>Registro</th></tr></thead>
              <tbody id="admin-users-tbody"></tbody>
            </table>
          </div>
        </div>
        <div class="forum-card">
          <h3 class="admin-subtitle">Seguridad del administrador</h3>
          <form id="admin-account-form" class="tool-form">
            <label class="tool-form-label">Contraseña actual<input id="admin-current-password" type="password" required autocomplete="current-password" /></label>
            <label class="tool-form-label">Nuevo usuario (opcional)<input id="admin-new-username" type="text" autocomplete="username" /></label>
            <label class="tool-form-label">Nueva contraseña (opcional)<input id="admin-new-password" type="password" autocomplete="new-password" /></label>
            <label class="tool-form-label">Repetir nueva contraseña<input id="admin-new-password2" type="password" autocomplete="new-password" /></label>
            <p class="auth-error hidden" id="admin-account-error"></p>
            <div class="tool-form-actions"><button type="submit" class="modal-close">Guardar cambios</button></div>
          </form>
        </div>
        <div class="forum-card">
          <h3 class="admin-subtitle">Gestión de categorías</h3>
          <div class="tools-table-wrapper">
            <table class="tools-table">
              <thead><tr><th>Categoría</th><th>Acceso</th><th>Herramientas</th><th>Acciones</th></tr></thead>
              <tbody id="admin-categories-tbody"></tbody>
            </table>
          </div>
          <form id="admin-category-create-form" class="tool-form" style="margin-top:1rem;">
            <label class="tool-form-label">Nueva categoría<input id="admin-category-new-name" type="text" required /></label>
            <div class="tool-form-actions"><button type="submit" class="modal-close">Crear categoría</button></div>
          </form>
        </div>
      </div>
    </section>
  </div>
`;

html = html.replace('  <!-- ================= FOOTER CÓSMICO ================= -->', `${panels}\n  <!-- ================= FOOTER CÓSMICO ================= -->`);

html += `${modals}\n  <script src="cosmic.js"></script>\n  <script src="script.js"></script>\n</body>\n</html>\n`;

const checks = {
    news: html.includes('id="newsBentoGrid"'),
    cats: html.includes('id="categoriesGrid"'),
    auth: html.includes('id="auth-form"'),
    body: html.includes('</body>'),
    panels: html.includes('id="tools-panel"')
};
if (!checks.news || !checks.cats || !checks.auth) {
    console.log(checks);
    throw new Error('La página generada no tiene las piezas esperadas');
}

fs.writeFileSync('C:/Users/jojet/OneDrive/Desktop/you-space2/index.html', html);
console.log('index.html escrito', html.length);
