
/* ==========================================
   ITUNz CALENDAR
   Created by ITUNz Labs
   Plan Your Time. Own Your Future.
========================================== */

// 1. APPLICATION DATA

const $ = (id) => document.getElementById(id);

let currentDate = new Date();
let currentView = "month";
let currentPage = "calendar";
let events = loadEvents();
let selectedEventId = null;
let searchQuery = "";

function loadEvents() {
    try {
        const saved = JSON.parse(localStorage.getItem("itunzEvents") || "[]");

        if (!Array.isArray(saved)) return [];

        return saved
            .filter(event => event && event.title && event.date)
            .map(event => ({
                ...event,
                id: String(event.id || Date.now() + Math.random()),
                title: String(event.title),
                description: String(event.description || ""),
                date: String(event.date),
                startTime: String(event.startTime || ""),
                endTime: String(event.endTime || ""),
                category: String(event.category || "Personal"),
                reminder: Boolean(event.reminder)
            }));
    } catch {
        return [];
    }
}

function saveEvents() {
    try {
        localStorage.setItem("itunzEvents", JSON.stringify(events));
        return true;
    } catch {
        alert("Unable to save events. Your browser storage may be full or unavailable.");
        return false;
    }
}

// 2. DATE HELPERS

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const date = parseDate(value);
    return dateKey(date) === value;
}

function sameDate(a, b) {
    return dateKey(a) === dateKey(b);
}

function formatDate(value) {
    return parseDate(value).toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function monthName(date) {
    return date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// 3. CALENDAR NAVIGATION

function changeDate(amount) {
    if (currentView === "year") {
        currentDate.setFullYear(currentDate.getFullYear() + amount);
    } else if (currentView === "month") {
        const originalDay = currentDate.getDate();

        currentDate.setDate(1);
        currentDate.setMonth(currentDate.getMonth() + amount);

        const lastDay = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() + 1,
            0
        ).getDate();

        currentDate.setDate(Math.min(originalDay, lastDay));
    } else if (currentView === "week") {
        currentDate.setDate(currentDate.getDate() + amount * 7);
    } else {
        currentDate.setDate(currentDate.getDate() + amount);
    }

    renderCalendar();
}

function goToToday() {
    currentDate = new Date();
    renderCalendar();
}

// 4. CALENDAR RENDERING

function renderCalendar() {
    if (currentView === "month") {
        renderMonth();
    } else if (currentView === "week") {
        renderWeek();
    } else if (currentView === "day") {
        renderDay();
    } else {
        renderYear();
    }

    updateCalendarTitle();
    updateViewButtons();
}

function updateCalendarTitle() {
    const title = $("calendarTitle");

    if (currentView === "year") {
        title.textContent = currentDate.getFullYear();
    } else if (currentView === "day") {
        title.textContent = formatDate(dateKey(currentDate));
    } else if (currentView === "week") {
        const start = new Date(currentDate);
        start.setDate(start.getDate() - start.getDay());

        const end = new Date(start);
        end.setDate(start.getDate() + 6);

        title.textContent =
            `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    } else {
        title.textContent = monthName(currentDate);
    }
}

function updateViewButtons() {
    document.querySelectorAll(".view-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.view === currentView
        );
    });
}

// 5. MONTH VIEW

function renderMonth() {
    const grid = $("calendarGrid");

    grid.className = "calendar-grid";
    grid.style.gridTemplateColumns = "repeat(7, minmax(0, 1fr))";
    grid.innerHTML = "";

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("div");
        empty.className = "empty-day";
        grid.appendChild(empty);
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(year, month, day);
        const key = dateKey(date);
        const cell = document.createElement("div");

        if (sameDate(date, today)) {
            cell.classList.add("today");
        }

        const number = document.createElement("div");
        number.className = "day-number";
        number.textContent = day;

        cell.appendChild(number);

        getFilteredEvents()
            .filter(event => event.date === key)
            .forEach(event => {
                const label = document.createElement("button");

                label.className = "calendar-event";
                label.dataset.category = event.category;
                label.textContent =
                    (event.startTime ? event.startTime + " " : "") +
                    event.title;

                label.title = event.title;

                label.addEventListener("click", e => {
                    e.stopPropagation();
                    showEventDetails(event.id);
                });

                cell.appendChild(label);
            });

        cell.addEventListener("click", () => {
            openEventForm(null, key);
        });

        grid.appendChild(cell);
    }
}

// 6. WEEK VIEW

function renderWeek() {
    const grid = $("calendarGrid");

    grid.className = "calendar-grid";
    grid.style.gridTemplateColumns = "repeat(7, minmax(0, 1fr))";
    grid.innerHTML = "";

    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());

    for (let i = 0; i < 7; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i);

        const key = dateKey(date);
        const cell = document.createElement("div");

        if (sameDate(date, new Date())) {
            cell.classList.add("today");
        }

        const number = document.createElement("div");
        number.className = "day-number";
        number.textContent = date.toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric"
        });

        cell.appendChild(number);

        getFilteredEvents()
            .filter(event => event.date === key)
            .forEach(event => {
                const button = document.createElement("button");

                button.className = "calendar-event";
                button.dataset.category = event.category;
                button.textContent =
                    (event.startTime ? event.startTime + " " : "") +
                    event.title;

                button.addEventListener("click", e => {
                    e.stopPropagation();
                    showEventDetails(event.id);
                });

                cell.appendChild(button);
            });

        cell.addEventListener("click", () => {
            openEventForm(null, key);
        });

        grid.appendChild(cell);
    }
}

// 7. DAY VIEW

function renderDay() {
    const grid = $("calendarGrid");

    grid.className = "calendar-grid";
    grid.style.gridTemplateColumns = "1fr";
    grid.innerHTML = "";

    const key = dateKey(currentDate);

    const heading = document.createElement("div");
    heading.style.minHeight = "auto";
    heading.style.fontWeight = "bold";
    heading.textContent = formatDate(key);

    grid.appendChild(heading);

    const dayEvents = getFilteredEvents()
        .filter(event => event.date === key)
        .sort((a, b) =>
            (a.startTime || "").localeCompare(b.startTime || "")
        );

    if (dayEvents.length === 0) {
        const empty = document.createElement("div");
        empty.style.minHeight = "auto";
        empty.textContent = "No events scheduled for this day.";
        grid.appendChild(empty);
    }

    dayEvents.forEach(event => {
        const item = document.createElement("div");

        item.style.minHeight = "auto";
        item.style.cursor = "pointer";

        item.innerHTML = `
            <strong>${escapeHTML(event.title)}</strong>
            <p>${escapeHTML(event.startTime || "No time set")}</p>
            <p>${escapeHTML(event.category)}</p>
        `;

        item.addEventListener("click", () => {
            showEventDetails(event.id);
        });

        grid.appendChild(item);
    });
}

// 8. YEAR VIEW

function renderYear() {
    const grid = $("calendarGrid");

    grid.className = "calendar-grid";
    grid.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
    grid.innerHTML = "";

    const year = currentDate.getFullYear();

    for (let month = 0; month < 12; month++) {
        const card = document.createElement("div");

        card.style.minHeight = "170px";
        card.style.padding = "12px";
        card.style.cursor = "pointer";

        const title = document.createElement("strong");
        title.textContent = new Date(year, month, 1)
            .toLocaleDateString("en-US", { month: "long" });

        card.appendChild(title);

        const totalDays = new Date(year, month + 1, 0).getDate();
        const firstDay = new Date(year, month, 1).getDay();

        const mini = document.createElement("div");

        mini.style.display = "grid";
        mini.style.gridTemplateColumns = "repeat(7, 1fr)";
        mini.style.gap = "3px";
        mini.style.marginTop = "12px";
        mini.style.fontSize = "10px";

        for (let i = 0; i < firstDay; i++) {
            mini.appendChild(document.createElement("span"));
        }

        for (let day = 1; day <= totalDays; day++) {
            const span = document.createElement("span");

            span.textContent = day;
            span.style.textAlign = "center";

            const key = dateKey(new Date(year, month, day));

            if (getFilteredEvents().some(event => event.date === key)) {
                span.style.color = "#3157d5";
                span.style.fontWeight = "bold";
            }

            mini.appendChild(span);
        }

        card.appendChild(mini);

        card.addEventListener("click", () => {
            currentDate = new Date(year, month, 1);
            currentView = "month";
            renderCalendar();
        });

        grid.appendChild(card);
    }
}

// 9. EVENT FORM

function openEventForm(id = null, date = null) {
    $("eventForm").reset();

    $("eventId").value = id || "";

    $("modalTitle").textContent =
        id ? "Edit Event" : "Create New Event";

    const event = id
        ? events.find(item => item.id === String(id))
        : null;

    $("eventName").value = event?.title || "";
    $("eventDescription").value = event?.description || "";
    $("eventDate").value = event?.date || date || dateKey(currentDate);
    $("startTime").value = event?.startTime || "";
    $("endTime").value = event?.endTime || "";
    $("eventCategory").value = event?.category || "Personal";
    $("eventReminder").checked = event?.reminder || false;

    $("eventModal").classList.add("show");
}

function closeEventForm() {
    $("eventModal").classList.remove("show");
}

// 10. SAVE AND EDIT EVENTS

$("eventForm").addEventListener("submit", e => {
    e.preventDefault();

    const id = $("eventId").value;
    const title = $("eventName").value.trim();
    const description = $("eventDescription").value.trim();
    const date = $("eventDate").value;
    const startTime = $("startTime").value;
    const endTime = $("endTime").value;

    if (!title || !isValidDate(date)) {
        alert("Please enter a valid event title and date.");
        return;
    }

    if (startTime && endTime && endTime < startTime) {
        alert("End time cannot be earlier than start time.");
        return;
    }

    const eventData = {
        id: id || String(Date.now()),
        title,
        description,
        date,
        startTime,
        endTime,
        category: $("eventCategory").value,
        reminder: $("eventReminder").checked
    };

    if (id) {
        events = events.map(event =>
            event.id === String(id) ? eventData : event
        );
    } else {
        events.push(eventData);
    }

    if (!saveEvents()) return;

    closeEventForm();
    refreshApp();

    if (eventData.reminder) {
        requestNotificationPermission();
    }
});

// 11. EVENT DETAILS

function showEventDetails(id) {
    const event = events.find(item => item.id === String(id));

    if (!event) return;

    selectedEventId = String(id);

    $("eventDetails").innerHTML = `
        <h3>${escapeHTML(event.title)}</h3>
        <p><strong>Date:</strong> ${escapeHTML(formatDate(event.date))}</p>
        <p><strong>Time:</strong> ${escapeHTML(event.startTime || "Not specified")}</p>
        <p><strong>End:</strong> ${escapeHTML(event.endTime || "Not specified")}</p>
        <p><strong>Category:</strong> ${escapeHTML(event.category)}</p>
        <p><strong>Description:</strong> ${escapeHTML(event.description || "No description")}</p>
        <p><strong>Reminder:</strong> ${event.reminder ? "Enabled" : "Disabled"}</p>
    `;

    $("detailsModal").classList.add("show");
}

function closeDetails() {
    $("detailsModal").classList.remove("show");
}

$("editEventBtn").addEventListener("click", () => {
    if (!selectedEventId) return;

    const id = selectedEventId;

    closeDetails();
    openEventForm(id);
});

$("deleteEventBtn").addEventListener("click", () => {
    if (!selectedEventId) return;

    if (!confirm("Are you sure you want to delete this event?")) {
        return;
    }

    events = events.filter(event => event.id !== selectedEventId);

    saveEvents();
    closeDetails();
    refreshApp();
});

// 12. SEARCH EVENTS

function getFilteredEvents() {
    const search = searchQuery.toLowerCase();

    return events.filter(event =>
        String(event.title || "").toLowerCase().includes(search) ||
        String(event.description || "").toLowerCase().includes(search) ||
        String(event.category || "").toLowerCase().includes(search)
    );
}

$("searchInput").addEventListener("input", e => {
    searchQuery = e.target.value.trim();

    if (currentPage !== "calendar") {
        showPage("calendar");
    }

    renderCalendar();
});

// 13. UPCOMING EVENTS

function renderUpcoming() {
    const container = $("upcomingEvents");
    container.innerHTML = "";

    const today = dateKey(new Date());

    const upcoming = getFilteredEvents()
        .filter(event => event.date >= today)
        .sort((a, b) =>
            (a.date + a.startTime).localeCompare(b.date + b.startTime)
        );

    if (upcoming.length === 0) {
        container.textContent = "No upcoming events.";
        return;
    }

    upcoming.forEach(event => {
        container.appendChild(createEventCard(event));
    });
}

// 14. TODAY'S EVENTS

function renderToday() {
    const container = $("todayEvents");
    container.innerHTML = "";

    const today = dateKey(new Date());

    const todayEvents = getFilteredEvents()
        .filter(event => event.date === today)
        .sort((a, b) =>
            (a.startTime || "").localeCompare(b.startTime || "")
        );

    if (todayEvents.length === 0) {
        container.textContent = "You have no events scheduled today.";
        return;
    }

    todayEvents.forEach(event => {
        container.appendChild(createEventCard(event));
    });
}

function createEventCard(event) {
    const card = document.createElement("div");
    card.className = "event-item";

    const title = document.createElement("h3");
    title.textContent = event.title;

    const date = document.createElement("p");
    date.textContent = formatDate(event.date);

    const time = document.createElement("p");
    time.textContent = event.startTime || "Time not specified";

    const category = document.createElement("p");
    category.textContent = event.category;

    card.append(title, date, time, category);

    card.addEventListener("click", () => {
        showEventDetails(event.id);
    });

    return card;
}

// 15. PAGE NAVIGATION

function showPage(page) {
    currentPage = page;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active-page");
    });

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.remove("active");
    });

    if (page === "calendar") {
        $("calendarPage").classList.add("active-page");
        $("pageTitle").textContent = "My Calendar";
        $("calendarPage").querySelector(".calendar-toolbar").style.display = "";
        renderCalendar();
    }

    if (page === "upcoming") {
        $("upcomingPage").classList.add("active-page");
        $("pageTitle").textContent = "Upcoming Events";
        renderUpcoming();
    }

    if (page === "today") {
        $("todayPage").classList.add("active-page");
        $("pageTitle").textContent = "Today's Schedule";
        renderToday();
    }

    if (page === "settings") {
        $("settingsPage").classList.add("active-page");
        $("pageTitle").textContent = "Settings";
    }

    const nav = document.querySelector(
        `.nav-link[data-page="${page}"]`
    );

    if (nav) nav.classList.add("active");
}

document.querySelectorAll(".nav-link[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

$("settingsBtn").addEventListener("click", () => {
    showPage("settings");
});

// 16. VIEW SELECTION

document.querySelectorAll(".view-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentView = button.dataset.view;
        renderCalendar();
    });
});

// 17. THEME SETTINGS

function toggleTheme() {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    try {
        localStorage.setItem("itunzTheme", dark ? "dark" : "light");
    } catch {
        console.warn("Theme preference could not be saved.");
    }
}

function loadTheme() {
    try {
        const theme = localStorage.getItem("itunzTheme");
        document.body.classList.toggle("dark", theme === "dark");
    } catch {
        document.body.classList.remove("dark");
    }
}

$("themeBtn").addEventListener("click", toggleTheme);
$("mobileThemeBtn").addEventListener("click", toggleTheme);
$("settingsThemeBtn").addEventListener("click", toggleTheme);

// 18. EXPORT EVENTS

$("exportBtn").addEventListener("click", () => {
    const file = new Blob(
        [JSON.stringify(events, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ITUNz-Calendar-Events.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// 19. IMPORT EVENTS

$("importBtn").addEventListener("click", () => {
    $("importFile").click();
});

$("importFile").addEventListener("change", async e => {
    const file = e.target.files[0];

    if (!file) return;

    try {
        const imported = JSON.parse(await file.text());

        if (!Array.isArray(imported)) {
            throw new Error("Invalid file");
        }

        const valid = imported.every(event =>
            event &&
            typeof event.title === "string" &&
            event.title.trim() &&
            typeof event.date === "string" &&
            isValidDate(event.date)
        );

        if (!valid) {
            throw new Error("Invalid event data");
        }

        const existingIds = new Set(
            events.map(event => String(event.id))
        );

        const cleanedEvents = imported.map(event => {
            let id = String(event.id || "");

            if (!id || existingIds.has(id)) {
                id = String(Date.now()) + Math.random();
            }

            existingIds.add(id);

            return {
                id,
                title: event.title.trim(),
                description: String(event.description || ""),
                date: event.date,
                startTime: String(event.startTime || ""),
                endTime: String(event.endTime || ""),
                category: String(event.category || "Personal"),
                reminder: Boolean(event.reminder)
            };
        });

        events.push(...cleanedEvents);

        if (!saveEvents()) return;

        refreshApp();
        alert("Events imported successfully!");

    } catch {
        alert("Unable to import this file. Please check its format.");
    }

    e.target.value = "";
});

// 20. EVENT REMINDERS

function requestNotificationPermission() {
    if (!("Notification" in window)) {
        alert("Notifications are not supported by this browser.");
        return;
    }

    if (Notification.permission === "default") {
        Notification.requestPermission();
    }
}

function checkReminders() {
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const now = new Date();

    events.forEach(event => {
        if (!event.reminder || !event.startTime) return;

        const eventDate = parseDate(event.date);
        const [hours, minutes] = event.startTime.split(":").map(Number);

        eventDate.setHours(hours, minutes, 0, 0);

        const difference = eventDate.getTime() - now.getTime();

        const reminderKey =
            `itunzReminder_${event.id}_${event.date}_${event.startTime}`;

        if (
            difference <= 5 * 60 * 1000 &&
            difference > 0
        ) {
            try {
                if (localStorage.getItem(reminderKey)) return;

                new Notification("ITUNz Calendar Reminder", {
                    body: `${event.title} starts in 5 minutes!`
                });

                localStorage.setItem(reminderKey, "sent");
            } catch {
                console.warn("Reminder could not be displayed.");
            }
        }
    });
}

// 21. BUTTON CONNECTIONS

$("addEventBtn").addEventListener("click", () => {
    openEventForm();
});

$("closeModalBtn").addEventListener("click", closeEventForm);
$("cancelBtn").addEventListener("click", closeEventForm);
$("closeDetailsBtn").addEventListener("click", closeDetails);

$("todayBtn").addEventListener("click", goToToday);

$("prevBtn").addEventListener("click", () => {
    changeDate(-1);
});

$("nextBtn").addEventListener("click", () => {
    changeDate(1);
});

// Close modals when clicking outside their content

$("eventModal").addEventListener("click", e => {
    if (e.target === $("eventModal")) {
        closeEventForm();
    }
});

$("detailsModal").addEventListener("click", e => {
    if (e.target === $("detailsModal")) {
        closeDetails();
    }
});

// 22. APP REFRESH

function refreshApp() {
    renderCalendar();
    renderUpcoming();
    renderToday();
}

// 23. START APPLICATION

function startApp() {
    loadTheme();

    $("currentDateLabel").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    renderCalendar();
    renderUpcoming();
    renderToday();

    checkReminders();
    setInterval(checkReminders, 30000);
}

startApp();
