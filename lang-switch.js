document.addEventListener("DOMContentLoaded", () => {
  const switchContainer = document.querySelector('.lang-switch-eng');
  
  // Safety check: if the switcher isn't on this page, we only need to apply the saved language
  const eng = switchContainer ? switchContainer.querySelector('.eng') : null;
  const jp = switchContainer ? switchContainer.querySelector('.jp') : null;
  
  const roleElements = document.querySelectorAll('.element-generalist');

  const translations = {
    en: {
      skills_title: "Skills",
      skill_techart: "TECHNICAL ART",
      skill_artdir: "ART DIRECTION",
      skill_vfx: "VFX",
      skill_motion: "MOTION DESIGN",
      skill_plugin: "PLUGIN DEV",
      skill_automation: "WORKFLOW AUTOMATION",
      role_generalist: "3DCG GENERALIST",
      menu_archviz: "EVENT ARCHVIZ",
      menu_animation: "ANIMATION",
      menu_art: "CREATIVE ART",
      menu_ai: "AI ART",
      contact: "Contact",
      contact_email: "Email",
      next_creative_art: "CREATIVE ART"
    },
    jp: {
      skills_title: "スキル",
      skill_techart: "テクニカルアート",
      skill_artdir: "アートディレクション",
      skill_vfx: "VFX",
      skill_motion: "モーショングラフィックス",
      skill_plugin: "プラグイン開発",
      skill_automation: "ワークフロー自動化",
      role_generalist: "3DCGジェネラリスト",
      menu_archviz: "建築",
      menu_animation: "アニメーション",
      menu_art: "クリエイティブアート",
      menu_ai: "AIアート",
      contact: "連絡先",
      contact_email: "メール",
      next_creative_art: "クリエイティブアート"
    },
  };

  function applyLanguage(lang) {
    // 1. Save the choice to the browser
    lang = lang === "jp" ? "jp" : "en";
    document.documentElement.lang = lang === "jp" ? "ja" : "en";
    try { localStorage.setItem("userLanguage", lang); } catch {}

    // 2. Update all text + apply CSS classes for rotation/styling
    document.querySelectorAll("[data-key]").forEach(el => {
      const key = el.dataset.key;
      const text = translations[lang][key];
      if (text) el.textContent = text;

      // Apply classes to trigger your CSS transform: rotate(0deg)
      if (lang === "jp") {
        el.classList.add("lang-jp");
        el.classList.remove("lang-en");
      } else {
        el.classList.add("lang-en");
        el.classList.remove("lang-jp");
      }
    });

    // 3. Update "Role" elements specifically if they exist
    roleElements.forEach(el => {
      el.textContent = translations[lang].role_generalist;
      if (lang === "en") {
        el.classList.add("lang-en");
        el.classList.remove("lang-jp");
      } else {
        el.classList.add("lang-jp");
        el.classList.remove("lang-en");
      }
    });

    // 4. Update the Toggle Buttons UI (only if they exist on this page)
    if (eng && jp) {
      eng.setAttribute("aria-pressed", String(lang === "en"));
      jp.setAttribute("aria-pressed", String(lang === "jp"));
      if (lang === "en") {
        eng.classList.add("active");
        jp.classList.remove("active");
      } else {
        jp.classList.add("active");
        eng.classList.remove("active");
      }
    }
  }

  // INITIALIZE: Check memory first, then default to English
  let savedLang = "en";
  try { savedLang = localStorage.getItem("userLanguage") || "en"; } catch {}
  applyLanguage(savedLang);

  // CLICK EVENTS (with safety checks)
  if (eng) {
    eng.addEventListener("click", () => applyLanguage("en"));
  }
  if (jp) {
    jp.addEventListener("click", () => applyLanguage("jp"));
  }
});
