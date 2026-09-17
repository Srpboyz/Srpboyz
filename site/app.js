(function () {
  var USERNAME = "Srpboyz";
  var YOMU_URL = `https://api.github.com/repos/${USERNAME}/Yomu`;

  var LANG_COLORS = {
    Python: "#3572A5", Rust: "#dea584", "C++": "#f34b7d",
    TypeScript: "#3178c6", JavaScript: "#f1e05a"
  };

  var grid = document.getElementById("repo-grid");
  var counter = document.getElementById("repo-count");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function timeAgo(iso) {
    var days = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (days < 1) return "updated today";
    if (days === 1) return "updated yesterday";
    if (days < 30) return "updated " + days + "d ago";
    if (days < 365) return "updated " + Math.floor(days / 30) + "mo ago";
    return "updated " + Math.floor(days / 365) + "y ago";
  }

  function showState(html) {
    grid.className = "";
    grid.innerHTML = '<div class="repo-state">' + html + "</div>";
  }

  function renderRepos(repos) {
    grid.className = "repo-grid";
    grid.innerHTML = repos.map(function (r) {
      var color = LANG_COLORS[r.language] || "var(--muted)";
      var meta = [];
      if (r.language) {
        meta.push('<span class="lang"><span class="lang-dot" style="background:' +
          color + '"></span>' + esc(r.language) + "</span>");
      }
      if (r.stargazers_count > 0) meta.push("<span>★ " + r.stargazers_count + "</span>");
      if (r.pushed_at) meta.push("<span>" + timeAgo(r.pushed_at) + "</span>");

      var desc = r.description
        ? '<p class="repo-desc">' + esc(r.description) + "</p>"
        : '<p class="repo-desc empty">No description yet.</p>';

      return '<a class="repo" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">' +
        '<h3 class="repo-name">' + esc(r.name) +
        "</h3>" + desc +
        '<div class="repo-meta">' + meta.join("") + "</div></a>";
    }).join("");

    counter.textContent = repos.length + " other " + (repos.length === 1 ? "repo" : "repos");
  }

  function getJSON(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  function getCommitCount() {
    return fetch(`${YOMU_URL}/commits?per_page=1`)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        var link = res.headers.get("Link") || "";
        var match = link.match(/[?&]page=(\d+)>; rel="last"/);
        return match ? Number(match[1]) : 1;
      });
  }

  function renderYomuStats(repo, commitCount) {
    document.getElementById("yomu-stars").textContent = repo.stargazers_count;
    document.getElementById("yomu-commits").textContent = commitCount;
  }

  Promise.all([getJSON(YOMU_URL), getCommitCount()])
    .then(function (result) {
      renderYomuStats(result[0], result[1]);
    })
    .catch(function (error) {
      console.error("Couldn't load Yomu stats", error);
    });

  getJSON(`https://api.github.com/users/${USERNAME}/repos?sort=pushed&per_page=100`)
    .then(function (data) {
      var repos = data.filter(function (r) {
        if (r.private || r.archived) return false;
        if (r.fork) return false; // filter out forks
        var n = r.name.toLowerCase();
        if (n === USERNAME.toLowerCase()) return false; // filter out the user repo
        if (n === "yomu") return false; // filter out the featured repo
        return true;
      }).sort((a, b) => a.name.localeCompare(b.name));

      if (!repos.length) {
        showState("Nothing else public right now. " +
          '<a href="https://github.com/' + USERNAME + '" target="_blank" rel="noopener">Check GitHub ↗</a>');
        counter.textContent = "—";
        return;
      }
      renderRepos(repos);
    })
    .catch(function () {
      showState("Couldn't reach GitHub just now. " +
        '<a href="https://github.com/' + USERNAME + '?tab=repositories" target="_blank" rel="noopener">See the repos directly ↗</a>');
      counter.textContent = "—";
    });
})();
