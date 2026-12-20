(function () {
  "use strict";

  const nfInt = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf3 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  const WIRE_TABLE = [
    { size: "1.5", conduit: 10, exposed: 14, note: "일반 전등·소형 부하용 참고 (현장 콘센트 회로는 보통 2.5 mm² 이상 권장)" },
    { size: "2.5", conduit: 16, exposed: 20, note: "일반 콘센트·소형 전열기 표준 참고 규격" },
    { size: "4.0", conduit: 22, exposed: 26, note: "고용량 가전·소형 에어컨·인덕션 분기 회로 참고" },
    { size: "6.0", conduit: 30, exposed: 34, note: "대형 냉난방기·전기온수기·소형 분전반 참고" },
    { size: "10.0", conduit: 40, exposed: 46, note: "주택·상가 소형 주간선 및 고용량 단독 회로 참고" },
    { size: "16.0", conduit: 55, exposed: 62, note: "상업 시설 분전 간선 참고 (전압강하 검토 필수)" },
    { size: "25.0", conduit: 75, exposed: 82, note: "대형 설비 간선 참고 (전문가 설계 필수)" },
    { size: "35.0", conduit: 95, exposed: 102, note: "대형 설비 간선 참고 (전문가 설계 필수)" },
    { size: "50.0", conduit: 115, exposed: 124, note: "고용량 간선 참고 (전문가 설계 필수)" },
    { size: "70.0", conduit: 145, exposed: 158, note: "고용량 간선 참고 (전문가 설계 필수)" },
    { size: "95.0", conduit: 175, exposed: 192, note: "고용량 간선 참고 (전문가 설계 필수)" },
  ];

  const copySnapshots = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function readNumber(id) {
    const raw = byId(id).value.trim();
    if (raw === "") return NaN;
    return Number(raw);
  }

  function setError(errorId, message) {
    const el = byId(errorId);
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function clearChipSelection(target) {
    document.querySelectorAll('.chip[data-target="' + target + '"]').forEach((chip) => {
      chip.classList.remove("is-selected");
    });
  }

  function recommendPaintCans(liters) {
    const roundedTarget = Math.ceil(liters - 1e-9);
    if (roundedTarget <= 0) return "0 L";

    let n18 = Math.floor(roundedTarget / 18);
    let rem = roundedTarget - n18 * 18;

    if (rem >= 15) {
      n18 += 1;
      rem = 0;
    }

    let n4 = Math.floor(rem / 4);
    let n1 = rem - n4 * 4;

    if (n1 >= 4) {
      n4 += 1;
      n1 = 0;
    }

    const parts = [];
    if (n18 > 0) parts.push("18L × " + n18 + "통");
    if (n4 > 0) parts.push("4L × " + n4 + "통");
    if (n1 > 0) parts.push("1L × " + n1 + "통");

    const total = n18 * 18 + n4 * 4 + n1;
    return parts.join(" + ") + " (총 " + nfInt.format(total) + "L)";
  }

  /* 1. 전기 사용량·요금 추정 */
  function calcElectric() {
    const power = readNumber("elec-power");
    const hours = readNumber("elec-hours");
    const days = readNumber("elec-days");
    const rate = readNumber("elec-rate");

    if (!Number.isFinite(power) || power < 0) {
      setError("error-electric", "소비전력(W)은 0 이상의 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
      setError("error-electric", "하루 사용시간은 0 ~ 24시간 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 366) {
      setError("error-electric", "사용일수는 1 ~ 366일 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(rate) || rate < 0) {
      setError("error-electric", "적용 단가(원/kWh)는 0 이상의 숫자로 입력해 주세요.");
      return;
    }

    setError("error-electric", "");

    const dailyKwh = (power * hours) / 1000;
    const totalKwh = dailyKwh * days;
    const totalCost = totalKwh * rate;
    const dailyCost = dailyKwh * rate;
    const yearlyKwh = dailyKwh * 365;
    const yearlyCost = yearlyKwh * rate;

    byId("elec-out-kwh").textContent = nf2.format(totalKwh) + " kWh";
    byId("elec-out-cost").textContent = nfInt.format(Math.round(totalCost)) + " 원";
    byId("elec-out-daily-kwh").textContent = nf2.format(dailyKwh) + " kWh/일";
    byId("elec-out-daily-cost").textContent = nfInt.format(Math.round(dailyCost)) + " 원/일";
    byId("elec-out-yearly").textContent =
      nf2.format(yearlyKwh) + " kWh · " + nfInt.format(Math.round(yearlyCost)) + " 원";

    copySnapshots.electric = [
      "[전기 사용량·요금 추정]",
      "소비전력: " + nfInt.format(power) + " W / 하루 " + hours + "시간 / " + days + "일 / 단가 " + nfInt.format(rate) + "원/kWh",
      "예상 사용량: " + nf2.format(totalKwh) + " kWh",
      "예상 전력량요금: " + nfInt.format(Math.round(totalCost)) + " 원 (기본료·누진제·부가세 별도)",
    ].join("\n");
  }

  /* 2. 전선 굵기 참고 */
  function calcWire() {
    const current = readNumber("wire-current");
    const method = byId("wire-method").value;
    const factor = Number(byId("wire-factor").value) || 1.0;

    if (!Number.isFinite(current) || current <= 0) {
      setError("error-wire", "부하 전류(A)는 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (current > 1000) {
      setError("error-wire", "1,000A 이하의 저압 부하 전류를 입력해 주세요.");
      return;
    }

    setError("error-wire", "");

    const designCurrent = current * factor;
    const found = WIRE_TABLE.find((row) => designCurrent <= row[method]);
    const approxWatts = designCurrent * 220;

    if (found) {
      const limit = found[method];
      byId("wire-out-size").textContent = found.size + " mm²";
      byId("wire-out-design").textContent = nf1.format(designCurrent) + " A";
      byId("wire-out-ampacity").textContent = "최대 " + limit + " A 참고 (" + (method === "conduit" ? "매립" : "노출") + ")";
      byId("wire-out-breaker").textContent = "전선 허용전류 이하 (예: " + limit + " A 이하 검토)";
      byId("wire-out-watts").textContent = "약 " + nfInt.format(Math.round(approxWatts)) + " W (단상 220V·역률 1.0 가정)";
      byId("wire-out-warning").textContent =
        found.note +
        " · 배선 길이(전압강하), 주위온도, 다회로 묶음 보정계수, 차단기 정격에 따라 굵기가 달라질 수 있습니다. 실제 배선 시공은 반드시 유자격 전기기술자에게 의뢰하세요.";

      copySnapshots.wire = [
        "[전선 굵기 참고]",
        "입력 전류: " + nf1.format(current) + " A (적용 계수 ×" + factor + " → 설계 " + nf1.format(designCurrent) + " A)",
        "배선 조건: " + (method === "conduit" ? "전선관·벽체 매립 보수 기준" : "노출 배선 참고"),
        "권장 굵기(참고): " + found.size + " mm² (참고 허용전류 " + limit + " A 이하)",
        "※ 실제 시공·설계는 반드시 유자격 전기기술자 검토 필요",
      ].join("\n");
    } else {
      byId("wire-out-size").textContent = "전문 설계 필요";
      byId("wire-out-design").textContent = nf1.format(designCurrent) + " A";
      byId("wire-out-ampacity").textContent = "단일 표 기준 초과 (95 mm² 초과)";
      byId("wire-out-breaker").textContent = "전기기술사·면허 업체 정밀 검토";
      byId("wire-out-watts").textContent = "약 " + nfInt.format(Math.round(approxWatts)) + " W 이상";
      byId("wire-out-warning").textContent =
        "입력하신 설계 전류가 본 계산기의 간편 참고 범위(최대 " +
        (method === "conduit" ? "175 A" : "192 A") +
        ")를 초과했습니다. 고전류 간선은 병렬 배선, CV/트레이 포설, 단락전류 및 전압강하 계산을 포함한 전문 설계가 필수입니다.";

      copySnapshots.wire = [
        "[전선 굵기 참고]",
        "설계 적용 전류: " + nf1.format(designCurrent) + " A",
        "결과: 간편 참고 범위 초과 (전문가 정밀 설계 필수)",
      ].join("\n");
    }
  }

  /* 3. 조명 개수 */
  function calcLighting() {
    const area = readNumber("light-area");
    const lux = readNumber("light-lux");
    const lumen = readNumber("light-lumen");
    const uf = Number(byId("light-uf").value) || 0.6;
    const mf = Number(byId("light-mf").value) || 0.8;

    if (!Number.isFinite(area) || area <= 0) {
      setError("error-lighting", "방 면적(m²)은 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(lux) || lux <= 0) {
      setError("error-lighting", "목표 조도(lux)는 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(lumen) || lumen <= 0) {
      setError("error-lighting", "등기구 1개당 광속(lm)은 0보다 큰 숫자로 입력해 주세요.");
      return;
    }

    setError("error-lighting", "");

    const rawLm = area * lux;
    const totalLm = rawLm / (uf * mf);
    const exactCount = totalLm / lumen;
    const count = Math.ceil(exactCount - 1e-9);
    const actualLux = (count * lumen * uf * mf) / area;

    byId("light-out-count").textContent = nfInt.format(count) + " 개";
    byId("light-out-actual-lux").textContent = nfInt.format(Math.round(actualLux)) + " lux";
    byId("light-out-total-lm").textContent = nfInt.format(Math.round(totalLm)) + " lm";
    byId("light-out-raw-lm").textContent = nfInt.format(Math.round(rawLm)) + " lm";
    byId("light-out-exact").textContent = nf2.format(exactCount) + " 개";

    copySnapshots.lighting = [
      "[조명 개수 계산 결과]",
      "면적: " + area + " m² / 목표 조도: " + nfInt.format(lux) + " lux / 1등 광속: " + nfInt.format(lumen) + " lm",
      "조명률 " + uf.toFixed(2) + " · 유지율 " + mf.toFixed(2),
      "필요 조명 개수: " + nfInt.format(count) + " 개 (예상 평균 조도 약 " + nfInt.format(Math.round(actualLux)) + " lux)",
    ].join("\n");
  }

  /* 4. 실리콘 소요량 */
  function calcSilicone() {
    const length = readNumber("sil-length");
    const capacity = Number(byId("sil-capacity").value) || 300;
    const width = readNumber("sil-width");
    const depth = readNumber("sil-depth");
    const waste = readNumber("sil-waste");

    if (!Number.isFinite(length) || length <= 0) {
      setError("error-silicone", "총 줄눈 길이(m)는 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(depth) || depth <= 0) {
      setError("error-silicone", "줄눈 폭과 깊이(mm)는 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(waste) || waste < 0 || waste > 100) {
      setError("error-silicone", "여유율(%)은 0 ~ 100 사이로 입력해 주세요.");
      return;
    }

    setError("error-silicone", "");

    // 1 m * 1 mm * 1 mm = 100 cm * 0.1 cm * 0.1 cm = 1 cm^3 = 1 ml
    const rawMl = length * width * depth;
    const totalMl = rawMl * (1 + waste / 100);
    const exactCarts = totalMl / capacity;
    const count = Math.ceil(exactCarts - 1e-9);
    const perCartLength = capacity / (width * depth);

    byId("sil-out-count").textContent = nfInt.format(count) + " 개";
    byId("sil-out-total-ml").textContent = nfInt.format(Math.round(totalMl)) + " ml";
    byId("sil-out-raw-ml").textContent = nfInt.format(Math.round(rawMl)) + " ml";
    byId("sil-out-per-cart").textContent = "약 " + nf1.format(perCartLength) + " m (이론치)";
    byId("sil-out-exact").textContent = nf2.format(exactCarts) + " 개";

    copySnapshots.silicone = [
      "[실리콘 소요량 계산 결과]",
      "길이: " + length + " m / 규격: " + width + "×" + depth + " mm / 용량: " + capacity + " ml / 여유율: " + waste + "%",
      "여유 포함 총 용량: " + nfInt.format(Math.round(totalMl)) + " ml",
      "필요 카트리지 수: " + nfInt.format(count) + " 개",
    ].join("\n");
  }

  /* 5. 페인트 소요량 */
  function calcPaint() {
    const area = readNumber("paint-area");
    const coats = readNumber("paint-coats");
    const coverage = readNumber("paint-coverage");
    const waste = readNumber("paint-waste");

    if (!Number.isFinite(area) || area <= 0) {
      setError("error-paint", "도장 면적(m²)은 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(coats) || coats < 1 || coats > 20) {
      setError("error-paint", "칠 횟수는 1 ~ 20회 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(coverage) || coverage <= 0) {
      setError("error-paint", "1L당 도포 면적(m²/L)은 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(waste) || waste < 0 || waste > 100) {
      setError("error-paint", "여유율(%)은 0 ~ 100 사이로 입력해 주세요.");
      return;
    }

    setError("error-paint", "");

    const totalArea = area * coats;
    const rawLiters = totalArea / coverage;
    const totalLiters = rawLiters * (1 + waste / 100);
    const canText = recommendPaintCans(totalLiters);

    byId("paint-out-liters").textContent = nf2.format(totalLiters) + " L";
    byId("paint-out-total-area").textContent = nf1.format(totalArea) + " m²";
    byId("paint-out-raw").textContent = nf2.format(rawLiters) + " L";
    byId("paint-out-cans").textContent = canText;

    copySnapshots.paint = [
      "[페인트 소요량 계산 결과]",
      "면적: " + area + " m² × " + coats + "회 = " + nf1.format(totalArea) + " m² (도포면적 " + coverage + " m²/L, 여유율 " + waste + "%)",
      "필요 페인트: " + nf2.format(totalLiters) + " L",
      "권장 구매 구성: " + canText,
    ].join("\n");
  }

  /* 6. 타일 개수 */
  function calcTile() {
    const area = readNumber("tile-area");
    const waste = readNumber("tile-waste");
    const width = readNumber("tile-width");
    const height = readNumber("tile-height");
    const grout = readNumber("tile-grout");
    const perBoxRaw = byId("tile-per-box").value.trim();
    const perBox = perBoxRaw === "" ? 0 : Number(perBoxRaw);

    if (!Number.isFinite(area) || area <= 0) {
      setError("error-tile", "시공 면적(m²)은 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      setError("error-tile", "타일 가로·세로(mm)는 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(grout) || grout < 0 || grout > 50) {
      setError("error-tile", "줄눈 간격(mm)은 0 ~ 50mm 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(waste) || waste < 0 || waste > 100) {
      setError("error-tile", "여유율(%)은 0 ~ 100 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(perBox) || perBox < 0) {
      setError("error-tile", "박스당 매수는 0 이상의 숫자로 입력해 주세요.");
      return;
    }

    setError("error-tile", "");

    const onePureArea = (width / 1000) * (height / 1000);
    const oneEffectiveArea = ((width + grout) / 1000) * ((height + grout) / 1000);
    const exactBase = area / oneEffectiveArea;
    const baseCount = Math.ceil(exactBase - 1e-9);
    const totalCount = Math.ceil(exactBase * (1 + waste / 100) - 1e-9);
    const extraCount = totalCount - baseCount;
    const perM2 = 1 / oneEffectiveArea;

    byId("tile-out-total").textContent = nfInt.format(totalCount) + " 장";
    byId("tile-out-base").textContent = nfInt.format(baseCount) + " 장";
    byId("tile-out-extra").textContent = nfInt.format(extraCount) + " 장";
    byId("tile-out-per-m2").textContent = "약 " + nf1.format(perM2) + " 장/m²";
    byId("tile-out-one-area").textContent = nf3.format(onePureArea) + " m²";

    let boxText = "박스 매수 미입력";
    if (perBox > 0) {
      const boxes = Math.ceil(totalCount / perBox);
      boxText = nfInt.format(boxes) + " 박스";
    }
    byId("tile-out-boxes").textContent = boxText;

    copySnapshots.tile = [
      "[타일 개수 계산 결과]",
      "면적: " + area + " m² / 규격: " + width + "×" + height + " mm (줄눈 " + grout + " mm) / 여유율: " + waste + "%",
      "기본 장수: " + nfInt.format(baseCount) + " 장 / 여유 포함: " + nfInt.format(totalCount) + " 장",
      perBox > 0 ? "예상 주문 박스 수 (" + perBox + "장/박스): " + boxText : "박스당 매수 미입력",
    ].join("\n");
  }

  /* Bind Forms */
  function bindCalculator(key, handler) {
    const form = byId("form-" + key);
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      handler();
    });

    form.addEventListener("input", () => {
      clearChipSelection(key);
      handler();
    });

    form.addEventListener("change", () => {
      handler();
    });

    form.addEventListener("reset", () => {
      clearChipSelection(key);
      window.setTimeout(handler, 0);
    });

    handler();
  }

  bindCalculator("electric", calcElectric);
  bindCalculator("wire", calcWire);
  bindCalculator("lighting", calcLighting);
  bindCalculator("silicone", calcSilicone);
  bindCalculator("paint", calcPaint);
  bindCalculator("tile", calcTile);

  /* Preset Chips */
  document.querySelectorAll(".chip[data-target]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const target = chip.dataset.target;
      clearChipSelection(target);
      chip.classList.add("is-selected");

      if (target === "electric") {
        byId("elec-power").value = chip.dataset.power;
        byId("elec-hours").value = chip.dataset.hours;
        calcElectric();
      } else if (target === "wire") {
        byId("wire-current").value = chip.dataset.current;
        calcWire();
      } else if (target === "lighting") {
        byId("light-lux").value = chip.dataset.lux;
        calcLighting();
      } else if (target === "silicone") {
        byId("sil-width").value = chip.dataset.w;
        byId("sil-depth").value = chip.dataset.d;
        calcSilicone();
      } else if (target === "paint") {
        byId("paint-coverage").value = chip.dataset.coverage;
        calcPaint();
      } else if (target === "tile") {
        byId("tile-width").value = chip.dataset.w;
        byId("tile-height").value = chip.dataset.h;
        calcTile();
      }
    });
  });

  /* Copy Buttons */
  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  document.querySelectorAll(".btn-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = btn.dataset.copyTarget;
      const text = copySnapshots[target];
      if (!text) return;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_err) {
          copied = fallbackCopy(text);
        }
      } else {
        copied = fallbackCopy(text);
      }

      const original = btn.textContent;
      btn.textContent = copied ? "복사됨" : "복사 실패";
      window.setTimeout(() => {
        btn.textContent = original;
      }, 1500);
    });
  });

  /* Mobile Menu */
  const menuToggle = byId("menu-toggle");
  const primaryNav = byId("primary-nav");

  if (menuToggle && primaryNav) {
    const closeMenu = () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "메뉴 열기");
      primaryNav.classList.remove("is-open");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "메뉴 열기" : "메뉴 닫기");
      primaryNav.classList.toggle("is-open", !isOpen);
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  /* Active Nav Highlight */
  const navLinks = Array.from(document.querySelectorAll(".nav-list a"));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length === 0) return;
        const activeId = "#" + visible[0].target.id;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === activeId);
        });
      },
      {
        rootMargin: "-20% 0px -60% 0px",
        threshold: [0.1, 0.3, 0.6],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
  }
})();
