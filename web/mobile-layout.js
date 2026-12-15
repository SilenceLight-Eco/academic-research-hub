// Reuse the existing navigation and account controls, including their save handlers.
(function () {
  'use strict';
  const compact = window.matchMedia('(max-width: 900px)');
  const bar = document.querySelector('.app > .main > .topbar');
  const sidebar = document.querySelector('.app > .sidebar');
  const tools = bar.querySelector('.topbar-right');
  const search = document.getElementById('cmdkOpen');
  const sheet = document.getElementById('mobileSheet');
  const menu = document.getElementById('mobileModules');
  const settings = document.getElementById('mobileSettings');
  const status = document.getElementById('globalSaveState');
  const accountMenu = document.getElementById('accountMenu');
  if (!sheet.showModal) return;

  function close() {
    if (sheet.open) sheet.close();
    menu.setAttribute('aria-expanded', 'false');
    settings.setAttribute('aria-expanded', 'false');
    accountMenu.hidden = true;
  }

  function show(modules) {
    const trigger = modules ? menu : settings;
    sheet.querySelector('h2').textContent = modules ? '全部模块' : '账号与设置';
    sheet.dataset.view = modules ? 'modules' : 'settings';
    trigger.setAttribute('aria-expanded', 'true');
    sheet.showModal();
    sheet.scrollTop = 0;
    if (modules) {
      const active = sidebar.querySelector('.nav-item.active');
      if (active) active.focus();
    }
  }

  menu.addEventListener('click', () => show(true));
  settings.addEventListener('click', () => show(false));
  sheet.addEventListener('cancel', close);
  sheet.addEventListener('click', event => {
    if (event.target === sheet || event.target.closest('.mobile-close, .nav-item, #backupOpen, #changePasswordButton, #logoutButton') ||
        !document.getElementById('authModal').hidden) {
      close();
      if (!document.getElementById('authModal').hidden) document.getElementById('authEmail').focus();
      if (!document.getElementById('passwordModal').hidden) document.getElementById('currentPassword').focus();
    }
  });
  function updateIndicator() {
    settings.dataset.state = status.dataset.state;
    settings.setAttribute('aria-label', '账号与设置，' + status.textContent);
  }
  new MutationObserver(updateIndicator).observe(status, { subtree: true, childList: true, attributes: true });
  updateIndicator();

  function arrange() {
    close();
    document.documentElement.classList.toggle('compact-workbench', compact.matches);
    if (compact.matches) {
      bar.insertBefore(search, settings);
      sheet.querySelector('.mobile-sheet-body').append(sidebar, tools);
    } else if (sheet.contains(sidebar)) {
      bar.parentNode.before(sidebar);
      bar.append(tools);
      tools.insertBefore(search, document.getElementById('accountButton'));
    }
  }
  compact.addListener(arrange);
  arrange();
})();
