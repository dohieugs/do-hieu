(function () {
  'use strict';

  const DATA = window.SITE_DATA;
  if (!DATA) return;

  const { brand, portraits, articles } = DATA;
  let currentHeroIndex = 0;
  let currentLightboxIndex = 0;
  let toastTimer = null;

  /* --------------------------------------------------------------------------
     Utilities: Toast & Clipboard
     -------------------------------------------------------------------------- */
  function showToast(message) {
    const toast = document.getElementById('toastBanner');
    const text = document.getElementById('toastMessage');
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  /* --------------------------------------------------------------------------
     1. Light / Dark Mode Toggle (with localStorage persistence)
     -------------------------------------------------------------------------- */
  const THEME_KEY = 'dohieu_theme';

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    const mobileBtn = document.getElementById('mobileThemeToggleBtn');
    const isDark = theme === 'dark';
    const icon = isDark ? '☀️' : '🌙';
    const label = isDark ? 'Chuyển sang Chế độ Sáng' : 'Chuyển sang Chế độ Tối';

    if (btn) {
      btn.textContent = icon;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
    if (mobileBtn) {
      mobileBtn.textContent = isDark ? '☀️ Chế độ Sáng' : '🌙 Chế độ Tối';
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (e) {}
    const initial = saved === 'dark' || saved === 'light' ? saved : 'light';
    applyTheme(initial);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    showToast(next === 'dark' ? 'Đã bật Chế độ Tối dịu mắt' : 'Đã bật Chế độ Sáng ấm áp');
  }

  /* --------------------------------------------------------------------------
     2. Hero 5-Portrait Switcher
     -------------------------------------------------------------------------- */
  function setHeroPortrait(index) {
    const item = portraits[index];
    if (!item) return;
    currentHeroIndex = index;

    const mainImg = document.getElementById('heroMainImage');
    const titleEl = document.getElementById('heroImageTitle');
    const descEl = document.getElementById('heroImageDesc');
    const counterEl = document.getElementById('heroThumbCounter');

    if (mainImg) {
      mainImg.classList.add('is-fading');
      setTimeout(() => {
        mainImg.src = item.src;
        mainImg.alt = item.title + ' — ' + brand.name;
        mainImg.classList.remove('is-fading');
      }, 120);
    }
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;
    if (counterEl) counterEl.textContent = `${index + 1} / ${portraits.length}`;

    document.querySelectorAll('.thumb-btn').forEach((btn, idx) => {
      btn.classList.toggle('active', idx === index);
      btn.setAttribute('aria-pressed', String(idx === index));
    });
  }

  function initHeroThumbs() {
    const row = document.getElementById('heroThumbRow');
    if (!row) return;
    row.innerHTML = portraits
      .map(
        (p, idx) => `
      <button type="button" class="thumb-btn ${idx === 0 ? 'active' : ''}" data-hero-idx="${idx}" aria-label="Xem ảnh ${idx + 1}: ${p.title}" aria-pressed="${idx === 0}">
        <img src="${p.src}" alt="${p.title}" loading="lazy" />
      </button>
    `
      )
      .join('');

    row.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setHeroPortrait(Number(btn.getAttribute('data-hero-idx')));
      });
    });

    setHeroPortrait(0);
  }

  /* --------------------------------------------------------------------------
     3. Articles Grid & Clean Reader Modal
     -------------------------------------------------------------------------- */
  function initArticles() {
    const grid = document.getElementById('articlesGrid');
    if (!grid) return;

    grid.innerHTML = articles
      .map(
        (art) => `
      <article class="article-card">
        <div>
          <div class="article-meta">
            <span class="article-cat">${art.category}</span>
            <span>${art.date} · ${art.readTime}</span>
          </div>
          <h4 class="article-title">${art.title}</h4>
          <p class="article-excerpt">${art.excerpt}</p>
        </div>
        <button type="button" class="article-read-btn" data-article-id="${art.id}">
          Đọc bài viết →
        </button>
      </article>
    `
      )
      .join('');

    grid.querySelectorAll('.article-read-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openReaderModal(btn.getAttribute('data-article-id'));
      });
    });
  }

  function openReaderModal(articleId) {
    const art = articles.find((a) => a.id === articleId);
    const modal = document.getElementById('readerModal');
    if (!art || !modal) return;

    document.getElementById('readerCategory').textContent = art.category;
    document.getElementById('readerMetaInfo').textContent = `${art.date} · ${art.readTime} · Tác giả: ${brand.name}`;
    document.getElementById('readerTitle').textContent = art.title;
    document.getElementById('readerBody').innerHTML =
      art.content.map((para) => `<p>${para}</p>`).join('') +
      (art.quote ? `<blockquote class="reader-quote">“${art.quote}” — ${brand.name}</blockquote>` : '');

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  /* --------------------------------------------------------------------------
     4. Gallery Grid, Category Filters & Lightbox
     -------------------------------------------------------------------------- */
  function renderGallery(filterKey) {
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;
    const list = filterKey === 'all' ? portraits : portraits.filter((p) => p.category === filterKey);

    grid.innerHTML = list
      .map((item) => {
        const idx = portraits.findIndex((p) => p.id === item.id);
        return `
        <article class="gallery-card">
          <div>
            <div class="gallery-media" data-lightbox-idx="${idx}" role="button" tabindex="0" aria-label="Phóng to ảnh: ${item.title}">
              <img src="${item.src}" alt="${item.title} — ${brand.name}" loading="lazy" />
              <span class="gallery-badge">${item.categoryLabel}</span>
            </div>
            <div class="gallery-body">
              <h3>${item.title}</h3>
              <p>${item.desc}</p>
            </div>
          </div>
          <div class="gallery-foot">
            <span>${brand.name} · ${brand.location}</span>
            <button type="button" class="zoom-btn" data-lightbox-idx="${idx}">🔍 Phóng to</button>
          </div>
        </article>
      `;
      })
      .join('');

    grid.querySelectorAll('[data-lightbox-idx]').forEach((el) => {
      el.addEventListener('click', () => openLightbox(Number(el.getAttribute('data-lightbox-idx'))));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(Number(el.getAttribute('data-lightbox-idx')));
        }
      });
    });
  }

  function openLightbox(index) {
    currentLightboxIndex = index;
    updateLightbox();
    const modal = document.getElementById('lightboxModal');
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function updateLightbox() {
    const item = portraits[currentLightboxIndex];
    if (!item) return;
    document.getElementById('lightboxImg').src = item.src;
    document.getElementById('lightboxImg').alt = item.title;
    document.getElementById('lightboxTitle').textContent = item.title;
    document.getElementById('lightboxCategory').textContent = `${item.categoryLabel} (${currentLightboxIndex + 1}/${portraits.length})`;
    document.getElementById('lightboxDesc').textContent = item.desc;
  }

  /* --------------------------------------------------------------------------
     5. Digital vCard (.vcf Download) & Copy Actions
     -------------------------------------------------------------------------- */
  function downloadVcf() {
    const vcfLines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${brand.name}`,
      'N:Đỗ;Hiếu;;;',
      `ORG:${brand.organization} - ${brand.location}`,
      `TITLE:${brand.role}`,
      `TEL;TYPE=CELL,VOICE:${brand.phoneRaw}`,
      `URL:${brand.websiteUrl}`,
      `ADR;TYPE=WORK:;;Chuyên Mỹ;Hà Nội;;Vietnam`,
      `NOTE:Đỗ Hiếu - Chuyên gia Tư vấn Bảo hiểm Nhân thọ tại Tập đoàn Bảo Việt (Chuyên Mỹ, Hà Nội). Zalo: ${brand.phoneDisplay} | YouTube HIEU DO: ${brand.youtubeUrl} | Facebook: ${brand.facebookUrl} | TikTok: ${brand.tiktokUrl}`,
      'END:VCARD'
    ].join('\r\n');

    const blob = new Blob([vcfLines], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Do_Hieu_0986177204.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Đã tải danh thiếp Do_Hieu_0986177204.vcf về thiết bị!');
  }

  async function copyWebsiteUrl() {
    const ok = await copyText(brand.websiteUrl);
    if (ok) {
      showToast('Đã sao chép link website: ' + brand.websiteUrl);
    }
  }

  async function copyPhoneNumber(btnTextEl) {
    const ok = await copyText(brand.phoneRaw);
    if (ok) {
      showToast('Đã sao chép SĐT & Zalo Đỗ Hiếu: ' + brand.phoneDisplay);
      if (btnTextEl) {
        const original = btnTextEl.textContent;
        btnTextEl.textContent = '✓ Đã chép: ' + brand.phoneDisplay;
        setTimeout(() => {
          btnTextEl.textContent = original;
        }, 2600);
      }
    }
  }

  /* --------------------------------------------------------------------------
     6. Quick Zalo Message Composer
     -------------------------------------------------------------------------- */
  function buildZaloMessage() {
    const name = (document.getElementById('visitorName')?.value || '').trim() || 'Một người bạn ghé thăm website';
    const phone = (document.getElementById('visitorPhone')?.value || '').trim();
    const topic = document.getElementById('visitorTopic')?.value || 'Kết nối và trò chuyện cùng Đỗ Hiếu';
    const note = (document.getElementById('visitorNote')?.value || '').trim();

    const lines = [
      'Chào anh Đỗ Hiếu!',
      `Mình là: ${name}${phone ? ' (SĐT/Zalo: ' + phone + ')' : ''}.`,
      `Mình vừa ghé thăm website của anh và muốn kết nối về chủ đề: ${topic}.`
    ];
    if (note) {
      lines.push(`Nội dung chia sẻ thêm: "${note}"`);
    }
    lines.push('Chúc anh luôn Thân khỏe – Tâm an – Trí sáng!');
    return lines.join('\n');
  }

  async function handleComposer(openZalo) {
    const msg = buildZaloMessage();
    const box = document.getElementById('generatedMessageBox');
    const preview = document.getElementById('generatedMessagePreview');
    const smsLink = document.getElementById('smsFallbackLink');

    if (preview) preview.textContent = msg;
    if (smsLink) smsLink.href = `sms:${brand.phoneRaw}?body=${encodeURIComponent(msg)}`;
    if (box) box.classList.add('visible');

    await copyText(msg);
    showToast('Đã sao chép lời nhắn sẵn sàng dán gửi qua Zalo!');

    if (openZalo) {
      window.open(brand.zaloUrl, '_blank', 'noopener,noreferrer');
    }
  }

  /* --------------------------------------------------------------------------
     7. Bind All Events & Initialize
     -------------------------------------------------------------------------- */
  function init() {
    initTheme();
    initHeroThumbs();
    initArticles();
    renderGallery('all');

    // Theme toggles
    document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);
    document.getElementById('mobileThemeToggleBtn')?.addEventListener('click', toggleTheme);

    // Mobile Drawer
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    mobileMenuBtn?.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });
    mobileDrawer?.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        mobileMenuBtn?.setAttribute('aria-expanded', 'false');
      });
    });

    // Copy Phone
    document.getElementById('copyPhoneHeroBtn')?.addEventListener('click', () => {
      copyPhoneNumber(document.getElementById('copyPhoneHeroLabel'));
    });

    // Gallery Filters
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderGallery(btn.getAttribute('data-filter'));
      });
    });

    // Lightbox Nav
    document.getElementById('prevLightboxBtn')?.addEventListener('click', () => {
      currentLightboxIndex = (currentLightboxIndex - 1 + portraits.length) % portraits.length;
      updateLightbox();
    });
    document.getElementById('nextLightboxBtn')?.addEventListener('click', () => {
      currentLightboxIndex = (currentLightboxIndex + 1) % portraits.length;
      updateLightbox();
    });

    // vCard Modal triggers
    const openVcard = () => {
      document.getElementById('vcardModal')?.classList.add('open');
      document.body.style.overflow = 'hidden';
      mobileDrawer?.classList.remove('open');
    };
    document.querySelectorAll('[data-open-vcard]').forEach((btn) => btn.addEventListener('click', openVcard));

    // vCard Download & Copy Website Link (both inline card and modal)
    document.querySelectorAll('[data-download-vcf]').forEach((btn) => btn.addEventListener('click', downloadVcf));
    document.querySelectorAll('[data-copy-website]').forEach((btn) => btn.addEventListener('click', copyWebsiteUrl));

    // Composer form
    document.getElementById('quickMessageForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      handleComposer(true);
    });
    document.getElementById('previewMsgBtn')?.addEventListener('click', () => handleComposer(false));

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    });

    // Keyboard shortcuts for modals & lightbox
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
      }
      const lbOpen = document.getElementById('lightboxModal')?.classList.contains('open');
      if (lbOpen && e.key === 'ArrowLeft') {
        currentLightboxIndex = (currentLightboxIndex - 1 + portraits.length) % portraits.length;
        updateLightbox();
      } else if (lbOpen && e.key === 'ArrowRight') {
        currentLightboxIndex = (currentLightboxIndex + 1) % portraits.length;
        updateLightbox();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
