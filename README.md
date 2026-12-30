<div align="center">

# Trembify

Розширення для браузера, яке автоматично підставляє фірмову голову Філіпа Тремби до кожного прев'ю відео на YouTube.

<p>
  <a href="https://chromewebstore.google.com/detail/trembify/mjaekeokmomdhdjampgjhomhghpapned">
    <img src="https://img.shields.io/badge/Chrome-%D0%92%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D0%B8-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Встановити для Chrome" />
  </a>
  &nbsp;
  <a href="https://addons.mozilla.org/uk/firefox/addon/trembify/">
    <img src="https://img.shields.io/badge/Firefox-%D0%92%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D0%B8-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Встановити для Firefox" />
  </a>
  &nbsp;
  <a href="https://microsoftedge.microsoft.com/addons/detail/trembify/almeefiaecmojcpfdmljkpkcmkfbamgn">
    <img src="https://img.shields.io/badge/Microsoft_Edge-%D0%92%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D0%B8-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Встановити для Microsoft Edge" />
  </a>
</p>

<p>
  <a href="https://t.me/trembainside">
    <img src="https://img.shields.io/badge/Telegram-%40trembainside-26A5E4?style=flat-square&logo=telegram&logoColor=white" alt="Telegram @trembainside" />
  </a>
  &nbsp;
  <img src="https://img.shields.io/badge/Manifest-V3-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="Manifest V3" />
</p>

</div>

---

## ⚙️ Можливості та налаштування

Клікніть на іконку розширення в панелі браузера:

- **Головний перемикач** — швидке ввімкнення або вимкнення підміни прев'ю.
- **Вибір облич (9 варіантів)** — можна обрати одне, кілька або одразу всі фото («Обрати всі») для випадкової підстановки.
- **Масштаб обличчя** — слайдер регулювання розміру від 50% до 100%.

---

## 🛠️ Ручне встановлення (Chromium-браузери)

Якщо хочете встановити розширення вручну (Chrome, Brave, Opera тощо):

1. Завантажте або клонуйте цей репозиторій.
2. Відкрийте сторінку розширень у браузері (`chrome://extensions/`, `brave://extensions/` або `edge://extensions/`).
3. У правому верхньому куті увімкніть **«Режим розробника» (Developer mode)**.
4. Натисніть **«Завантажити розпаковане розширення» (Load unpacked)** та оберіть папку репозиторію.
5. Відкрийте [youtube.com](https://www.youtube.com/) та оновіть сторінку.

---

## 📁 Структура проєкту

- `manifest.json` — конфігурація розширення (Manifest V3).
- `content.js` — скрипт додавання облич на прев'ю YouTube.
- `styles.css` — стилі та позиціонування оверлею.
- `popup/` — інтерфейс налаштувань розширення.
- `images/` — набір зображень (`1.png`–`9.png`).
- `icons/` — іконки розширення різних розмірів.
