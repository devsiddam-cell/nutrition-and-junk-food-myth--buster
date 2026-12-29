/* ==========================================================================
   Unwrapped — Nutrition & Junk Food Myth-Buster
   Vanilla JavaScript powering all 4 static pages (Zero dependencies)
   1 sugar cube = 4 grams of free/added sugar (approx. 1 level teaspoon)
   WHO ideal daily free sugar target = 25 g (6.25 cubes)
   WHO upper daily free sugar cap = 50 g (12.5 cubes)
   ========================================================================== */

(function () {
  "use strict";

  const GRAMS_PER_CUBE = 4;
  const WHO_IDEAL_G = 25;
  const WHO_MAX_G = 50;
  const PLAN_STORAGE_KEY = "unwrapped_swap_plan_v1";
  const MYTHS_STORAGE_KEY = "unwrapped_suggested_myths_v1";

  /* ---------- Utilities ---------- */
  function round1(num) {
    return Math.round(num * 10) / 10;
  }

  function formatNum(num) {
    const r = Math.round(num * 100) / 100;
    return Number.isInteger(r) ? String(r) : r.toFixed(1).replace(/\.0$/, "");
  }

  function showToast(message) {
    let toast = document.getElementById("status-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "status-toast";
      toast.className = "status-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function getLevelInfo(grams) {
    if (grams <= 4) {
      return { cls: "verdict-good", fillCls: "", label: "Low sugar" };
    }
    if (grams <= 16) {
      return { cls: "verdict-partial", fillCls: "is-caution", label: "Moderate sugar" };
    }
    if (grams <= WHO_IDEAL_G) {
      return { cls: "verdict-partial", fillCls: "is-caution", label: "Near daily limit" };
    }
    return { cls: "verdict-myth", fillCls: "is-high", label: "Above WHO 25 g ideal" };
  }

  /**
   * Renders tactile 3D-bevelled CSS sugar cubes inside a container element.
   * Caps visual DOM nodes gracefully at 36 cubes while showing exact count note.
   */
  function renderSugarCubes(container, grams, options) {
    if (!container) return;
    const opts = options || {};
    const maxDisplay = opts.maxDisplay || 32;
    const cubes = Math.max(0, grams / GRAMS_PER_CUBE);
    const fullCount = Math.floor(cubes);
    const fraction = cubes - fullCount;

    container.textContent = "";

    if (cubes < 0.05) {
      const emptyMsg = document.createElement("div");
      emptyMsg.className = "cube-empty";
      emptyMsg.textContent = "0 sugar cubes — virtually no added or free sugar.";
      container.appendChild(emptyMsg);
      return;
    }

    const totalVisual = Math.min(fullCount, maxDisplay);
    for (let i = 0; i < totalVisual; i++) {
      const cube = document.createElement("div");
      cube.className = "sugar-cube";
      if ((i + 1) * GRAMS_PER_CUBE > WHO_IDEAL_G) {
        cube.classList.add("is-over");
      }
      cube.style.animationDelay = Math.min(i * 18, 220) + "ms";
      cube.setAttribute("aria-hidden", "true");
      container.appendChild(cube);
    }

    if (fullCount < maxDisplay && fraction >= 0.08) {
      const partial = document.createElement("div");
      partial.className = "sugar-cube is-partial";
      partial.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "sugar-cube-fill";
      fill.style.height = Math.round(fraction * 100) + "%";
      partial.appendChild(fill);
      container.appendChild(partial);
    }

    if (fullCount > maxDisplay) {
      const overflow = document.createElement("span");
      overflow.className = "cube-stage-meta";
      overflow.textContent = "+ " + formatNum(cubes - maxDisplay) + " more cubes";
      container.appendChild(overflow);
    }
  }

  /**
   * Renders compact inline mini cubes inside swap spreads and myth rows.
   */
  function renderMiniCubes(container, grams, savedStyle) {
    if (!container) return;
    container.textContent = "";
    const cubes = Math.max(0, grams / GRAMS_PER_CUBE);
    if (cubes < 0.05) {
      const zero = document.createElement("span");
      zero.className = "cube-stage-meta";
      zero.textContent = "0 cubes";
      container.appendChild(zero);
      return;
    }
    const maxMini = 12;
    const full = Math.floor(cubes);
    const frac = cubes - full;
    const showFull = Math.min(full, maxMini);

    for (let i = 0; i < showFull; i++) {
      const el = document.createElement("span");
      el.className = "cube-mini" + (savedStyle ? " is-saved" : "");
      el.setAttribute("aria-hidden", "true");
      container.appendChild(el);
    }
    if (full < maxMini && frac >= 0.12) {
      const partial = document.createElement("span");
      partial.className = "cube-mini is-partial";
      partial.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.style.height = Math.round(frac * 100) + "%";
      partial.appendChild(fill);
      container.appendChild(partial);
    }
    if (full > maxMini) {
      const more = document.createElement("span");
      more.className = "cube-stage-meta";
      more.textContent = "+" + formatNum(cubes - maxMini);
      container.appendChild(more);
    }
  }

  /* ---------- Shared Chrome ---------- */
  function initMobileNav() {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.getElementById("primary-nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.textContent = isOpen ? "Close" : "Menu";
    });
  }

  function initReadingProgress() {
    const bar = document.querySelector(".reading-progress");
    if (!bar) return;
    function update() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  function initImageFallbacks() {
    const images = document.querySelectorAll(".media-frame img");
    images.forEach(function (img) {
      img.addEventListener("error", function () {
        if (img.parentElement) {
          img.parentElement.classList.add("is-broken");
        }
      });
    });
  }

  /* ==========================================================================
     INDEX.HTML — Sugar-Cube Visualizer, Myth Ledger & Quiz
     ========================================================================== */
  const PRESET_ITEMS = [
    {
      id: "cola",
      name: "Cola can",
      serving: "330 ml can",
      sugarG: 35,
      note: "One chilled can clears the entire WHO ideal daily free-sugar target (25 g) by 40% before lunch—with zero fibre to slow absorption."
    },
    {
      id: "mango-juice",
      name: "Packaged mango drink",
      serving: "200 ml tetra pack",
      sugarG: 26,
      note: "Usually contains mango pulp concentrate plus added cane sugar and water. Eating a fresh mango slice serving keeps the intact fibre."
    },
    {
      id: "sports-drink",
      name: "Sports drink",
      serving: "500 ml bottle",
      sugarG: 30,
      note: "Formulated for prolonged endurance athletes sweating for 60+ minutes. After regular school recess, plain water does the job better."
    },
    {
      id: "yogurt",
      name: "Flavoured yogurt cup",
      serving: "100 g cup",
      sugarG: 14,
      note: "Marketed as a light protein snack, yet a tiny cup often packs more sugar than a plain chocolate biscuit. Plain curd plus fruit cuts almost all free sugar."
    },
    {
      id: "oat-bar",
      name: "Sweetened cereal bar",
      serving: "40 g bar",
      sugarG: 13,
      note: "Glued together with glucose syrup, invert sugar, or honey solids. Check the first three ingredients before trusting the grain image on the wrapper."
    },
    {
      id: "malt-drink",
      name: "Chocolate malt drink",
      serving: "2 tbsp powder (25 g)",
      sugarG: 16,
      note: "Powder alone delivers 4 sugar cubes per mug before adding milk or extra sugar at home. Malt extract adds flavour but behaves as free sugar."
    },
    {
      id: "ketchup",
      name: "Tomato ketchup",
      serving: "2 tbsp (30 g)",
      sugarG: 7.5,
      note: "A savoury condiment where sugar is often the second or third ingredient after tomato paste. Easy to double unintentionally with fries or rolls."
    },
    {
      id: "noodles",
      name: "Instant masala noodles",
      serving: "1 pack (70 g)",
      sugarG: 3,
      note: "Low in sugar—that's the surprise. The real catch in instant noodles is refined wheat flour (maida), saturated palm oil, and ~850–1,000 mg sodium."
    }
  ];

  function initHomeVisualizer() {
    const presetContainer = document.getElementById("preset-tabs");
    const tray = document.getElementById("home-cube-tray");
    if (!presetContainer || !tray) return;

    let selectedId = PRESET_ITEMS[0].id;
    let multiplier = 1;

    const titleEl = document.getElementById("home-cube-title");
    const metaEl = document.getElementById("home-cube-meta");
    const bigEl = document.getElementById("home-cube-count");
    const unitEl = document.getElementById("home-cube-unit");
    const gramsEl = document.getElementById("home-sugar-grams");
    const whoPctEl = document.getElementById("home-who-pct");
    const whoFillEl = document.getElementById("home-who-fill");
    const whoLabelEl = document.getElementById("home-who-label");
    const noteEl = document.getElementById("home-verdict-note");

    // Build preset buttons
    PRESET_ITEMS.forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.dataset.presetId = item.id;
      btn.setAttribute("aria-pressed", String(item.id === selectedId));
      btn.textContent = item.name;
      btn.addEventListener("click", function () {
        selectedId = item.id;
        updateButtons();
        render();
      });
      presetContainer.appendChild(btn);
    });

    const multButtons = document.querySelectorAll("[data-multiplier]");
    multButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        multiplier = Number(btn.dataset.multiplier) || 1;
        multButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        render();
      });
    });

    function updateButtons() {
      presetContainer.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.presetId === selectedId));
      });
    }

    function render() {
      const item = PRESET_ITEMS.find(function (p) { return p.id === selectedId; }) || PRESET_ITEMS[0];
      const totalG = round1(item.sugarG * multiplier);
      const cubes = totalG / GRAMS_PER_CUBE;
      const pctIdeal = Math.round((totalG / WHO_IDEAL_G) * 100);
      const barRatio = Math.min(1, totalG / WHO_MAX_G);
      const status = getLevelInfo(totalG);

      titleEl.textContent = item.name;
      metaEl.textContent = multiplier === 1 ? item.serving : multiplier + " × " + item.serving;
      bigEl.textContent = formatNum(cubes);
      unitEl.textContent = cubes === 1 ? "sugar cube (4 g each)" : "sugar cubes (4 g each)";
      gramsEl.textContent = formatNum(totalG) + " g";
      whoPctEl.textContent = pctIdeal + "%";

      whoFillEl.className = "who-fill" + (status.fillCls ? " " + status.fillCls : "");
      whoFillEl.style.transform = "scaleX(" + barRatio.toFixed(4) + ")";
      whoLabelEl.textContent = status.label + " · " + pctIdeal + "% of 25 g ideal";
      whoLabelEl.className = "verdict-tag " + status.cls;

      noteEl.textContent = item.note;
      renderSugarCubes(tray, totalG, { maxDisplay: 28 });
    }

    render();
  }

  function initMythLedger() {
    const filterButtons = document.querySelectorAll("[data-myth-filter]");
    const items = document.querySelectorAll(".ledger-item");
    if (!items.length) return;

    // Render any mini sugar cubes embedded inside ledger items
    document.querySelectorAll("[data-mini-grams]").forEach(function (el) {
      renderMiniCubes(el, Number(el.dataset.miniGrams) || 0, el.dataset.miniSaved === "true");
    });

    items.forEach(function (item) {
      const trigger = item.querySelector(".ledger-trigger");
      const panel = item.querySelector(".ledger-panel");
      const label = item.querySelector(".ledger-toggle-label");
      if (!trigger || !panel) return;

      trigger.addEventListener("click", function () {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!expanded));
        panel.hidden = expanded;
        if (label) {
          label.textContent = expanded ? "Read fact" : "Hide fact";
        }
      });
    });

    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const filter = btn.dataset.mythFilter;
        filterButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        items.forEach(function (item) {
          const cat = item.dataset.category;
          item.hidden = !(filter === "all" || cat === filter);
        });
      });
    });
  }

  const QUIZ_QUESTIONS = [
    {
      statement: "Dark brown supermarket bread is always made from 100% whole wheat.",
      answer: "myth",
      explain: "Myth. Many loaves use refined wheat flour (maida) tinted with caramel colour or molasses. Look for 'whole wheat flour' listed first."
    },
    {
      statement: "Eating a whole mango gives you fibre that slows sugar absorption compared to mango juice.",
      answer: "fact",
      explain: "Fact. Intact plant fibre traps natural sugars inside the fruit matrix, whereas packaged juice delivers free sugar quickly."
    },
    {
      statement: "A label claiming '0 g trans fat' guarantees zero trans fat inside the product.",
      answer: "myth",
      explain: "Myth. In many jurisdictions, values below 0.2 g–0.5 g per serving can be rounded down to zero. Check ingredients for partially hydrogenated oil."
    },
    {
      statement: "Low-fat flavoured yogurt can still contain more than 3 cubes of added sugar.",
      answer: "fact",
      explain: "Fact. When fat is removed, manufacturers frequently add sugar or thickeners so the yogurt stays creamy and sweet."
    },
    {
      statement: "If sugar is not listed first, the product must be low in sugar.",
      answer: "myth",
      explain: "Myth. Companies split sweeteners across 2–3 names (sucrose, glucose syrup, maltodextrin) so none takes the #1 spot on its own."
    }
  ];

  function initMythQuiz() {
    const statementEl = document.getElementById("quiz-statement");
    if (!statementEl) return;

    const progressEl = document.getElementById("quiz-progress");
    const feedbackEl = document.getElementById("quiz-feedback");
    const scoreEl = document.getElementById("quiz-score");
    const totalEl = document.getElementById("quiz-total");
    const btnMyth = document.getElementById("quiz-btn-myth");
    const btnFact = document.getElementById("quiz-btn-fact");
    const btnNext = document.getElementById("quiz-btn-next");
    const btnReset = document.getElementById("quiz-btn-reset");

    let index = 0;
    let score = 0;
    let answered = false;

    totalEl.textContent = String(QUIZ_QUESTIONS.length);

    function showQuestion() {
      const q = QUIZ_QUESTIONS[index];
      progressEl.textContent = "Question " + (index + 1) + " of " + QUIZ_QUESTIONS.length;
      statementEl.textContent = q.statement;
      feedbackEl.textContent = "Pick Myth or Fact to check the label evidence.";
      feedbackEl.className = "quiz-feedback";
      btnMyth.disabled = false;
      btnFact.disabled = false;
      btnNext.hidden = true;
      answered = false;
    }

    function answer(choice) {
      if (answered) return;
      answered = true;
      const q = QUIZ_QUESTIONS[index];
      const correct = choice === q.answer;
      if (correct) {
        score += 1;
        scoreEl.textContent = String(score);
      }
      feedbackEl.textContent = (correct ? "Spot on — " : "Not quite — ") + q.explain;
      feedbackEl.className = "quiz-feedback " + (correct ? "verdict-good" : "verdict-myth");
      btnMyth.disabled = true;
      btnFact.disabled = true;
      if (index < QUIZ_QUESTIONS.length - 1) {
        btnNext.hidden = false;
        btnNext.textContent = "Next question";
      } else {
        btnNext.hidden = true;
        progressEl.textContent = "Complete — " + score + " of " + QUIZ_QUESTIONS.length + " busted";
      }
    }

    btnMyth.addEventListener("click", function () { answer("myth"); });
    btnFact.addEventListener("click", function () { answer("fact"); });
    btnNext.addEventListener("click", function () {
      if (index < QUIZ_QUESTIONS.length - 1) {
        index += 1;
        showQuestion();
      }
    });
    btnReset.addEventListener("click", function () {
      index = 0;
      score = 0;
      scoreEl.textContent = "0";
      showQuestion();
    });

    showQuestion();
  }

  /* ==========================================================================
     LABELS.HTML — Specimen Dissector, Custom Calculator & Alias Scanner
     ========================================================================== */
  const SPECIMENS = [
    {
      id: "cereal",
      name: "Frosted Honey Cereal",
      frontClaim: "Made with Whole Grain & Vitamin D",
      servingLabel: "30 g (about 1/2 small cup)",
      servingsPerPack: "10 servings (300 g box)",
      calories: "118 kcal",
      totalSugarG: 10.5,
      sugarPerPackG: 105,
      rows: [
        {
          key: "serving",
          label: "Serving Size",
          value: "30 g (pack: 300 g)",
          flag: "Trap",
          heading: "The half-cup serving illusion",
          math: "30 g listed × 2 = 60 g typical bowl  →  21 g sugar (5.25 cubes)",
          detail: "Most teenagers pour closer to 55–65 g into a morning bowl, instantly doubling the calories, refined starch, and added sugar shown on the panel."
        },
        {
          key: "added-sugar",
          label: "Added Sugars",
          value: "9.8 g",
          indent: true,
          flag: "Check",
          heading: "Nearly one-third sugar by weight",
          math: "10.5 g total sugar per 30 g = 35 g sugar per 100 g (8.75 cubes)",
          detail: "Even before adding sweetened milk, over a third of this 'breakfast grain' is pure sweetener. Compare with plain rolled oats (0.9 g per 100 g)."
        },
        {
          key: "fibre",
          label: "Dietary Fibre",
          value: "0.9 g",
          flag: "",
          heading: "Too little fibre for a whole-grain claim",
          math: "0.9 g / 30 g = 3 g per 100 g (plain oats have ~10 g per 100 g)",
          detail: "Front-of-pack whole-grain claims only require a portion of whole grain. Low fibre confirms refined corn/wheat flour dominates."
        },
        {
          key: "sodium",
          label: "Sodium",
          value: "165 mg",
          flag: "",
          heading: "Hidden salt in sweet breakfast foods",
          math: "60 g real bowl = 330 mg sodium (~16% of daily 2,000 mg cap)",
          detail: "Sweet cereals still rely on sodium to sharpen sweet flavours and extend shelf crunch."
        }
      ],
      ingredients: "Corn grits, Sugar, Refined wheat flour (Maida), Liquid glucose, Malt extract, Palm oil, Honey solids (2%), Iodised salt, Vitamins & minerals.",
      ingredientInsight: {
        heading: "Split sweeteners push sugar up the list",
        math: "4 sugar sources spotted: Sugar · Liquid glucose · Malt extract · Honey solids",
        detail: "Combined, those four sweeteners outweigh almost everything else except corn grits. 'Honey' is only 2%—mostly for the name on the front."
      }
    },
    {
      id: "nectar",
      name: "Packaged Mango Nectar",
      frontClaim: "Real Fruit Refreshment · No Preservatives",
      servingLabel: "200 ml (1 tetra pack)",
      servingsPerPack: "1 pack (200 ml)",
      calories: "112 kcal",
      totalSugarG: 26,
      sugarPerPackG: 26,
      rows: [
        {
          key: "serving",
          label: "Serving Size",
          value: "200 ml",
          flag: "",
          heading: "Single-pack serving is clear here",
          math: "1 pack = 200 ml  →  no hidden multiplier unless you drink two",
          detail: "Small tetra packs are straightforward, making it easier to compare the exact gram count against the 25 g WHO daily ideal."
        },
        {
          key: "added-sugar",
          label: "Total Sugars (incl. added)",
          value: "26.0 g",
          indent: true,
          flag: "High",
          heading: "Clears your daily ideal in one straw",
          math: "26 g ÷ 4 = 6.5 sugar cubes (104% of WHO 25 g ideal limit)",
          detail: "One 200 ml drink box delivers more free sugar than eating a small whole mango—without the intact fibre walls that slow down glucose spikes."
        },
        {
          key: "fibre",
          label: "Dietary Fibre",
          value: "0.0 g",
          flag: "Trap",
          heading: "Zero intact fruit fibre",
          math: "0 g fibre vs. ~2.6 g fibre in a fresh whole mango serving",
          detail: "'No preservatives' does not mean 'whole fruit'. Ultra-pasteurised aseptic cartons stay shelf-stable without preservatives simply via heat sealing."
        },
        {
          key: "sodium",
          label: "Sodium",
          value: "18 mg",
          flag: "",
          heading: "Low sodium, high free sugar",
          math: "18 mg = <1% of daily limit",
          detail: "Sodium is minimal, which is why sugar content should be your primary check on sweet beverages."
        }
      ],
      ingredients: "Water, Mango pulp concentrate (18%), Sugar, Acidity regulator (INS 330), Antioxidant (INS 300), Nature-identical mango flavour.",
      ingredientInsight: {
        heading: "Mostly water, concentrate, and sugar",
        math: "Only 18% mango pulp · Remaining ~82% is water, sugar & flavourings",
        detail: "Always look at the percentage beside fruit names in India/FSSAI labels. An 18% nectar is far closer to a soft drink than whole fruit."
      }
    },
    {
      id: "chips",
      name: "Baked Masala Chips",
      frontClaim: "Baked, Not Fried · 40% Less Fat",
      servingLabel: "25 g (about 12 crisps)",
      servingsPerPack: "3 servings (75 g share bag)",
      calories: "110 kcal",
      totalSugarG: 2.2,
      sugarPerPackG: 6.6,
      rows: [
        {
          key: "serving",
          label: "Serving Size",
          value: "25 g (bag: 75 g)",
          flag: "Trap",
          heading: "A share bag is almost always eaten solo",
          math: "3 servings × 25 g = 75 g  →  330 kcal & 690 mg sodium",
          detail: "Most people finish a 75 g pouch in one movie or study break, tripling the sodium and refined starch values highlighted on the front."
        },
        {
          key: "sodium",
          label: "Sodium",
          value: "230 mg",
          flag: "High",
          heading: "Salt drives the 'can't stop at one' loop",
          math: "75 g bag = 690 mg sodium (~35% of daily 2,000 mg guideline)",
          detail: "Even when oil drops in baked snacks, seasoning blends often ramp up salt, dextrose, and flavour enhancers to keep them hyper-palatable."
        },
        {
          key: "added-sugar",
          label: "Total Sugars",
          value: "2.2 g",
          indent: true,
          flag: "",
          heading: "Low sugar, watch seasoning aliases",
          math: "75 g bag = 6.6 g sugar (~1.6 cubes)",
          detail: "Savoury crisps aren't sugar bombs, though dextrose and maltodextrin sneak into masala powders for balanced tangy taste."
        },
        {
          key: "fibre",
          label: "Dietary Fibre",
          value: "1.1 g",
          flag: "",
          heading: "Very low fibre compared to whole chana",
          math: "4.4 g / 100 g vs. ~12 g / 100 g in roasted chickpeas",
          detail: "Potato flakes and starch digest rapidly, leaving you hungry again within an hour."
        }
      ],
      ingredients: "Potato flakes, Corn starch, Rice bran oil, Seasoning mix (Salt, Maltodextrin, Dextrose, Spices, Onion powder, Citric acid, Sugar).",
      ingredientInsight: {
        heading: "Seasoning hides maltodextrin & dextrose",
        math: "Ultra-processed starches: Potato flakes + Corn starch + Maltodextrin",
        detail: "Baked crisps shave off some fat, but remain refined, salty, low-fibre starch—best as an occasional treat rather than a daily tiffin staple."
      }
    },
    {
      id: "protein-bar",
      name: "Chocolate Protein Bar",
      frontClaim: "10 g Protein · Energy Fuel",
      servingLabel: "50 g bar",
      servingsPerPack: "1 bar (50 g)",
      calories: "212 kcal",
      totalSugarG: 14.5,
      sugarPerPackG: 14.5,
      rows: [
        {
          key: "added-sugar",
          label: "Added Sugars",
          value: "13.0 g",
          indent: true,
          flag: "High",
          heading: "Candy-bar sweetness inside a gym wrapper",
          math: "14.5 g total sugar = 3.6 sugar cubes (58% of WHO 25 g ideal)",
          detail: "Adding whey or soy protein does not cancel out the syrups binding the chocolate coating and caramel core."
        },
        {
          key: "serving",
          label: "Serving Size",
          value: "50 g bar",
          flag: "",
          heading: "Compact calories add up fast",
          math: "212 kcal in 4 bites · Compare to 1 banana + 10 almonds (~170 kcal)",
          detail: "Dense bars are easy to eat on top of regular meals without registering fullness."
        },
        {
          key: "fibre",
          label: "Dietary Fibre",
          value: "3.0 g",
          flag: "",
          heading: "Often added synthetic chicory fibre",
          math: "3 g fibre — check whether it comes from whole nuts or isolated syrup",
          detail: "A handful of roasted peanuts or boiled eggs gives clean protein with zero added sugar coating."
        },
        {
          key: "sodium",
          label: "Sodium",
          value: "145 mg",
          flag: "",
          heading: "Moderate sodium level",
          math: "145 mg (~7% of daily 2,000 mg guideline)",
          detail: "Reasonable sodium, so focus primarily on the syrup count and protein-to-sugar ratio."
        }
      ],
      ingredients: "Chocolate compound (Sugar, Palm kernel oil, Cocoa), Soy protein isolate, Invert sugar syrup, Glucose syrup, Date paste, Roasted peanuts (8%), Salt.",
      ingredientInsight: {
        heading: "Chocolate & syrups outnumber real nuts",
        math: "Sugar & syrup sources: Sugar · Invert sugar syrup · Glucose syrup · Date paste",
        detail: "The #1 ingredient is chocolate compound made of sugar and palm kernel oil—not nuts or oats."
      }
    }
  ];

  function initLabelDissector() {
    const switcher = document.getElementById("specimen-switcher");
    const sheet = document.getElementById("nutrition-sheet");
    if (!switcher || !sheet) return;

    let activeSpecId = SPECIMENS[0].id;
    let activeKey = SPECIMENS[0].rows[0].key;

    const claimEl = document.getElementById("specimen-front-claim");
    const inspectKicker = document.getElementById("inspector-kicker");
    const inspectTitle = document.getElementById("inspector-title");
    const inspectMath = document.getElementById("inspector-math");
    const inspectDetail = document.getElementById("inspector-detail");
    const inspectCubes = document.getElementById("inspector-mini-cubes");

    SPECIMENS.forEach(function (spec) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.dataset.specId = spec.id;
      btn.setAttribute("aria-pressed", String(spec.id === activeSpecId));
      btn.textContent = spec.name;
      btn.addEventListener("click", function () {
        activeSpecId = spec.id;
        activeKey = spec.rows[0].key;
        switcher.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.dataset.specId === activeSpecId));
        });
        render();
      });
      switcher.appendChild(btn);
    });

    function renderInspector(spec) {
      if (activeKey === "ingredients") {
        inspectKicker.textContent = spec.name + " · Ingredients list";
        inspectTitle.textContent = spec.ingredientInsight.heading;
        inspectMath.textContent = spec.ingredientInsight.math;
        inspectDetail.textContent = spec.ingredientInsight.detail;
      } else {
        const row = spec.rows.find(function (r) { return r.key === activeKey; }) || spec.rows[0];
        inspectKicker.textContent = spec.name + " · " + row.label;
        inspectTitle.textContent = row.heading;
        inspectMath.textContent = row.math;
        inspectDetail.textContent = row.detail;
      }
      renderMiniCubes(inspectCubes, spec.totalSugarG, false);
    }

    function render() {
      const spec = SPECIMENS.find(function (s) { return s.id === activeSpecId; }) || SPECIMENS[0];
      claimEl.textContent = "Front-of-pack claim: “" + spec.frontClaim + "”";

      sheet.textContent = "";

      const title = document.createElement("h3");
      title.className = "nf-title";
      title.textContent = "Nutrition Facts";
      sheet.appendChild(title);

      const sub = document.createElement("p");
      sub.className = "nf-subtitle";
      sub.textContent = spec.name + " · " + spec.servingsPerPack;
      sheet.appendChild(sub);

      const thick = document.createElement("div");
      thick.className = "nf-bar-thick";
      sheet.appendChild(thick);

      const calRow = document.createElement("div");
      calRow.style.cssText = "display:flex;justify-content:space-between;align-items:baseline;font-weight:700;padding:0.25rem 0;";
      const calLabel = document.createElement("span");
      calLabel.textContent = "Energy (" + spec.servingLabel + ")";
      const calVal = document.createElement("span");
      calVal.className = "tabular";
      calVal.style.fontFamily = "var(--font-mono)";
      calVal.textContent = spec.calories;
      calRow.appendChild(calLabel);
      calRow.appendChild(calVal);
      sheet.appendChild(calRow);

      const med = document.createElement("div");
      med.className = "nf-bar-med";
      sheet.appendChild(med);

      spec.rows.forEach(function (row) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nf-zone" + (row.indent ? " nf-indent" : "");
        btn.setAttribute("aria-pressed", String(row.key === activeKey));

        const left = document.createElement("span");
        left.textContent = row.label;
        if (row.flag) {
          const fl = document.createElement("span");
          fl.className = "nf-flag";
          fl.textContent = "[" + row.flag + "]";
          left.appendChild(fl);
        }

        const val = document.createElement("span");
        val.className = "nf-val";
        val.textContent = row.value;

        btn.appendChild(left);
        btn.appendChild(val);
        btn.addEventListener("click", function () {
          activeKey = row.key;
          sheet.querySelectorAll("button").forEach(function (b) {
            b.setAttribute("aria-pressed", "false");
          });
          btn.setAttribute("aria-pressed", "true");
          renderInspector(spec);
        });
        sheet.appendChild(btn);
      });

      const ingBtn = document.createElement("button");
      ingBtn.type = "button";
      ingBtn.className = "nf-ingredients-btn";
      ingBtn.setAttribute("aria-pressed", String(activeKey === "ingredients"));
      const strong = document.createElement("strong");
      strong.textContent = "Ingredients: ";
      ingBtn.appendChild(strong);
      ingBtn.appendChild(document.createTextNode(spec.ingredients));
      ingBtn.addEventListener("click", function () {
        activeKey = "ingredients";
        sheet.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", "false");
        });
        ingBtn.setAttribute("aria-pressed", "true");
        renderInspector(spec);
      });
      sheet.appendChild(ingBtn);

      renderInspector(spec);
    }

    render();
  }

  function initCustomCalculator() {
    const sugarInput = document.getElementById("calc-sugar");
    const tray = document.getElementById("calc-cube-tray");
    if (!sugarInput || !tray) return;

    const nameInput = document.getElementById("calc-name");
    const servingsInput = document.getElementById("calc-servings");
    const scopeBtns = document.querySelectorAll("[data-calc-scope]");

    const titleEl = document.getElementById("calc-title");
    const metaEl = document.getElementById("calc-meta");
    const countEl = document.getElementById("calc-cube-count");
    const gramsEl = document.getElementById("calc-grams");
    const whoPctEl = document.getElementById("calc-who-pct");
    const whoFillEl = document.getElementById("calc-who-fill");
    const whoLabelEl = document.getElementById("calc-who-label");
    const noteEl = document.getElementById("calc-note");

    let scope = "serving";

    scopeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        scope = btn.dataset.calcScope;
        scopeBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        render();
      });
    });

    function render() {
      const productName = (nameInput.value || "").trim() || "Custom packaged item";
      const sugarPerServing = Math.max(0, Math.min(200, Number(sugarInput.value) || 0));
      const servings = Math.max(1, Math.min(20, Number(servingsInput.value) || 1));
      const totalG = round1(scope === "pack" ? sugarPerServing * servings : sugarPerServing);
      const cubes = totalG / GRAMS_PER_CUBE;
      const pct = Math.round((totalG / WHO_IDEAL_G) * 100);
      const status = getLevelInfo(totalG);

      titleEl.textContent = productName;
      metaEl.textContent = scope === "pack"
        ? "Whole pack (" + formatNum(servings) + " servings)"
        : "Per single serving";
      countEl.textContent = formatNum(cubes);
      gramsEl.textContent = formatNum(totalG) + " g";
      whoPctEl.textContent = pct + "%";

      whoFillEl.className = "who-fill" + (status.fillCls ? " " + status.fillCls : "");
      whoFillEl.style.transform = "scaleX(" + Math.min(1, totalG / WHO_MAX_G).toFixed(4) + ")";
      whoLabelEl.textContent = status.label + " · " + pct + "% of 25 g ideal";
      whoLabelEl.className = "verdict-tag " + status.cls;

      if (totalG === 0) {
        noteEl.textContent = "Zero sugar entered. Still double-check ingredients for sodium, palm oil, and refined wheat flour (maida).";
      } else if (totalG > WHO_IDEAL_G) {
        noteEl.textContent = "This portion alone passes the 25 g WHO daily ideal free-sugar target by " + formatNum(totalG - WHO_IDEAL_G) + " g (" + formatNum((totalG - WHO_IDEAL_G) / GRAMS_PER_CUBE) + " extra cubes).";
      } else {
        noteEl.textContent = "Leaves " + formatNum(WHO_IDEAL_G - totalG) + " g (" + formatNum((WHO_IDEAL_G - totalG) / GRAMS_PER_CUBE) + " cubes) of room under the 25 g WHO ideal daily target.";
      }

      renderSugarCubes(tray, totalG, { maxDisplay: 32 });
    }

    [nameInput, sugarInput, servingsInput].forEach(function (input) {
      input.addEventListener("input", render);
    });

    // Quick sample buttons inside calculator
    document.querySelectorAll("[data-calc-sample]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        nameInput.value = btn.dataset.sampleName || "";
        sugarInput.value = btn.dataset.sampleSugar || "0";
        servingsInput.value = btn.dataset.sampleServings || "1";
        render();
      });
    });

    render();
  }

  const SUGAR_ALIASES = [
    { name: "Sucrose", type: "Refined table sugar" },
    { name: "Liquid glucose", type: "Syrup sweetener" },
    { name: "Glucose syrup", type: "Syrup sweetener" },
    { name: "High-fructose corn syrup", type: "Industrial syrup" },
    { name: "Invert sugar", type: "Processed syrup" },
    { name: "Maltodextrin", type: "Fast-digesting starch/sugar" },
    { name: "Dextrose", type: "Simple glucose sugar" },
    { name: "Maltose", type: "Grain-derived sugar" },
    { name: "Fructose", type: "Extracted fruit sugar" },
    { name: "Barley malt", type: "Malt sweetener" },
    { name: "Malt extract", type: "Malt sweetener" },
    { name: "Cane juice crystals", type: "Refined cane sugar" },
    { name: "Jaggery powder", type: "Still free sugar on label" },
    { name: "Honey solids", type: "Concentrated honey sugar" },
    { name: "Date syrup", type: "Free sugar syrup" },
    { name: "Rice syrup", type: "High-GI syrup" },
    { name: "Agave nectar", type: "Concentrated fructose syrup" },
    { name: "Caramel", type: "Heated sugar colourant" }
  ];

  function initSugarAliasScanner() {
    const textarea = document.getElementById("scanner-input");
    const output = document.getElementById("scanner-output");
    const countEl = document.getElementById("scanner-count");
    const directory = document.getElementById("alias-directory");
    if (!textarea || !output || !directory) return;

    // Populate directory list
    SUGAR_ALIASES.forEach(function (alias) {
      const li = document.createElement("li");
      const st = document.createElement("strong");
      st.textContent = alias.name;
      const sp = document.createElement("span");
      sp.textContent = alias.type;
      li.appendChild(st);
      li.appendChild(sp);
      directory.appendChild(li);
    });

    // Build regex pattern longest-first
    const sortedNames = SUGAR_ALIASES
      .map(function (a) { return a.name; })
      .sort(function (a, b) { return b.length - a.length; })
      .map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });

    // Also include generic plain "sugar"
    sortedNames.push("\\bsugar\\b");
    const pattern = new RegExp("(" + sortedNames.join("|") + ")", "gi");

    function scan() {
      const raw = textarea.value || "";
      output.textContent = "";

      if (!raw.trim()) {
        output.textContent = "Paste any ingredient list above to highlight hidden sugars.";
        if (countEl) countEl.textContent = "0 matches found";
        return;
      }

      const foundSet = new Set();
      let lastIndex = 0;
      let match;
      pattern.lastIndex = 0;

      while ((match = pattern.exec(raw)) !== null) {
        if (match.index > lastIndex) {
          output.appendChild(document.createTextNode(raw.slice(lastIndex, match.index)));
        }
        const mark = document.createElement("mark");
        mark.className = "sugar-hit";
        mark.textContent = match[0];
        output.appendChild(mark);
        foundSet.add(match[0].toLowerCase());
        lastIndex = pattern.lastIndex;
      }

      if (lastIndex < raw.length) {
        output.appendChild(document.createTextNode(raw.slice(lastIndex)));
      }

      if (countEl) {
        const n = foundSet.size;
        countEl.textContent = n === 1 ? "1 sugar alias detected" : n + " sugar aliases detected";
        countEl.className = "verdict-tag " + (n >= 2 ? "verdict-myth" : n === 1 ? "verdict-partial" : "verdict-good");
      }
    }

    textarea.addEventListener("input", scan);

    document.querySelectorAll("[data-sample-ingredients]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        textarea.value = btn.dataset.sampleIngredients || "";
        scan();
      });
    });

    scan();
  }

  /* ==========================================================================
     SWAPS.HTML — Smart Swap Ledger & Persistent Weekly Tiffin Plan
     ========================================================================== */
  const SWAPS_DATA = [
    {
      id: "cola-swap",
      category: "drinks",
      usualName: "Cola can (330 ml)",
      usualG: 35,
      usualDetail: "Zero fibre, sharp glucose spike.",
      smartName: "Chilled lemon-mint water",
      smartG: 0,
      smartDetail: "Squeeze half a lime, add crushed mint and a pinch of roasted cumin."
    },
    {
      id: "juice-swap",
      category: "drinks",
      usualName: "Packaged mango drink (200 ml)",
      usualG: 26,
      usualDetail: "18% pulp concentrate plus cane sugar.",
      smartName: "Fresh sliced seasonal mango or orange",
      smartG: 0,
      smartDetail: "Intact fruit fibre slows natural sugars and keeps you fuller."
    },
    {
      id: "malt-swap",
      category: "breakfast",
      usualName: "Chocolate malt milk mix (2 tbsp)",
      usualG: 16,
      usualDetail: "Four cubes of sugar before touching milk.",
      smartName: "Warm milk with pinch of pure cocoa & cardamom",
      smartG: 0,
      smartDetail: "Unsweetened cocoa adds flavour without malt extract syrups."
    },
    {
      id: "cereal-swap",
      category: "breakfast",
      usualName: "Frosted honey cereal (45 g bowl)",
      usualG: 15.8,
      usualDetail: "Refined flakes coated in glucose syrup.",
      smartName: "Rolled oats with sliced banana & peanuts",
      smartG: 0.4,
      smartDetail: "Steady slow-release oats with 5× more intact fibre."
    },
    {
      id: "yogurt-swap",
      category: "snacks",
      usualName: "Flavoured yogurt cup (100 g)",
      usualG: 14,
      usualDetail: "Added syrup and fruit flavouring.",
      smartName: "Plain thick curd + pomegranate seeds",
      smartG: 0,
      smartDetail: "Crisp crunch, live cultures, zero added syrup."
    },
    {
      id: "chips-swap",
      category: "snacks",
      usualName: "Masala wafers pack (50 g)",
      usualG: 1.5,
      usualDetail: "Refined starch, palm oil, ~460 mg sodium.",
      smartName: "Dry-roasted makhana or chana (30 g)",
      smartG: 0,
      smartDetail: "Crunchy, lightly spiced with turmeric and black pepper at home."
    },
    {
      id: "bar-swap",
      category: "after-school",
      usualName: "Sweetened cereal energy bar (40 g)",
      usualG: 13,
      usualDetail: "Bound with invert sugar & glucose syrup.",
      smartName: "1 banana + 8 roasted almonds",
      smartG: 0,
      smartDetail: "Real potassium, healthy fats, zero wrapper syrups."
    },
    {
      id: "ketchup-swap",
      category: "after-school",
      usualName: "Tomato ketchup (2 tbsp)",
      usualG: 7.5,
      usualDetail: "Nearly 2 hidden cubes inside a savoury dip.",
      smartName: "Fresh green coriander-mint chutney",
      smartG: 0,
      smartDetail: "Bright flavour with zero added sugar or thickeners."
    }
  ];

  function loadPlan() {
    try {
      const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
      if (!raw) return ["juice-swap", "yogurt-swap"];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return ["juice-swap", "yogurt-swap"];
    }
  }

  function savePlan(ids) {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(ids));
    } catch (e) {
      /* ignore storage quota issues */
    }
  }

  function initSwapsPage() {
    const ledger = document.getElementById("swap-ledger");
    if (!ledger) return;

    let selectedIds = loadPlan();
    let activeFilter = "all";

    const filterBtns = document.querySelectorAll("[data-swap-filter]");
    const countStat = document.getElementById("swap-plan-count");
    const savedCubesStat = document.getElementById("swap-saved-cubes");
    const savedGramsStat = document.getElementById("swap-saved-grams");

    const weeklyBeforeEl = document.getElementById("weekly-before-label");
    const weeklyAfterEl = document.getElementById("weekly-after-label");
    const weeklyBeforeTray = document.getElementById("weekly-before-tray");
    const weeklyAfterTray = document.getElementById("weekly-after-tray");
    const weeklySummary = document.getElementById("weekly-summary");
    const weeklyItemsList = document.getElementById("weekly-items-list");
    const copyBtn = document.getElementById("copy-plan-btn");
    const clearBtn = document.getElementById("clear-plan-btn");

    function renderLedger() {
      ledger.textContent = "";
      SWAPS_DATA.forEach(function (swap) {
        const savedG = round1(Math.max(0, swap.usualG - swap.smartG));
        const savedCubes = savedG / GRAMS_PER_CUBE;
        const inPlan = selectedIds.includes(swap.id);

        const row = document.createElement("article");
        row.className = "swap-spread";
        row.dataset.category = swap.category;
        if (activeFilter !== "all" && swap.category !== activeFilter) {
          row.hidden = true;
        }

        // Usual column
        const usualCol = document.createElement("div");
        usualCol.className = "swap-side-usual";
        const uLabel = document.createElement("div");
        uLabel.className = "swap-side-label";
        uLabel.textContent = "Usual choice · " + formatNum(swap.usualG) + " g sugar";
        const uTitle = document.createElement("h3");
        uTitle.className = "swap-item-name";
        uTitle.textContent = swap.usualName;
        const uCubes = document.createElement("div");
        uCubes.className = "cube-mini-row";
        renderMiniCubes(uCubes, swap.usualG, false);
        const uDesc = document.createElement("p");
        uDesc.className = "swap-item-detail";
        uDesc.textContent = swap.usualDetail;
        usualCol.appendChild(uLabel);
        usualCol.appendChild(uTitle);
        usualCol.appendChild(uCubes);
        usualCol.appendChild(uDesc);

        // Arrow
        const arrow = document.createElement("div");
        arrow.className = "swap-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";

        // Smart column
        const smartCol = document.createElement("div");
        smartCol.className = "swap-side-smart";
        const sLabel = document.createElement("div");
        sLabel.className = "swap-side-label";
        sLabel.textContent = "Smart swap · " + formatNum(swap.smartG) + " g free sugar";
        const sTitle = document.createElement("h3");
        sTitle.className = "swap-item-name";
        sTitle.textContent = swap.smartName;
        const sCubes = document.createElement("div");
        sCubes.className = "cube-mini-row";
        renderMiniCubes(sCubes, swap.smartG, true);
        const sDesc = document.createElement("p");
        sDesc.className = "swap-item-detail";
        sDesc.textContent = swap.smartDetail;
        smartCol.appendChild(sLabel);
        smartCol.appendChild(sTitle);
        smartCol.appendChild(sCubes);
        smartCol.appendChild(sDesc);

        // Action column
        const actionCol = document.createElement("div");
        actionCol.className = "swap-action-col";
        const savingText = document.createElement("div");
        savingText.className = "swap-saving-text";
        savingText.textContent = savedG > 0
          ? "Saves " + formatNum(savedCubes) + " cubes (" + formatNum(savedG) + " g)"
          : "Cuts oil & sodium";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = inPlan ? "btn btn-ink btn-sm" : "btn btn-outline btn-sm";
        btn.setAttribute("aria-pressed", String(inPlan));
        btn.textContent = inPlan ? "Added to plan" : "Add to plan";
        btn.addEventListener("click", function () {
          if (selectedIds.includes(swap.id)) {
            selectedIds = selectedIds.filter(function (id) { return id !== swap.id; });
            showToast("Removed from weekly tiffin plan.");
          } else {
            selectedIds.push(swap.id);
            showToast("Added " + swap.smartName + " to weekly plan.");
          }
          savePlan(selectedIds);
          renderLedger();
          renderSummary();
        });

        actionCol.appendChild(savingText);
        actionCol.appendChild(btn);

        row.appendChild(usualCol);
        row.appendChild(arrow);
        row.appendChild(smartCol);
        row.appendChild(actionCol);
        ledger.appendChild(row);
      });
    }

    function renderSummary() {
      const chosen = SWAPS_DATA.filter(function (s) { return selectedIds.includes(s.id); });
      const dayUsualG = round1(chosen.reduce(function (sum, s) { return sum + s.usualG; }, 0));
      const daySmartG = round1(chosen.reduce(function (sum, s) { return sum + s.smartG; }, 0));
      const weekUsualG = round1(dayUsualG * 5);
      const weekSmartG = round1(daySmartG * 5);
      const weekSavedG = round1(Math.max(0, weekUsualG - weekSmartG));
      const weekSavedCubes = weekSavedG / GRAMS_PER_CUBE;

      countStat.textContent = String(chosen.length);
      savedCubesStat.textContent = formatNum(weekSavedCubes);
      savedGramsStat.textContent = formatNum(weekSavedG) + " g";

      weeklyBeforeEl.textContent = formatNum(weekUsualG) + " g (" + formatNum(weekUsualG / GRAMS_PER_CUBE) + " cubes / 5 school days)";
      weeklyAfterEl.textContent = formatNum(weekSmartG) + " g (" + formatNum(weekSmartG / GRAMS_PER_CUBE) + " cubes / 5 school days)";

      renderMiniCubes(weeklyBeforeTray, weekUsualG, false);
      renderMiniCubes(weeklyAfterTray, weekSmartG, true);

      weeklyItemsList.textContent = "";
      if (!chosen.length) {
        weeklySummary.textContent = "Add swaps from the ledger above to calculate your 5-day school week savings.";
        const li = document.createElement("li");
        li.textContent = "No swaps selected yet.";
        weeklyItemsList.appendChild(li);
      } else {
        weeklySummary.textContent = "Keeping these " + chosen.length + " swaps across a 5-day school week skips " + formatNum(weekSavedCubes) + " cubes of free sugar.";
        chosen.forEach(function (s) {
          const li = document.createElement("li");
          const st = document.createElement("strong");
          st.textContent = s.smartName;
          li.appendChild(st);
          li.appendChild(document.createTextNode(" (instead of " + s.usualName + ")"));
          weeklyItemsList.appendChild(li);
        });
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.dataset.swapFilter;
        filterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        renderLedger();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        const chosen = SWAPS_DATA.filter(function (s) { return selectedIds.includes(s.id); });
        if (!chosen.length) {
          showToast("Add at least one swap before copying.");
          return;
        }
        const text = "Unwrapped Weekly Smart Swaps:\n" + chosen.map(function (s) {
          return "- " + s.smartName + " (replaces " + s.usualName + ")";
        }).join("\n");

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast("Shopping list copied to clipboard.");
          }).catch(function () {
            showToast("Selected " + chosen.length + " swaps ready in your plan.");
          });
        } else {
          showToast("Selected " + chosen.length + " swaps ready in your plan.");
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        selectedIds = [];
        savePlan(selectedIds);
        renderLedger();
        renderSummary();
        showToast("Cleared weekly tiffin plan.");
      });
    }

    renderLedger();
    renderSummary();
  }

  /* ==========================================================================
     ABOUT.HTML — Print Study Sheet & Local Myth Suggestion Form
     ========================================================================== */
  function initAboutPage() {
    const printBtn = document.getElementById("print-sheet-btn");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }

    const form = document.getElementById("suggest-myth-form");
    const list = document.getElementById("submitted-myths-list");
    const note = document.getElementById("form-status-note");
    if (!form || !list) return;

    function loadMyths() {
      try {
        const raw = window.localStorage.getItem(MYTHS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

    function saveMyths(items) {
      try {
        window.localStorage.setItem(MYTHS_STORAGE_KEY, JSON.stringify(items));
      } catch (e) {
        /* ignore */
      }
    }

    function renderMyths(items) {
      list.textContent = "";
      if (!items.length) {
        const empty = document.createElement("li");
        empty.textContent = "Your saved classroom myth ideas will appear here.";
        list.appendChild(empty);
        return;
      }
      items.forEach(function (entry) {
        const li = document.createElement("li");
        const st = document.createElement("strong");
        st.textContent = entry.claim;
        li.appendChild(st);
        const meta = document.createElement("span");
        meta.textContent = " — " + entry.category + (entry.product ? " · " + entry.product : "");
        li.appendChild(meta);
        list.appendChild(li);
      });
    }

    let entries = loadMyths();
    renderMyths(entries);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const claimInput = document.getElementById("myth-claim-input");
      const productInput = document.getElementById("myth-product-input");
      const catInput = document.getElementById("myth-category-input");

      const claim = (claimInput.value || "").trim();
      if (claim.length < 6) {
        note.textContent = "Please write a short claim or myth (at least 6 characters).";
        note.className = "field-hint verdict-myth";
        claimInput.focus();
        return;
      }

      entries.unshift({
        claim: claim,
        product: (productInput.value || "").trim(),
        category: catInput.value || "Snacks"
      });
      entries = entries.slice(0, 8);
      saveMyths(entries);
      renderMyths(entries);
      form.reset();
      note.textContent = "Saved locally on this browser for your next classroom review.";
      note.className = "field-hint verdict-good";
      showToast("Myth idea saved to your list.");
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initMobileNav();
    initReadingProgress();
    initImageFallbacks();

    initHomeVisualizer();
    initMythLedger();
    initMythQuiz();
    initLabelDissector();
    initCustomCalculator();
    initSugarAliasScanner();
    initSwapsPage();
    initAboutPage();
  });
})();
