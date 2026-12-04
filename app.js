/* ===== CẤU HÌNH ===== */
var CONFIG = {
  FIXTURES_URL: "fixtures.json",   // đổi thành API/endpoint của bạn (cùng định dạng JSON)
  LOGO_BASE: "logos/",             // thư mục chứa logo; logo dạng URL đầy đủ thì dùng thẳng
  REFRESH_SECONDS: 60,             // tự tải lại lịch mỗi 60 giây (0 = tắt)
  HIDE_AFTER_MINUTES: 180,         // ẩn trận đã bắt đầu quá 180 phút (0 = không ẩn)
  LINK: "https://dutdiemtv.vercel.app"
};

var DAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/* ?theme=dark hoặc ?theme=light để ép giao diện khi nhúng iframe */
var theme = new URLSearchParams(location.search).get("theme");
if (theme === "dark" || theme === "light") document.documentElement.setAttribute("data-theme", theme);

document.getElementById("open-link").href = CONFIG.LINK;
document.getElementById("foot-link").href = CONFIG.LINK;

var listEl = document.getElementById("list");

function pad(x) { return (x < 10 ? "0" : "") + x; }

/* Giờ UTC -> giờ Việt Nam (UTC+7, không có giờ mùa hè) */
function when(iso) {
  var v = new Date(new Date(iso).getTime() + 7 * 3600000);
  return DAYS[v.getUTCDay()] + ", " + pad(v.getUTCDate()) + "/" + pad(v.getUTCMonth() + 1) +
         " · " + pad(v.getUTCHours()) + ":" + pad(v.getUTCMinutes());
}

function logoSrc(v) {
  return /^(https?:)?\/\//.test(v) || v.charAt(0) === "/" ? v : CONFIG.LOGO_BASE + v;
}

/* Thử tải logo; không có hoặc lỗi thì gọi fallback() */
function withLogo(box, logo, fallback) {
  if (!logo) { fallback(); return; }
  var img = document.createElement("img");
  img.alt = "";
  img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); fallback(); };
  img.src = logoSrc(logo);
  box.appendChild(img);
}

function badge(t) {
  var box = document.createElement("div");
  box.className = "badge";
  withLogo(box, t.logo, function () {
    var b = document.createElement("b");
    b.style.background = t.c || "#555";
    b.textContent = t.s || "";
    box.appendChild(b);
  });
  return box;
}

function team(t) {
  var row = document.createElement("div");
  row.className = "team";
  var name = document.createElement("span");
  name.textContent = t.n;
  row.appendChild(badge(t));
  row.appendChild(name);
  return row;
}

function setCompetition(c) {
  c = c || {};
  document.getElementById("comp-name").textContent = c.name || "";
  var box = document.getElementById("comp-logo");
  box.textContent = "";
  box.style.background = "";
  withLogo(box, c.logo, function () {
    box.textContent = c.initials || "";
    box.style.background = c.color || "#d20515";
    box.style.color = "#fff";
  });
}

function render(data) {
  setCompetition(data.competition);
  var cutoff = Date.now() - CONFIG.HIDE_AFTER_MINUTES * 60000;
  var items = (data.fixtures || [])
    .filter(function (m) { return CONFIG.HIDE_AFTER_MINUTES <= 0 || new Date(m.utc).getTime() >= cutoff; })
    .sort(function (a, b) { return new Date(a.utc) - new Date(b.utc); });

  listEl.textContent = "";
  if (!items.length) {
    var empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Chưa có trận sắp diễn ra.";
    listEl.appendChild(empty);
    return;
  }
  items.forEach(function (m) {
    var el = document.createElement("div");
    el.className = "match";
    var w = document.createElement("div");
    w.className = "when";
    w.textContent = when(m.utc);
    el.appendChild(w);
    el.appendChild(team(m.home));
    el.appendChild(team(m.away));
    listEl.appendChild(el);
  });
}

function load() {
  fetch(CONFIG.FIXTURES_URL, { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () {
      if (!listEl.children.length) {
        var err = document.createElement("div");
        err.className = "empty";
        err.textContent = "Không tải được lịch thi đấu.";
        listEl.appendChild(err);
      }
    });
}

load();
if (CONFIG.REFRESH_SECONDS > 0) setInterval(load, CONFIG.REFRESH_SECONDS * 1000);
