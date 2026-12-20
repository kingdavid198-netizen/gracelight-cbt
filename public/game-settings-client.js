// Play Games settings from the admin (Games settings page): times shown on the page,
// and a "switched off" card if the admin has turned this game off.
(function () {
  // Which game this page is, for the admin's on/off switch and timings.
  var PAGES = {
    "millionaire.html": "millionaire", "beat-the-clock.html": "clock", "challenge.html": "challenge",
    "map-quiz.html": "map", "three-lives.html": "lives", "daily-challenge.html": "daily"
  };
  var page = location.pathname.split("/").pop();
  var game = PAGES[page];

  function whenReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn();
  }

  function showSwitchedOff() {
    if (document.getElementById("playSignIn") || document.getElementById("playOff")) return;
    var box = document.createElement("div");
    box.id = "playOff";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.style.cssText = "position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:rgba(3,15,35,.82)";
    box.innerHTML =
      '<div style="max-width:380px;width:100%;background:#fff;color:#0f172a;border-radius:20px;padding:26px 22px;text-align:center;' +
      'font-family:Segoe UI,Roboto,Arial,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.4)">' +
      '<div style="font-size:42px">⏸️</div>' +
      '<h2 style="margin:8px 0 6px;font-size:22px">This game is switched off for now</h2>' +
      '<p style="margin:0 0 18px;color:#475569;line-height:1.5">Please check back later, or try one of the other games.</p>' +
      '<a href="games.html" style="display:block;padding:13px;border-radius:999px;background:#0B3D91;color:#fff;font-weight:700;text-decoration:none">See all games</a>' +
      "</div>";
    document.body.appendChild(box);
  }

  // Settings from the admin (CBT Management → Games). Pages can wait on window.GAME_SETTINGS.
  window.GAME_SETTINGS = fetch("/game/settings", { cache: "no-store", credentials: "same-origin" })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.success) return null;
      var mine = game && data.games ? data.games[game] : null;
      whenReady(function () {
        if (mine) {
          document.querySelectorAll("[data-game-seconds]").forEach(function (el) { el.textContent = mine.seconds; });
          if (!mine.enabled) showSwitchedOff();
        }
      });
      return data;
    })
    .catch(function () { return null; });

})();
