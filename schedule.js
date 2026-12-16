"use strict";

(() => {
  const details = document.querySelector(".event-info .info");
  if (!details) return;

  const timeZone = "America/New_York";
  const local = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  });
  const shortMonth = new Intl.DateTimeFormat("en-US", { timeZone, month: "short" });
  const fullDate = new Intl.DateTimeFormat("en-US", { timeZone, dateStyle: "full" });
  const parts = (date) =>
    Object.fromEntries(local.formatToParts(date).map((part) => [part.type, +part.value]));

  function upcoming(now) {
    const { year, month } = parts(now);
    const dates = [];
    for (let m = month - 1; dates.length < 3; m++) {
      const weekday = new Date(Date.UTC(year, m, 1)).getUTCDay();
      const day = 15 + ((3 - weekday + 7) % 7);
      // At 18:00 UTC the New York clock reads 13:00 or 14:00, depending on DST.
      const probe = Date.UTC(year, m, day, 18);
      const start = new Date(probe + (18 - parts(probe).hour) * 3_600_000);
      if (start >= now) dates.push(start);
    }
    return dates;
  }

  function calendar(start) {
    const stamp = (date) =>
      date
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Guns Down Life Up//Family Support//EN",
      "BEGIN:VEVENT",
      "UID:gdlu-family-" + stamp(start) + "@gunsdownlifeup.org",
      "DTSTAMP:" + stamp(new Date()),
      "DTSTART:" + stamp(start),
      "DTEND:" + stamp(new Date(start.getTime() + 7_200_000)),
      "SUMMARY:Family support at Lincoln (tentative)",
      "STATUS:TENTATIVE",
      "LOCATION:Lincoln Hospital\\, 234 E 149th Street\\, Bronx\\, NY 10451",
      "DESCRIPTION:Ground floor conference room. Please confirm with Dr. Esther",
      "  D. Henry at 917-226-1320 before attending.",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
  }

  const picker = document.createElement("fieldset");
  picker.className = "schedule";
  picker.innerHTML = `
    <legend>Select a tentative date</legend>
    <p>Third Wednesday of each month · <span>6–8 PM ET</span></p>
    <div class="schedule-options"></div>
    <a class="schedule-save" download>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 12V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M7 3v4m10-4v4M3 10h18m-3 5v7m-3.5-3.5h7"/>
      </svg>
      <span></span>
    </a>`;
  const options = picker.querySelector(".schedule-options");
  const save = picker.querySelector(".schedule-save");
  let dates = [];
  let timer;
  let calendarUrl;

  function select(index) {
    const date = dates[index];
    options.style.setProperty("--slot", index);
    save.querySelector("span").textContent =
      `Add ${shortMonth.format(date)} ${date.getUTCDate()} to calendar`;
    save.setAttribute("aria-label", `Add ${fullDate.format(date)} to calendar (tentative, .ics download)`);
    save.download = "GDLU-family-support-" + date.toISOString().slice(0, 10) + ".ics";
    if (calendarUrl) URL.revokeObjectURL(calendarUrl);
    calendarUrl = URL.createObjectURL(new Blob([calendar(date)], { type: "text/calendar;charset=utf-8" }));
    save.href = calendarUrl;
  }

  function refresh() {
    const now = new Date();
    clearTimeout(timer);
    const nextDates = upcoming(now);
    timer = setTimeout(refresh, Math.min(nextDates[0] - now + 1000, 86_400_000));
    if (dates[0] >= now) return;
    const selected = dates[options.querySelector(":checked")?.value];
    const hadFocus = options.contains(document.activeElement);
    dates = nextDates;
    const index = Math.max(
      0,
      dates.findIndex((date) => +date === +selected),
    );
    options.innerHTML = dates
      .map(
        (date, i) => `
      <label>
        <input type="radio" name="gathering" value="${i}" aria-label="${fullDate.format(date)}"
               ${i === index ? "checked" : ""}>
        <span aria-hidden="true">${shortMonth.format(date)} ${date.getUTCFullYear()}</span>
        <strong aria-hidden="true">${date.getUTCDate()}</strong>
      </label>`,
      )
      .join("");
    select(index);
    if (hadFocus) options.querySelector(":checked").focus({ preventScroll: true });
  }

  refresh();
  options.addEventListener("change", (event) => select(Number(event.target.value)));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  details.before(picker);
})();
