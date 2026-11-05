/**
 * Tremba YouTube Preview Extension - Content Script v1.5.0
 */

(function () {
  'use strict';

  console.log(
    '%c[Trembify v1.5.0] Активовано!',
    'background: #cc0000; color: #ffffff; padding: 2px 6px; border-radius: 3px; font-weight: bold;'
  );

  // Підтримуємо 9 фотографій Тремби
  const TOTAL_IMAGES = 9;
  const HEAD_IMAGES = Array.from({ length: TOTAL_IMAGES }, (_, i) =>
    chrome.runtime.getURL(`images/${i + 1}.png`)
  );

  let settings = {
    enabled: true,
    scale: 100, // 50 - 100 %
    activeImages: [1, 2, 3, 4, 5, 6, 7, 8, 9] // Список увімкнених номерів фото
  };

  // 32-бітний хеш FNV-1a для рівномірного та збалансованого розподілу
  function hashString(str) {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  let lastPickedNumber = -1;

  function pickImage(identifier) {
    const pool = (Array.isArray(settings.activeImages) && settings.activeImages.length > 0)
      ? settings.activeImages
      : Array.from({ length: TOTAL_IMAGES }, (_, i) => i + 1);

    // Якщо активно тільки одне фото
    if (pool.length === 1) {
      lastPickedNumber = pool[0];
      return HEAD_IMAGES[pool[0] - 1] || HEAD_IMAGES[0];
    }

    let chosenNumber;

    if (identifier && identifier.length > 0) {
      const h = hashString(identifier);
      const poolIndex = h % pool.length;
      chosenNumber = pool[poolIndex];
    } else {
      const randIndex = Math.floor(Math.random() * pool.length);
      chosenNumber = pool[randIndex];
    }

    // Захист від повторів підряд: якщо у сусіднього відео в стрічці випало таке саме фото,
    // беремо наступне доступне фото з пулу, щоб уникнути однакових картинок в рядку
    if (pool.length > 1 && chosenNumber === lastPickedNumber) {
      const curIdx = pool.indexOf(chosenNumber);
      const nextIdx = (curIdx + 1) % pool.length;
      chosenNumber = pool[nextIdx];
    }

    lastPickedNumber = chosenNumber;
    return HEAD_IMAGES[chosenNumber - 1] || HEAD_IMAGES[0];
  }

  // Знаходимо найближчий якір (працює і для нових view-model елементів)
  function findNearestAnchor(el) {
    // 1. Шукаємо серед батьків
    let anchor = el.closest('a');
    if (anchor) return anchor;

    // 2. Шукаємо всередині
    anchor = el.querySelector('a');
    if (anchor) return anchor;

    // 3. Для view-model елементів шукаємо вище через рендерер
    const renderer = el.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
      'ytd-grid-video-renderer, ytd-playlist-panel-video-renderer, ' +
      'ytd-rich-grid-media, yt-lockup-view-model'
    );
    if (renderer) {
      anchor = renderer.querySelector('a#thumbnail, a[href*="v="], a[href*="/watch"], a[href*="/live/"]');
      if (anchor) return anchor;
    }

    return null;
  }

  // Перевірка на фільми, ігри та вертикальні постери/банери
  function isMovieOrGame(el) {
    // 1. Специфічні рендерери та контейнери фільмів та ігор
    const movieOrGameSelector = [
      'ytd-movie-renderer',
      'ytd-grid-movie-renderer',
      'ytd-compact-movie-renderer',
      'ytd-rich-movie-renderer',
      'ytd-movie-offer-module-renderer',
      'yt-movie-offer-view-model',
      'ytd-game-card-renderer',
      'ytd-grid-game-renderer',
      'ytd-game-details-renderer',
      'yt-game-details-view-model',
      'ytd-vertical-watch-card-renderer',
      '[is-movie]',
      '[is-game]'
    ].join(', ');

    if (el.closest(movieOrGameSelector)) return true;

    // 2. Класи співвідношення сторін для вертикальних постерів (фільми 2:3, ігри 3:4 тощо)
    const cardOrModel = el.closest('yt-thumbnail-view-model, ytd-thumbnail') || el;
    const classNames = ((cardOrModel.className || '') + ' ' + (el.className || '')).toLowerCase();
    if (/aspectratio(2by3|3by4|portrait|poster)/i.test(classNames)) {
      return true;
    }

    // 3. Посилання на фільми, шоу чи ігри
    const anchor = findNearestAnchor(el);
    const href = (anchor && anchor.getAttribute('href')) || '';
    if (href.includes('/movie/') || href.includes('/show/') || href.includes('/gaming/')) {
      return true;
    }

    // 4. Метадані картки (наявність блоків купівлі/прокату фільмів)
    const card = el.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
      'ytd-grid-video-renderer, ytd-rich-grid-media, yt-lockup-view-model'
    );
    if (card) {
      if (card.querySelector('[aria-label*="Купити"], [aria-label*="напрокат"], [aria-label*="Buy"], [aria-label*="Rent"], ytd-badge-supported-renderer[badge-style*="MOVIE"]')) {
        return true;
      }
    }

    // 5. Геометрична перевірка: постери фільмів мають висоту більше ширини (висота > ширина * 1.15)
    const rect = cardOrModel.getBoundingClientRect();
    if (rect.width > 50 && rect.height > 50 && rect.height > rect.width * 1.15) {
      return true;
    }

    return false;
  }

  // Перевірка на Shorts
  function isShorts(el) {
    if (window.location.pathname.startsWith('/shorts')) return true;

    const anchor = findNearestAnchor(el);
    const href = (anchor && anchor.getAttribute('href')) || '';
    if (href.includes('/shorts/')) return true;

    return el.closest('ytd-reel-item-renderer, ytd-reel-shelf-renderer, ytd-reel-video-renderer, ytd-shorts, [is-shorts], ytm-shorts-lockup-view-model, yt-shorts-lockup-view-model') !== null;
  }

  // Перевірка на списки відтворення (плейлисти)
  function isPlaylist(el) {
    const playlistSelectors = [
      'ytd-playlist-renderer',
      'ytd-grid-playlist-renderer',
      'ytd-compact-playlist-renderer',
      'ytd-rich-grid-playlist-renderer',
      'ytd-playlist-panel-renderer',
      'ytd-playlist-thumbnail',
      'yt-collections-stack',
      '[is-playlist]'
    ].join(', ');

    if (el.closest(playlistSelectors)) return true;

    const card = el.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
      'ytd-grid-video-renderer, yt-lockup-view-model, ytd-rich-grid-media, ytd-thumbnail'
    );

    if (card) {
      if (card.querySelector(playlistSelectors)) return true;

      // Посилання на плейлист (список відтворення)
      if (card.querySelector('a[href*="/playlist?list="], a[href*="view_as_playlist"]')) {
        return true;
      }

      // Текстові мітки списку відтворення
      const cardText = (card.textContent || '').toLowerCase();
      if ((cardText.includes('список відтворення') || cardText.includes('список воспроизведения') || cardText.includes('playlist')) &&
          card.querySelector('a[href*="list="]')) {
        return true;
      }
    }

    const anchor = findNearestAnchor(el);
    const href = (anchor && anchor.getAttribute('href')) || '';
    if (href.includes('/playlist?list=') || href.includes('view_as_playlist')) {
      return true;
    }

    return false;
  }

  // Застосування масштабу (завжди зліва знизу, 50-100%)
  function applyTransform(overlay) {
    const rawScale = typeof settings.scale === 'number' ? settings.scale : 100;
    const scaleFactor = Math.min(100, Math.max(50, rawScale)) / 100;
    overlay.style.transform = `scale(${scaleFactor})`;
  }

  function getVideoIdentifier(el) {
    // 1. Шукаємо посилання в батьках або всередині
    const anchor = findNearestAnchor(el);
    if (anchor && anchor.getAttribute('href')) {
      const href = anchor.getAttribute('href');
      const vMatch = href.match(/[?&]v=([^&]+)/);
      if (vMatch) return vMatch[1];
      const liveMatch = href.match(/\/live\/([^/?]+)/);
      if (liveMatch) return liveMatch[1];
      if (href.length > 5) return href;
    }

    // 2. Шукаємо через картку відео
    const card = el.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
      'ytd-grid-video-renderer, yt-lockup-view-model, ytd-rich-grid-media, ytd-thumbnail'
    );
    if (card) {
      // Назва відео — завжди унікальна для кожного відео!
      const titleEl = card.querySelector('#video-title, [class*="title"], h3');
      if (titleEl && titleEl.textContent && titleEl.textContent.trim()) {
        return titleEl.textContent.trim();
      }

      // Будь-яке посилання на відео всередині картки
      const anyAnchor = card.querySelector('a[href*="v="], a[href*="/watch"], a[href*="/live/"]');
      if (anyAnchor && anyAnchor.getAttribute('href')) {
        return anyAnchor.getAttribute('href');
      }
    }

    // 3. Fallback: витягаємо ID з URL картинки
    const img = el.querySelector('img');
    if (img && img.src) {
      const viMatch = img.src.match(/\/vi(?:_webp)?\/([a-zA-Z0-9_-]+)/);
      if (viMatch) return viMatch[1];
      if (img.src.length > 10) return img.src;
    }

    // 4. Якщо нічого немає — генеруємо унікальний ID для елемента (щоб не повертати однаковий 0)
    if (!el.dataset.trembaGeneratedId) {
      el.dataset.trembaGeneratedId = 'v_' + Math.random().toString(36).slice(2, 10);
    }
    return el.dataset.trembaGeneratedId;
  }

  /**
   * Визначаємо правильний контейнер для оверлею.
   */
  function resolveOverlayTarget(matchedEl) {
    // 1. Новий layout (Home feed тощо): yt-thumbnail-view-model
    const viewModel = matchedEl.closest('yt-thumbnail-view-model');
    if (viewModel) return viewModel;

    // 2. Пошук (Search) та стандартний layout: саме a#thumbnail (посилання з розмірами 16:9)
    // Ніколи не повертаємо сам ytd-thumbnail, щоб не ламати flex-розмітку пошуку
    const thumbAnchor = matchedEl.closest('a#thumbnail, a.ytd-thumbnail');
    if (thumbAnchor) return thumbAnchor;

    const innerAnchor = matchedEl.querySelector ? matchedEl.querySelector('a#thumbnail, a') : null;
    if (innerAnchor) return innerAnchor;

    return matchedEl;
  }

  function processThumbnailContainer(matchedEl) {
    if (!settings.enabled) return;

    // 1. Повне ігнорування Shorts, фільмів, банерів ігор та плейлистів
    if (isShorts(matchedEl) || isMovieOrGame(matchedEl) || isPlaylist(matchedEl)) {
      const existing = matchedEl.querySelector('.tremba-head-overlay');
      if (existing) existing.remove();
      return;
    }

    const container = resolveOverlayTarget(matchedEl);

    // Додаткова перевірка контейнера
    if (isShorts(container) || isMovieOrGame(container) || isPlaylist(container)) {
      const existing = container.querySelector('.tremba-head-overlay');
      if (existing) existing.remove();
      return;
    }

    const id = getVideoIdentifier(container);
    const card = container.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
      'ytd-grid-video-renderer, yt-lockup-view-model, ytd-rich-grid-media, ytd-thumbnail'
    ) || container;

    // Прив'язуємо події наведення безпосередньо до картки
    if (!card.dataset.trembaBound) {
      card.dataset.trembaBound = 'true';

      const hideHead = () => {
        card.dataset.trembaHovered = 'true';
        const ov = card.querySelector('.tremba-head-overlay');
        if (ov) ov.classList.add('tremba-hover-hidden');
      };

      const showHead = () => {
        card.dataset.trembaHovered = 'false';
        const ov = card.querySelector('.tremba-head-overlay');
        if (!ov) return;

        // Повертаємо тільки якщо плеєр закінчив роботу
        if (!card.querySelector('#inline-preview-player, ytd-video-preview, .ytp-inline-preview-ui')) {
          ov.classList.remove('tremba-hover-hidden');
        } else {
          setTimeout(() => {
            if (card.dataset.trembaHovered !== 'true') {
              ov.classList.remove('tremba-hover-hidden');
            }
          }, 350);
        }
      };

      card.addEventListener('mouseenter', hideHead, { passive: true });
      card.addEventListener('mouseleave', showHead, { passive: true });
    }

    // Видаляємо старі оверлеї, що могли випадково залишитися у внутрішніх дрібних тегах (yt-image тощо)
    const subOverlays = container.querySelectorAll('yt-image > .tremba-head-overlay, yt-img-shadow > .tremba-head-overlay');
    subOverlays.forEach(oldOv => oldOv.remove());

    let overlay = container.querySelector(':scope > .tremba-head-overlay');
    const activeKey = Array.isArray(settings.activeImages) ? settings.activeImages.join(',') : 'all';

    if (overlay) {
      if (container.dataset.trembaId !== id || container.dataset.trembaActive !== activeKey) {
        overlay.src = pickImage(id);
        container.dataset.trembaId = id;
        container.dataset.trembaActive = activeKey;
      }
      applyTransform(overlay);

      // Якщо картка під курсором або переглядається — ховаємо
      if (card.dataset.trembaHovered === 'true' || card.matches(':hover') || card.querySelector('#inline-preview-player, ytd-video-preview, .ytp-inline-preview-ui')) {
        overlay.classList.add('tremba-hover-hidden');
      }
      return;
    }

    container.dataset.trembaId = id;
    container.dataset.trembaActive = activeKey;

    // Гарантуємо позиціонування для оверлею
    const computed = window.getComputedStyle(container);
    if (computed.position === 'static') {
      container.style.position = 'relative';
    }

    // Створюємо та додаємо оверлей
    overlay = document.createElement('img');
    overlay.className = 'tremba-head-overlay';
    overlay.src = pickImage(id);
    overlay.alt = '';
    applyTransform(overlay);

    // Якщо картка вже під курсором — відразу ховаємо
    if (card.dataset.trembaHovered === 'true' || card.matches(':hover') || card.querySelector('#inline-preview-player, ytd-video-preview, .ytp-inline-preview-ui')) {
      overlay.classList.add('tremba-hover-hidden');
    }

    container.appendChild(overlay);
  }

  function updateAllThumbnails() {
    if (!settings.enabled) {
      document.body.classList.add('tremba-disabled');
      return;
    }
    document.body.classList.remove('tremba-disabled');

    // Селектори для пошуку thumbnail-контейнерів (старий + новий YouTube layout)
    const selectors = [
      // Стандартний layout (у тому числі результати пошуку)
      'ytd-thumbnail a#thumbnail',
      'ytd-grid-video-renderer a#thumbnail',
      // Новий layout (view-model)
      'yt-thumbnail-view-model',
      // Videowall (кінець відео)
      '.ytp-videowall-still-image'
    ];

    const containers = document.querySelectorAll(selectors.join(', '));
    for (let i = 0; i < containers.length; i++) {
      processThumbnailContainer(containers[i]);
    }
  }

  // Завантаження налаштувань
  function loadSettings() {
    try {
      const storage = chrome.storage.sync || chrome.storage.local;
      if (storage) {
        storage.get({ enabled: true, scale: 100, activeImages: null, mode: null }, (items) => {
          if (items) {
            settings.enabled = items.enabled !== false;
            const rawScale = typeof items.scale === 'number' ? items.scale : 100;
            settings.scale = Math.min(100, Math.max(50, rawScale));
            if (Array.isArray(items.activeImages) && items.activeImages.length > 0) {
              settings.activeImages = items.activeImages;
            } else if (items.mode && items.mode !== 'random' && items.mode !== 'hash') {
              const singleId = parseInt(items.mode, 10);
              settings.activeImages = (!isNaN(singleId) && singleId >= 1 && singleId <= 9) ? [singleId] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
            } else {
              settings.activeImages = [1, 2, 3, 4, 5, 6, 7, 8, 9];
            }
          }
          updateAllThumbnails();
        });
      }
    } catch (e) {
      updateAllThumbnails();
    }
  }

  // Реагування на зміни налаштувань
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      for (const [key, change] of Object.entries(changes)) {
        settings[key] = change.newValue;
      }
      const overlays = document.querySelectorAll('.tremba-head-overlay');
      overlays.forEach(overlay => {
        const parent = overlay.parentElement;
        if (parent) {
          parent.removeAttribute('data-tremba-id');
          parent.removeAttribute('data-tremba-mode');
        }
      });
      updateAllThumbnails();
    });
  }

  // Запуск
  loadSettings();
  updateAllThumbnails();

  // Оптимізоване планування через requestAnimationFrame
  let rafScheduled = false;
  function scheduleUpdate() {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      updateAllThumbnails();
    });
  }

  // Безпечний MutationObserver: ігнорує додавання власних оверлеїв
  const observer = new MutationObserver((mutations) => {
    let hasRelevantNodes = false;
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        const node = added[j];
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('tremba-head-overlay')) {
            continue;
          }
          hasRelevantNodes = true;
          break;
        }
      }
      if (hasRelevantNodes) break;
    }

    if (hasRelevantNodes) {
      scheduleUpdate();
    }
  });

  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });

  document.addEventListener('yt-navigate-finish', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate);
})();
