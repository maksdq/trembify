// Trembify - Popup Script v1.5.0

document.addEventListener('DOMContentLoaded', () => {
  const enabledToggle = document.getElementById('enabled-toggle');
  const scaleRange = document.getElementById('scale-range');
  const scaleVal = document.getElementById('scale-val');
  const faceCards = document.querySelectorAll('.face-card');
  const selectionStatus = document.getElementById('selection-status');
  const toggleAllBtn = document.getElementById('toggle-all-btn');

  const storage = chrome.storage.sync || chrome.storage.local;

  const ALL_IMAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  let activeImages = [...ALL_IMAGES];

  function updateUI() {
    faceCards.forEach(card => {
      const id = parseInt(card.dataset.id, 10);
      const isSelected = activeImages.includes(id);
      card.classList.toggle('selected', isSelected);
    });

    if (selectionStatus) {
      if (activeImages.length === ALL_IMAGES.length) {
        selectionStatus.textContent = 'Показуються: всі 9 фото (випадково)';
      } else if (activeImages.length === 1) {
        selectionStatus.textContent = `Показується: тільки фото №${activeImages[0]}`;
      } else {
        selectionStatus.textContent = `Показуються: ${activeImages.length} з 9 фото (випадково)`;
      }
    }

    if (toggleAllBtn) {
      toggleAllBtn.textContent = (activeImages.length === ALL_IMAGES.length) ? 'Тільки №1' : 'Обрати всі';
    }
  }

  function saveActiveImages() {
    if (storage) {
      storage.set({ activeImages });
    }
  }

  function saveSetting(key, value) {
    if (storage) {
      storage.set({ [key]: value });
    }
  }

  // Завантаження збережених налаштувань
  if (storage) {
    storage.get({ enabled: true, scale: 100, activeImages: null, mode: null }, (items) => {
      enabledToggle.checked = items.enabled !== false;

      // Підтримка зворотної сумісності зі старим форматом mode
      if (Array.isArray(items.activeImages) && items.activeImages.length > 0) {
        activeImages = items.activeImages;
      } else if (items.mode && items.mode !== 'random' && items.mode !== 'hash') {
        const singleId = parseInt(items.mode, 10);
        activeImages = (!isNaN(singleId) && singleId >= 1 && singleId <= 9) ? [singleId] : [...ALL_IMAGES];
      } else {
        activeImages = [...ALL_IMAGES];
      }

      updateUI();

      const rawScale = typeof items.scale === 'number' ? items.scale : 100;
      const scale = Math.min(100, Math.max(50, rawScale));
      scaleRange.value = scale;
      scaleVal.textContent = `${scale}%`;
      if (rawScale !== scale) {
        saveSetting('scale', scale);
      }
    });
  }

  // Увімкнення / вимкнення плагіна
  enabledToggle.addEventListener('change', () => {
    saveSetting('enabled', enabledToggle.checked);
  });

  // Клік по картці з обличчям для вибору
  faceCards.forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id, 10);
      if (activeImages.includes(id)) {
        // Якщо це останнє активне фото — не вимикаємо його
        if (activeImages.length > 1) {
          activeImages = activeImages.filter(item => item !== id);
        }
      } else {
        activeImages.push(id);
        activeImages.sort((a, b) => a - b);
      }
      saveActiveImages();
      updateUI();
    });
  });

  // Кнопка перемикання "Обрати всі" / "Тільки №1"
  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', () => {
      if (activeImages.length === ALL_IMAGES.length) {
        activeImages = [1];
      } else {
        activeImages = [...ALL_IMAGES];
      }
      saveActiveImages();
      updateUI();
    });
  }

  // Масштаб
  scaleRange.addEventListener('input', () => {
    const val = parseInt(scaleRange.value, 10);
    scaleVal.textContent = `${val}%`;
    saveSetting('scale', val);
  });

  // Відкриття Telegram-каналу у новій вкладці
  const telegramLink = document.querySelector('.telegram-link');
  if (telegramLink) {
    telegramLink.addEventListener('click', (e) => {
      e.preventDefault();
      const url = telegramLink.getAttribute('href');
      if (chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url });
      } else {
        window.open(url, '_blank');
      }
    });
  }
});
