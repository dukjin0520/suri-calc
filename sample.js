// 샘플 모드: 계산기 맛보기 제한
(function () {
  var LIMIT = 5;
  var KEY = "thunderpapa-sample-count";
  var banner = document.createElement("div");
  banner.textContent = "샘플 페이지입니다. 실제 업무용은 스토어 상품을 이용해 주세요.";
  banner.style.cssText = "background:#fff3cd;color:#664d03;text-align:center;padding:8px 12px;font-size:14px;border-bottom:1px solid #ffecb5;";
  document.body.insertBefore(banner, document.body.firstChild);

  function count() { return parseInt(localStorage.getItem(KEY) || "0", 10); }
  function lock() {
    document.querySelectorAll("input, select, button").forEach(function (el) {
      if (el.closest("a")) return;
      el.disabled = true;
    });
    var box = document.createElement("div");
    box.innerHTML = '<p style="margin:0 0 8px">샘플 사용 횟수를 다 썼습니다.</p>' +
      '<a href="https://smartstore.naver.com/thunderpapa" target="_blank" rel="noopener" style="font-weight:bold">썬더파파 스토어에서 정식 상품 보기</a>';
    box.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;border:2px solid #333;border-radius:12px;padding:24px;text-align:center;z-index:9999;box-shadow:0 8px 30px rgba(0,0,0,.25);max-width:90vw;";
    document.body.appendChild(box);
  }
  if (count() >= LIMIT) { lock(); return; }
  document.addEventListener("change", function (e) {
    if (e.target.matches("input, select")) {
      var n = count() + 1;
      localStorage.setItem(KEY, String(n));
      if (n >= LIMIT) lock();
    }
  });
  document.addEventListener("copy", function (e) { e.preventDefault(); });
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
})();
