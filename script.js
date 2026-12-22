/* =======================================================
       JAVASCRIPT: EDIT HERE — ALL WEEKLY DATA LIVES BELOW
       ======================================================= -->   */
   
   /* ======================= EDIT HERE =======================
       DATA EDITING LOCATION: Update only the values in this object.
       The weekly and daily report content is controlled here.

       weekStart:
         First day of the challenge. Format: YYYY-MM-DD.
       weekEnd:
         Last day of the challenge. Format: YYYY-MM-DD.

       weeklyWinners:
         Add every member who completed at least 60 focused
         hours during this 7-day challenge. Enter names only.

       dailyDate:
         Date of the daily report. Format: YYYY-MM-DD.
       dailyAchievers:
         Add members who completed 9+ focused hours that day.
         Each entry uses: { name: "Name", hours: "9h 30m", note: "Optional" }
         The optional note can be a session label or anything short.

       Example:
         dailyAchievers: [
           { name: "Adnan", hours: "10h 15m" },
           { name: "Etquan", hours: "9h 30m", note: "Friday" }
         ]
       ======================================================= */
    const GRINDERS_WEEK_DATA = {
      weekStart: "2026-12-11",
      weekEnd: "2026-12-17",

      weeklyWinners: [
        "ETQUAN",
        "Gojo Satoru",
        "Manvita Hamsini",
        "Vira",
        "Moonbean",
        "Ibtisam Adnan",
      ],

      dailyDate: "2026-12-22",
      dailyAchievers: [
       { name: "Manvita", hours: "11h 7m", note: "12 sessions"},
       { name: "Md Aamir", hours: "10h 18m", note: "11 sessions"},
       { name: "Moonbean", hours: "9h", note: "9 sessions"}
      ]
    };

    /* =========================================================
       JAVASCRIPT: DATE FORMATTING & WINNER TIMELINE RENDERING
       ========================================================= */
    (() => {
      "use strict";

      const dateElement = document.getElementById("week-date");
      const winnerList = document.getElementById("winner-list");
      const dailyDateElement = document.getElementById("daily-date");
      const dailyList = document.getElementById("daily-list");
      const weeklyTab = document.getElementById("weekly-tab");
      const dailyTab = document.getElementById("daily-tab");
      const weeklyPanel = document.getElementById("weekly-panel");
      const dailyPanel = document.getElementById("daily-panel");
      const sparkleLayer = document.getElementById("sparkle-layer");

      const ICON_SPROUT = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-8"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6Z"/><path d="M12 16c0-3-2-5-6-5 0 3 2 5 6 5Z"/></svg>';
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

      // Format dates consistently without local timezone date shifts.
      function formatDate(value) {
        const parsed = new Date(`${value}T00:00:00Z`);
        if (!value || Number.isNaN(parsed.getTime())) return value || "Week dates not set";
        return new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC"
        }).format(parsed);
      }

      function renderDailyDate() {
        dailyDateElement.textContent = formatDate(GRINDERS_WEEK_DATA.dailyDate);
      }

      /* ===== PODIUM: ranked, Daily only ===== */
      function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== undefined) node.textContent = text; // member text is never parsed as HTML
        return node;
      }

      function renderBoard(target, entries, emptyTitle, emptyText) {
        target.replaceChildren();
        if (!entries.length) {
          const empty = el("div", "empty-state");
          empty.innerHTML = `<div class="empty-icon" aria-hidden="true">${ICON_SPROUT}</div>`;
          empty.append(el("strong", "", emptyTitle), el("p", "", emptyText));
          target.append(empty);
          return;
        }
        const podium = el("div", "podium");
        entries.slice(0, 3).forEach((entry, i) => {
          const slot = el("article", `slot slot-${i + 1}`);
          slot.append(el("div", "slot-rank", ["1st", "2nd", "3rd"][i]), el("div", "slot-name", entry.name));
          if (entry.note) slot.append(el("div", "slot-note", entry.note));
          slot.append(el("span", "badge", entry.badge));
          podium.append(slot);
        });
        target.append(podium);
        if (entries.length < 4) return;
        const ledger = el("div", "ledger");
        entries.slice(3).forEach((entry, i) => {
          const row = el("article", "ledger-row");
          const info = el("div", "ledger-info");
          info.append(el("div", "ledger-name", entry.name), el("div", "ledger-note", entry.note));
          const card = rankCard(i + 4);
          row.append(card, info, el("span", "badge", entry.badge));
          ledger.append(row);
          if (observer) observer.observe(card);
        });
        target.append(ledger);
      }

      /* ===== ANIMATED RANK CARDS: digit roll + spring settle ===== */
      function rankCard(number) {
        const card = el("span", "rank-card");
        card.setAttribute("role", "img");
        card.setAttribute("aria-label", `Number ${number}`);
        for (const d of String(number).padStart(2, "0")) {
          const digit = el("span", "digit");
          const strip = el("span", "strip");
          for (let step = -4; step <= 1; step++) strip.append(el("span", "", String((Number(d) + step + 10) % 10)));
          digit.setAttribute("aria-hidden", "true");
          digit.append(strip);
          card.append(digit);
        }
        return card;
      }

      const observer = "IntersectionObserver" in window ? new IntersectionObserver((items) => {
        items.filter((item) => item.isIntersecting).forEach(({ target }, order) => {
          observer.unobserve(target);
          if (reduceMotion.matches || !target.animate) return;
          const timing = { duration: 750, delay: order * 70, easing: "cubic-bezier(.22,1.3,.36,1)", fill: "backwards" };
          target.querySelectorAll(".strip").forEach((strip) =>
            strip.animate([{ transform: "translateY(0)" }, { transform: "translateY(-96px)" }], timing));
          target.animate([{ transform: "scale(.85)" }, { transform: "scale(1)" }], timing);
        });
      }, { threshold: 0.6 }) : null;

      const list = (value) => Array.isArray(value) ? value : [];

      // "10h 15m", "9:30" or "9.5" become minutes, so Daily ranks by time.
      function toMinutes(value) {
        const text = String(value ?? "");
        const clock = text.match(/^\s*(\d+):(\d+)/);
        if (clock) return clock[1] * 60 + Number(clock[2]);
        const h = text.match(/([\d.]+)\s*h/i), m = text.match(/(\d+)\s*m/i);
        if (h || m) return (h ? parseFloat(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
        return (parseFloat(text) || 0) * 60;
      }

      function renderDailyAchievers() {
        const entries = [...list(GRINDERS_WEEK_DATA.dailyAchievers)]
          .sort((a, b) => toMinutes(b.hours) - toMinutes(a.hours))
          .map((member) => ({
            name: String(member.name ?? "Unnamed member"),
            note: member.note ? String(member.note) : "Daily goal completed",
            badge: `${member.hours ?? "9h+"} focused`
          }));
        renderBoard(dailyList, entries, "No daily achievers listed yet.", "Today's report will appear here.");
      }

      function activateView(view) {
        const showWeekly = view === "weekly";
        weeklyPanel.hidden = !showWeekly;
        dailyPanel.hidden = showWeekly;
        weeklyTab.setAttribute("aria-selected", String(showWeekly));
        dailyTab.setAttribute("aria-selected", String(!showWeekly));
        weeklyTab.tabIndex = showWeekly ? 0 : -1;
        dailyTab.tabIndex = showWeekly ? -1 : 0;
      }

      weeklyTab.addEventListener("click", () => activateView("weekly"));
      dailyTab.addEventListener("click", () => activateView("daily"));
      [weeklyTab, dailyTab].forEach((tab) => {
        tab.addEventListener("keydown", (event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            const next = tab === weeklyTab ? dailyTab : weeklyTab;
            activateView(next === weeklyTab ? "weekly" : "daily");
            next.focus();
          }
        });
      });

      function renderDateRange() {
        dateElement.textContent =
          `${formatDate(GRINDERS_WEEK_DATA.weekStart)} – ${formatDate(GRINDERS_WEEK_DATA.weekEnd)}`;
      }

      /* ===== ROLL OF HONOUR: list order, no numbers ===== */
      function laurel() {
        let leaves = "";
        [105, 130, 155, 180, 205, 230].forEach((angle) => {
          const x = 52 + 36 * Math.cos(angle * Math.PI / 180);
          const y = 40 + 36 * Math.sin(angle * Math.PI / 180);
          [-35, 35].forEach((tilt) => {
            leaves += `<ellipse cx="${x}" cy="${y}" rx="8" ry="3" transform="rotate(${angle + 90 + tilt} ${x} ${y})"/>`;
          });
        });
        return `<svg class="laurel" viewBox="0 0 104 82" aria-hidden="true"><g>${leaves}</g><g transform="matrix(-1 0 0 1 104 0)">${leaves}</g><path d="M52 24l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/></svg>`;
      }

      function renderWinners() {
        const names = list(GRINDERS_WEEK_DATA.weeklyWinners);
        if (!names.length) {
          renderBoard(winnerList, [], "No weekly winners listed yet.", "Weekly achievements will appear here.");
          return;
        }
        const honour = el("div", "honour");
        honour.innerHTML = laurel();
        const roll = el("ul", "honour-names");
        names.forEach((name) => roll.append(el("li", "", String(name))));
        honour.append(
          el("h3", "honour-title", "Roll of Honour"),
          el("p", "honour-sub", "For completing 60 or more focused hours this week"),
          roll
        );
        winnerList.replaceChildren(honour);
      }

      /* ===== SPARKLES: waves raining from the top of the screen (weekly button) ===== */
      const colors = ["#e8aa42", "#e77e91", "#5b91c9", "#639c78", "#9275bd", "#ffd98d"];
      const shapes = [
        '<path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><circle cx="12" cy="12" r="3" style="fill:var(--b)"/>',
        '<path d="M6 1c10 5-4 12 7 21l5-2C8 13 22 7 11 0z"/>',
        '<path d="M12 1l8 11-8 11-8-11z"/><path d="M12 1l8 11h-8z" style="fill:var(--b)"/>',
        '<path d="M11 1h2v7h-2zM11 16h2v7h-2zM1 11h7v2H1zM16 11h7v2h-7z"/><path d="M5 4l4 4-1 1-4-4zM20 5l-4 4-1-1 4-4zM4 19l4-4 1 1-4 4zM19 20l-4-4 1-1 4 4z" style="fill:var(--b)"/>'
      ];
      const pick = (items) => items[Math.floor(Math.random() * items.length)];

      function sparkleBurst() {
        if (reduceMotion.matches) return;
        const width = window.innerWidth, height = window.innerHeight;
        while (sparkleLayer.childElementCount > 300) sparkleLayer.firstElementChild.remove();

        for (let i = 0; i < 220; i++) {
          const particle = el("span", "sparkle-particle");
          const size = 8 + Math.random() * (i % 9 ? 13 : 24);
          particle.style.width = particle.style.height = `${size}px`;
          particle.style.color = pick(colors);
          particle.style.setProperty("--b", pick(colors));
          particle.innerHTML = `<svg viewBox="0 0 24 24">${pick(shapes)}</svg>`;
          sparkleLayer.append(particle);

          const x0 = Math.random() * width;
          const sway = 12 + Math.random() * 36, phase = Math.random() * 6.28;
          const spin = (Math.random() - 0.5) * 900, flip = Math.random() * 900;
          const frames = Array.from({ length: 21 }, (_, step) => {
            const t = step / 20;
            const x = x0 + Math.sin(t * 9 + phase) * sway;
            const y = -40 + (height + 80) * Math.pow(t, 1.25);
            const scale = step === 0 ? 0.3 : step === 2 ? 1.35 : 1;
            return {
              transform: `translate(${x}px, ${y}px) rotateX(${flip * t}deg) rotateY(${flip * t * 0.6}deg) rotate(${spin * t}deg) scale(${scale})`,
              opacity: step === 0 ? 0 : t < 0.85 ? 1 : (1 - t) * 6
            };
          });
          const animation = particle.animate(frames, {
            duration: 2400 + Math.random() * 2000,
            delay: (i % 4) * 350 + Math.random() * 300,
            fill: "both"
          });
          animation.onfinish = animation.oncancel = () => particle.remove();
        }
      }

      document.getElementById("celebrate-btn").addEventListener("click", sparkleBurst);

      renderDateRange();
      renderWinners();
      renderDailyDate();
      renderDailyAchievers();
      activateView("weekly");
    })();
