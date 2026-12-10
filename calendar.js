// ======================================
// LIFEOS — CALENDAR & EVENTS
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const grid = document.getElementById("calendarGrid");
    const monthLabel = document.getElementById("calendarMonthLabel");
    const previousButton = document.getElementById("calendarPrevMonth");
    const nextButton = document.getElementById("calendarNextMonth");
    const todayButton = document.getElementById("calendarToday");

    const selectedHeading = document.getElementById("selectedDateHeading");
    const selectedEvents = document.getElementById("selectedDateEvents");
    const upcomingList = document.getElementById("upcomingEventsList");

    const form = document.getElementById("calendarEventForm");
    const titleInput = document.getElementById("calendarEventTitle");
    const descriptionInput = document.getElementById("calendarEventDescription");
    const dateInput = document.getElementById("calendarEventDate");
    const startInput = document.getElementById("calendarEventStart");
    const endInput = document.getElementById("calendarEventEnd");

    const message = document.getElementById("calendarMessage");
    const saveButton = document.getElementById("calendarSaveButton");
    const cancelEditButton = document.getElementById("calendarCancelEdit");
    const formHeading = document.getElementById("calendarFormHeading");

    // Stop safely if the Calendar HTML is not added yet.
    if (!grid || !form) {
        console.warn("LifeOS Calendar HTML elements were not found.");
        return;
    }

    let currentMonth = new Date();
    let selectedDate = new Date();
    let events = [];
    let editingEventId = null;

    const monthNames = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    function dateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function showMessage(text, isError = false) {
        if (!message) return;

        message.textContent = text;
        message.style.color = isError ? "#b42318" : "#52765a";
    }

    function getClient() {
        return window.supabaseClient || window.supabase;
    }

    async function getUser() {
        const client = getClient();

        if (!client) {
            throw new Error("Supabase connection was not found.");
        }

        const { data, error } = await client.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            throw new Error("Please log in to use Calendar.");
        }

        return data.session.user;
    }

    async function loadEvents() {
        try {
            const client = getClient();
            const user = await getUser();

            const { data, error } = await client
                .from("calendar_events")
                .select("*")
                .eq("user_id", user.id)
                .order("event_date", { ascending: true });

            if (error) throw error;

            events = data || [];
            renderCalendar();
            renderSelectedDateEvents();
            renderUpcomingEvents();

        } catch (error) {
            console.error("Calendar loading error:", error);
            showMessage(error.message || "Could not load events.", true);
        }
    }

    function renderCalendar() {
        grid.innerHTML = "";

        monthLabel.textContent =
            `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;

        weekdays.forEach(day => {
            const heading = document.createElement("div");
            heading.className = "calendar-weekday";
            heading.textContent = day;
            grid.appendChild(heading);
        });

        const firstDay = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth(),
            1
        );

        const startOffset = (firstDay.getDay() + 6) % 7;

        const startDate = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth(),
            1 - startOffset
        );

        const todayKey = dateKey(new Date());
        const selectedKey = dateKey(selectedDate);

        for (let i = 0; i < 42; i++) {
            const dayDate = new Date(startDate);
            dayDate.setDate(startDate.getDate() + i);

            const key = dateKey(dayDate);

            const dayButton = document.createElement("button");
            dayButton.type = "button";
            dayButton.className = "calendar-day";
            dayButton.textContent = dayDate.getDate();

            if (dayDate.getMonth() !== currentMonth.getMonth()) {
                dayButton.classList.add("other-month");
            }

            if (key === todayKey) {
                dayButton.classList.add("today");
            }

            if (key === selectedKey) {
                dayButton.classList.add("selected");
            }

            const dayEvents = events.filter(event => event.event_date === key);

            dayEvents.forEach(() => {
                const dot = document.createElement("span");
                dot.className = "calendar-event-dot";
                dayButton.appendChild(dot);
            });

            dayButton.addEventListener("click", () => {
                selectedDate = new Date(dayDate);
                renderCalendar();
                renderSelectedDateEvents();
            });

            grid.appendChild(dayButton);
        }
    }

    function formatDate(dateString) {
        return new Date(dateString + "T00:00:00").toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
    }

    function renderSelectedDateEvents() {
        const key = dateKey(selectedDate);

        selectedHeading.textContent = formatDate(key);
        selectedEvents.innerHTML = "";

        const dayEvents = events.filter(event => event.event_date === key);

        if (dayEvents.length === 0) {
            selectedEvents.textContent = "No events planned for this day.";
            return;
        }

        dayEvents.forEach(event => {
            const item = document.createElement("div");
            item.className = "calendar-event-item";

            const heading = document.createElement("strong");
            heading.textContent = event.title;

            const description = document.createElement("p");
            description.textContent = event.description || "";

            const time = document.createElement("p");
            time.textContent = event.start_time
                ? `Time: ${event.start_time.slice(0, 5)}${event.end_time ? " – " + event.end_time.slice(0, 5) : ""}`
                : "Time not set";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => startEditing(event));

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteEvent(event.id));

            item.append(heading, description, time, editButton, deleteButton);
            selectedEvents.appendChild(item);
        });
    }

    function renderUpcomingEvents() {
        upcomingList.innerHTML = "";

        const today = dateKey(new Date());

        const upcoming = events
            .filter(event => event.event_date >= today)
            .sort((a, b) => {
                const dateCompare = a.event_date.localeCompare(b.event_date);

                if (dateCompare !== 0) return dateCompare;

                return (a.start_time || "").localeCompare(b.start_time || "");
            })
            .slice(0, 8);

        if (upcoming.length === 0) {
            upcomingList.textContent = "No upcoming events.";
            return;
        }

        upcoming.forEach(event => {
            const item = document.createElement("div");
            item.className = "calendar-event-item";

            const heading = document.createElement("strong");
            heading.textContent = event.title;

            const date = document.createElement("p");
            date.textContent = formatDate(event.event_date);

            const time = document.createElement("p");
            time.textContent = event.start_time
                ? event.start_time.slice(0, 5)
                : "Time not set";

            item.append(heading, date, time);
            upcomingList.appendChild(item);
        });
    }

    function resetForm() {
        form.reset();
        editingEventId = null;

        dateInput.value = dateKey(selectedDate);

        formHeading.textContent = "Add a New Event";
        saveButton.textContent = "Save Event";
        cancelEditButton.hidden = true;
    }

    function startEditing(event) {
        editingEventId = event.id;

        titleInput.value = event.title || "";
        descriptionInput.value = event.description || "";
        dateInput.value = event.event_date;
        startInput.value = event.start_time
            ? event.start_time.slice(0, 5)
            : "";
        endInput.value = event.end_time
            ? event.end_time.slice(0, 5)
            : "";

        formHeading.textContent = "Edit Event";
        saveButton.textContent = "Update Event";
        cancelEditButton.hidden = false;

        form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const title = titleInput.value.trim();
        const eventDate = dateInput.value;

        if (!title || !eventDate) {
            showMessage("Please enter an event title and date.", true);
            return;
        }

        const startTime = startInput.value || null;
        const endTime = endInput.value || null;

        if (startTime && endTime && endTime < startTime) {
            showMessage("End time cannot be earlier than start time.", true);
            return;
        }

        try {
            const client = getClient();
            const user = await getUser();

            const eventData = {
                user_id: user.id,
                title,
                description: descriptionInput.value.trim(),
                event_date: eventDate,
                start_time: startTime,
                end_time: endTime
            };

            let result;

            if (editingEventId) {
                result = await client
                    .from("calendar_events")
                    .update(eventData)
                    .eq("id", editingEventId)
                    .eq("user_id", user.id);
            } else {
                result = await client
                    .from("calendar_events")
                    .insert([eventData]);
            }

            if (result.error) throw result.error;

            selectedDate = new Date(eventDate + "T00:00:00");
            currentMonth = new Date(
                selectedDate.getFullYear(),
                selectedDate.getMonth(),
                1
            );

            resetForm();
            await loadEvents();

            showMessage("Event saved successfully!");

        } catch (error) {
            console.error("Calendar save error:", error);
            showMessage(error.message || "Could not save event.", true);
        }
    });

    async function deleteEvent(id) {
        const confirmed = window.confirm("Delete this event?");

        if (!confirmed) return;

        try {
            const client = getClient();
            const user = await getUser();

            const { error } = await client
                .from("calendar_events")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id);

            if (error) throw error;

            await loadEvents();
            showMessage("Event deleted successfully!");

        } catch (error) {
            console.error("Calendar delete error:", error);
            showMessage(error.message || "Could not delete event.", true);
        }
    }

    previousButton?.addEventListener("click", () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderCalendar();
    });

    nextButton?.addEventListener("click", () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderCalendar();
    });

    todayButton?.addEventListener("click", () => {
        currentMonth = new Date();
        selectedDate = new Date();

        renderCalendar();
        renderSelectedDateEvents();
    });

    cancelEditButton?.addEventListener("click", resetForm);

    resetForm();
    renderCalendar();
    loadEvents();

});