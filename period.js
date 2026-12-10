
/* =========================================
   LIFEOS — PERIOD TRACKER
   Personal cycle record
========================================= */

(() => {
    "use strict";

    const STORAGE_KEY = "lifeosPeriodTracker";

    const $ = (id) => document.getElementById(id);

    const logForm = $("periodLogForm");
    const noteForm = $("periodNoteForm");

    if (!logForm || !noteForm) {
        console.warn("Period Tracker: Required HTML forms not found.");
        return;
    }

    let data = {
        periods: [],
        notes: []
    };

    function loadData() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === "object") {
                data.periods = Array.isArray(saved.periods)
                    ? saved.periods : [];

                data.notes = Array.isArray(saved.notes)
                    ? saved.notes : [];
            }
        } catch (error) {
            console.error("Period data loading error:", error);
        }
    }

    function saveData() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function parseDate(value) {
        if (!value) return null;

        const parts = value.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return null;
        }

        const date = new Date(parts[0], parts[1] - 1, parts[2]);
        date.setHours(0, 0, 0, 0);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(value) {
        const date = parseDate(value);

        if (!date) return "Unknown date";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function showMessage(id, message) {
        const element = $(id);
        if (element) element.textContent = message;
    }

    function getSortedPeriods() {
        return [...data.periods].sort((a, b) =>
            a.start.localeCompare(b.start)
        );
    }

    function updateOverview() {
        const sorted = getSortedPeriods();

        const lastStart = $("periodLastStart");
        const cycleLength = $("periodCycleLength");
        const nextDate = $("periodNextDate");

        if (sorted.length === 0) {
            if (lastStart) lastStart.textContent = "Not recorded";
            if (cycleLength) cycleLength.textContent = "Not enough data";
            if (nextDate) nextDate.textContent = "Not enough data";
            return;
        }

        const latest = sorted[sorted.length - 1];

        if (lastStart) {
            lastStart.textContent = formatDate(latest.start);
        }

        if (sorted.length < 2) {
            if (cycleLength) cycleLength.textContent = "Not enough data";
            if (nextDate) nextDate.textContent = "Not enough data";
            return;
        }

        const previous = parseDate(sorted[sorted.length - 2].start);
        const current = parseDate(latest.start);

        const days = Math.round(
            (current - previous) / 86400000
        );

        if (cycleLength) {
            cycleLength.textContent = `${days} days`;
        }

        if (nextDate) {
            const prediction = new Date(current);
            prediction.setDate(prediction.getDate() + days);

            nextDate.textContent = prediction.toLocaleDateString(
                "en-IN",
                {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }
            );
        }
    }

    function renderHistory() {
        const container = $("periodHistoryList");
        if (!container) return;

        container.replaceChildren();

        if (data.periods.length === 0) {
            const empty = document.createElement("p");
            empty.className = "period-empty-state";
            empty.textContent = "No period records yet.";
            container.appendChild(empty);
            return;
        }

        [...data.periods]
            .sort((a, b) => b.start.localeCompare(a.start))
            .forEach((period) => {
                const item = document.createElement("div");
                item.className = "period-history-item";

                const details = document.createElement("div");

                const heading = document.createElement("strong");
                heading.textContent = formatDate(period.start);

                const description = document.createElement("p");
                description.textContent = period.end
                    ? `Ended ${formatDate(period.end)}`
                    : "End date not recorded";

                details.append(heading, description);

                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "Delete";

                remove.addEventListener("click", () => {
                    if (!confirm("Delete this period record?")) return;

                    data.periods = data.periods.filter(
                        (entry) => entry.id !== period.id
                    );

                    saveData();
                    updateOverview();
                    renderHistory();
                });

                item.append(details, remove);
                container.appendChild(item);
            });
    }

    function renderNotes() {
        const container = $("periodNotesList");
        if (!container) return;

        container.replaceChildren();

        if (data.notes.length === 0) {
            const empty = document.createElement("p");
            empty.className = "period-empty-state";
            empty.textContent = "No daily notes yet.";
            container.appendChild(empty);
            return;
        }

        [...data.notes]
            .sort((a, b) => b.date.localeCompare(a.date))
            .forEach((note) => {
                const item = document.createElement("div");
                item.className = "period-history-item";

                const details = document.createElement("div");

                const heading = document.createElement("strong");
                heading.textContent = formatDate(note.date);

                const description = document.createElement("p");
                description.textContent =
                    `Flow: ${note.flow || "Not recorded"}`;

                const symptoms = document.createElement("p");
                symptoms.textContent = note.symptoms.length
                    ? `Symptoms: ${note.symptoms.join(", ")}`
                    : "No symptoms selected";

                const notes = document.createElement("p");
                notes.textContent = note.text || "";

                details.append(heading, description, symptoms, notes);

                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "Delete";

                remove.addEventListener("click", () => {
                    if (!confirm("Delete this daily note?")) return;

                    data.notes = data.notes.filter(
                        (entry) => entry.id !== note.id
                    );

                    saveData();
                    renderNotes();
                });

                item.append(details, remove);
                container.appendChild(item);
            });
    }

    logForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const start = $("periodStartDate").value;
        const end = $("periodEndDate").value;

        const startDate = parseDate(start);
        const endDate = parseDate(end);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (!startDate || startDate > today) {
            showMessage(
                "periodLogMessage",
                "Please enter a valid start date."
            );
            return;
        }

        if (end && (!endDate || endDate < startDate || endDate > today)) {
            showMessage(
                "periodLogMessage",
                "Please check the end date."
            );
            return;
        }

        if (data.periods.some((p) => p.start === start)) {
            showMessage(
                "periodLogMessage",
                "This date is already recorded."
            );
            return;
        }

        data.periods.push({
            id: `${start}-${Date.now()}`,
            start,
            end
        });

        saveData();
        updateOverview();
        renderHistory();

        logForm.reset();

        showMessage(
            "periodLogMessage",
            "Period record saved successfully."
        );
    });

    noteForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const date = $("periodNoteDate").value;
        const flow = $("periodFlow").value;
        const symptomsElement = $("periodSymptoms");
        const notes = $("periodNotes").value.trim();

        if (!parseDate(date)) {
            showMessage(
                "periodNoteMessage",
                "Please select a valid date."
            );
            return;
        }

        const symptoms = Array.from(
            symptomsElement.selectedOptions
        ).map((option) => option.value);

        const existingIndex = data.notes.findIndex(
            (note) => note.date === date
        );

        const entry = {
            id: `${date}-${Date.now()}`,
            date,
            flow,
            symptoms,
            text: notes
        };

        if (existingIndex >= 0) {
            entry.id = data.notes[existingIndex].id;
            data.notes[existingIndex] = entry;
        } else {
            data.notes.push(entry);
        }

        saveData();
        renderNotes();

        noteForm.reset();

        showMessage(
            "periodNoteMessage",
            "Daily note saved successfully."
        );
    });

    // Initialize
    loadData();
    updateOverview();
    renderHistory();
    renderNotes();

    const dateInput = $("periodNoteDate");

    if (dateInput) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        dateInput.value = `${year}-${month}-${day}`;
    }

    console.log("LifeOS Period Tracker initialized successfully!");
})();
