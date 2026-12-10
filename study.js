
/* =========================================
   LIFEOS — STUDY SPACE
   Focus Timer + Break Timer + Supabase
========================================= */

document.addEventListener("DOMContentLoaded", async function () {

    // =====================================
    // 1. SUPABASE CONNECTION
    // =====================================

    const supabaseClient = window.supabaseClient;
    let currentUser = null;

    // =====================================
    // 2. SAFE LOCAL STORAGE
    // =====================================

    function readStorage(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value ?? fallback;
        } catch {
            return fallback;
        }
    }

    let savedStudyTimer = readStorage("lifeosStudyTimer", null);

    let selectedDuration = savedStudyTimer?.selectedDuration ?? 1500;
    let remainingTime = savedStudyTimer?.remainingTime ?? selectedDuration;
    let timerEndTime = savedStudyTimer?.endTime ?? null;
    let timerInterval = null;

    let studySessions = readStorage("lifeosStudySessions", []);

    if (!Array.isArray(studySessions)) {
        studySessions = [];
    }

    function saveStudyTimer() {
        localStorage.setItem("lifeosStudyTimer", JSON.stringify({
            selectedDuration,
            remainingTime,
            endTime: timerEndTime
        }));
    }

    // =====================================
    // 3. HTML ELEMENTS
    // =====================================

    const hours = document.getElementById("hours");
    const minutes = document.getElementById("minutes");
    const seconds = document.getElementById("seconds");

    const startBtn = document.getElementById("startBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const resetBtn = document.getElementById("resetBtn");

    const timerStatus = document.getElementById("timerStatus");

    const durationButtons = document.querySelectorAll(".duration-btn");

    const customHours = document.getElementById("customHours");
    const customMinutes = document.getElementById("customMinutes");
    const customSeconds = document.getElementById("customSeconds");
    const setCustomTime = document.getElementById("setCustomTime");

    const todayStudyTime = document.getElementById("todayStudyTime");
    const completedSessions = document.getElementById("completedSessions");
    const weeklyStudyTime = document.getElementById("weeklyStudyTime");
    const sessionHistory = document.getElementById("sessionHistory");

    // =====================================
    // 4. DATE HELPERS
    // =====================================

    function getLocalDate(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function getMonday(date) {
        const monday = new Date(date);
        const day = monday.getDay();

        monday.setDate(
            monday.getDate() - (day === 0 ? 6 : day - 1)
        );

        monday.setHours(0, 0, 0, 0);

        return monday;
    }

    function formatDuration(totalSeconds) {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);

        return `${h}h ${m}m`;
    }

    function getCurrentTime() {
        return new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    // =====================================
    // 5. DISPLAY STUDY TIMER
    // =====================================

    function displayTime() {
        const hrs = Math.floor(remainingTime / 3600);
        const mins = Math.floor((remainingTime % 3600) / 60);
        const secs = remainingTime % 60;

        hours.textContent = String(hrs).padStart(2, "0");
        minutes.textContent = String(mins).padStart(2, "0");
        seconds.textContent = String(secs).padStart(2, "0");
    }

    function stopTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    // =====================================
    // 6. SESSION HELPERS
    // =====================================

    function normalizeLocalSession(session) {
        return {
            date: session.date,
            duration: Number(session.duration),
            completedAt: session.completedAt || "--"
        };
    }

    function normalizeCloudSession(session) {
        const completedDate = session.completed_at
            ? new Date(session.completed_at)
            : new Date();

        return {
            date: session.session_date || getLocalDate(completedDate),
            duration: Number(session.duration),
            completedAt: completedDate.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            })
        };
    }

    function sessionKey(session) {
        return [
            session.date,
            session.duration,
            session.completedAt
        ].join("|");
    }

    function mergeSessions(localSessions, cloudSessions) {
        const combined = [
            ...localSessions.map(normalizeLocalSession),
            ...cloudSessions.map(normalizeLocalSession)
        ];

        const unique = [];
        const seen = new Set();

        combined.forEach(session => {
            const key = sessionKey(session);

            if (!seen.has(key)) {
                seen.add(key);
                unique.push(session);
            }
        });

        return unique.slice(0, 100);
    }

    function saveLocalSessions() {
        localStorage.setItem(
            "lifeosStudySessions",
            JSON.stringify(studySessions)
        );
    }

    // =====================================
    // 7. SAVE COMPLETED STUDY SESSION
    // =====================================

    async function saveStudySession() {

        const session = {
            date: getLocalDate(),
            duration: selectedDuration,
            completedAt: getCurrentTime()
        };

        studySessions.unshift(session);
        studySessions = studySessions.slice(0, 100);

        saveLocalSessions();
        updateStatistics();

        // Save to Supabase if logged in
        if (!supabaseClient || !currentUser) {
            console.log("Study session saved locally.");
            return;
        }

        try {

            const { error } = await supabaseClient
                .from("study_sessions")
                .insert({
                    user_id: currentUser.id,
                    duration: selectedDuration,
                    session_date: session.date,
                    completed_at: new Date().toISOString()
                });

            if (error) throw error;

            console.log("Study session saved to Supabase!");

        } catch (error) {

            console.error(
                "Study session cloud save failed:",
                error
            );

            if (timerStatus) {
                timerStatus.textContent =
                    "Session saved locally. Cloud sync needs attention.";
            }
        }
    }

    // =====================================
    // 8. UPDATE STUDY STATISTICS
    // =====================================

    function updateStatistics() {

        const today = getLocalDate();
        const monday = getLocalDate(getMonday(new Date()));

        const todaySessions = studySessions.filter(
            session => session.date === today
        );

        const weekSessions = studySessions.filter(
            session => session.date >= monday &&
                       session.date <= today
        );

        const todaySeconds = todaySessions.reduce(
            (total, session) => total + Number(session.duration || 0),
            0
        );

        const weekSeconds = weekSessions.reduce(
            (total, session) => total + Number(session.duration || 0),
            0
        );

        todayStudyTime.textContent = formatDuration(todaySeconds);

        completedSessions.textContent = todaySessions.length;

        weeklyStudyTime.textContent = formatDuration(weekSeconds);

        // Recent session history
        sessionHistory.innerHTML = "";

        if (studySessions.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-history";

            emptyMessage.textContent =
                "Your completed sessions will appear here.";

            sessionHistory.appendChild(emptyMessage);

            return;
        }

        studySessions.slice(0, 5).forEach(session => {

            const item = document.createElement("div");
            item.className = "history-item";

            const date = document.createElement("span");
            date.textContent = session.date;

            const duration = document.createElement("strong");
            duration.textContent =
                formatDuration(Number(session.duration));

            const time = document.createElement("span");
            time.textContent = session.completedAt;

            item.append(date, duration, time);

            sessionHistory.appendChild(item);
        });
    }

    // =====================================
    // 9. LOAD SESSIONS FROM SUPABASE
    // =====================================

    async function loadCloudSessions() {

        if (!supabaseClient || !currentUser) return;

        try {

            const { data, error } = await supabaseClient
                .from("study_sessions")
                .select("duration, session_date, completed_at")
                .eq("user_id", currentUser.id)
                .order("completed_at", { ascending: false })
                .limit(100);

            if (error) throw error;

            const cloudSessions = (data || []).map(
                normalizeCloudSession
            );

            studySessions = mergeSessions(
                studySessions,
                cloudSessions
            );

            saveLocalSessions();
            updateStatistics();

            console.log("Study sessions loaded from Supabase!");

        } catch (error) {

            console.error(
                "Unable to load cloud study sessions:",
                error
            );
        }
    }

    // =====================================
    // 10. START STUDY TIMER
    // =====================================

    function startTimer() {

        if (timerInterval !== null || remainingTime <= 0) {
            return;
        }

        timerEndTime = Date.now() + remainingTime * 1000;

        saveStudyTimer();

        timerStatus.textContent = "Focus in progress...";

        timerInterval = setInterval(() => {

            remainingTime = Math.max(
                0,
                Math.ceil((timerEndTime - Date.now()) / 1000)
            );

            displayTime();
            saveStudyTimer();

            if (remainingTime <= 0) {

                stopTimer();

                timerEndTime = null;

                saveStudyTimer();

                timerStatus.textContent =
                    "Session complete! Great work!";

                saveStudySession();
            }

        }, 250);
    }

    // =====================================
    // 11. PAUSE STUDY TIMER
    // =====================================

    function pauseTimer() {

        if (timerInterval === null) return;

        stopTimer();

        timerEndTime = null;

        saveStudyTimer();

        timerStatus.textContent = "Paused";
    }

    // =====================================
    // 12. RESET STUDY TIMER
    // =====================================

    function resetTimer() {

        if (timerInterval !== null) {

            const confirmReset = confirm(
                "Are you sure you want to reset your study timer?"
            );

            if (!confirmReset) return;
        }

        stopTimer();

        remainingTime = selectedDuration;
        timerEndTime = null;

        displayTime();
        saveStudyTimer();

        timerStatus.textContent = "Ready to focus?";
    }

    // =====================================
    // 13. STUDY TIMER BUTTON EVENTS
    // =====================================

    startBtn.addEventListener("click", startTimer);
    pauseBtn.addEventListener("click", pauseTimer);
    resetBtn.addEventListener("click", resetTimer);

    // =====================================
    // 14. PRESET STUDY DURATIONS
    // =====================================

    durationButtons.forEach(button => {

        button.addEventListener("click", () => {

            stopTimer();

            selectedDuration = Number(button.dataset.time);
            remainingTime = selectedDuration;
            timerEndTime = null;

            durationButtons.forEach(btn =>
                btn.classList.remove("active")
            );

            button.classList.add("active");

            displayTime();
            saveStudyTimer();

            timerStatus.textContent = "Ready to focus?";
        });
    });

    // =====================================
    // 15. CUSTOM STUDY DURATION
    // =====================================

    setCustomTime.addEventListener("click", () => {

        const h = Number(customHours.value) || 0;
        const m = Number(customMinutes.value) || 0;
        const s = Number(customSeconds.value) || 0;

        if (
            customHours.value.trim() === "" &&
            customMinutes.value.trim() === "" &&
            customSeconds.value.trim() === ""
        ) {

            timerStatus.textContent =
                "Please enter a duration.";

            return;
        }

        if (
            !Number.isInteger(h) ||
            !Number.isInteger(m) ||
            !Number.isInteger(s) ||
            h < 0 || h > 99 ||
            m < 0 || m > 59 ||
            s < 0 || s > 59
        ) {

            timerStatus.textContent =
                "Enter a valid duration.";

            return;
        }

        const totalSeconds = h * 3600 + m * 60 + s;

        if (totalSeconds <= 0) {

            timerStatus.textContent =
                "Duration must be greater than zero.";

            return;
        }

        stopTimer();

        selectedDuration = totalSeconds;
        remainingTime = selectedDuration;
        timerEndTime = null;

        durationButtons.forEach(btn =>
            btn.classList.remove("active")
        );

        displayTime();
        saveStudyTimer();

        timerStatus.textContent =
            "Custom time is ready!";
    });

    // =====================================
    // 16. RESTORE STUDY TIMER
    // =====================================

    function restoreStudyTimer() {

        if (timerEndTime !== null) {

            remainingTime = Math.max(
                0,
                Math.ceil((timerEndTime - Date.now()) / 1000)
            );

            if (remainingTime > 0) {

                startTimer();

            } else {

                remainingTime = 0;
                timerEndTime = null;

                saveStudyTimer();

                timerStatus.textContent =
                    "Session complete! Great work!";

                saveStudySession();
            }
        }

        displayTime();
    }

    durationButtons.forEach(button => {

        button.classList.toggle(
            "active",
            Number(button.dataset.time) === selectedDuration
        );
    });

    // =====================================
    // 17. BREAK TIMER
    // =====================================

    let savedBreakTimer = readStorage("lifeosBreakTimer", null);

    let selectedBreakDuration =
        savedBreakTimer?.selectedDuration ?? 300;

    let remainingBreakTime =
        savedBreakTimer?.remainingTime ?? selectedBreakDuration;

    let breakEndTime = savedBreakTimer?.endTime ?? null;
    let breakInterval = null;

    const breakDisplay = document.getElementById("breakDisplay");
    const breakStatus = document.getElementById("breakStatus");

    const startBreak = document.getElementById("startBreak");
    const pauseBreak = document.getElementById("pauseBreak");
    const resetBreak = document.getElementById("resetBreak");

    const breakButtons = document.querySelectorAll(".break-btn");

    function saveBreakTimer() {

        localStorage.setItem("lifeosBreakTimer", JSON.stringify({
            selectedDuration: selectedBreakDuration,
            remainingTime: remainingBreakTime,
            endTime: breakEndTime
        }));
    }

    function displayBreakTime() {

        const mins = Math.floor(remainingBreakTime / 60);
        const secs = remainingBreakTime % 60;

        breakDisplay.textContent =
            `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function stopBreakTimer() {

        clearInterval(breakInterval);
        breakInterval = null;
    }

    function startBreakTimer() {

        if (breakInterval !== null || remainingBreakTime <= 0) {
            return;
        }

        breakEndTime = Date.now() + remainingBreakTime * 1000;

        saveBreakTimer();

        breakStatus.textContent = "Enjoy your break!";

        breakInterval = setInterval(() => {

            remainingBreakTime = Math.max(
                0,
                Math.ceil((breakEndTime - Date.now()) / 1000)
            );

            displayBreakTime();
            saveBreakTimer();

            if (remainingBreakTime <= 0) {

                stopBreakTimer();

                breakEndTime = null;

                saveBreakTimer();

                breakStatus.textContent =
                    "Break finished! Ready to focus again?";
            }

        }, 250);
    }

    function pauseBreakTimer() {

        if (breakInterval === null) return;

        stopBreakTimer();

        breakEndTime = null;

        saveBreakTimer();

        breakStatus.textContent = "Break paused.";
    }

    function resetBreakTimer() {

        if (breakInterval !== null) {

            const confirmReset = confirm(
                "Are you sure you want to reset your break timer?"
            );

            if (!confirmReset) return;
        }

        stopBreakTimer();

        remainingBreakTime = selectedBreakDuration;
        breakEndTime = null;

        displayBreakTime();
        saveBreakTimer();

        breakStatus.textContent =
            "Take a moment for yourself.";
    }

    // =====================================
    // 18. BREAK DURATION PRESETS
    // =====================================

    breakButtons.forEach(button => {

        button.addEventListener("click", () => {

            stopBreakTimer();

            selectedBreakDuration = Number(button.dataset.time);
            remainingBreakTime = selectedBreakDuration;
            breakEndTime = null;

            breakButtons.forEach(btn =>
                btn.classList.remove("active")
            );

            button.classList.add("active");

            displayBreakTime();
            saveBreakTimer();

            breakStatus.textContent =
                "Your break is ready.";
        });
    });

    // =====================================
    // 19. BREAK BUTTON EVENTS
    // =====================================

    startBreak.addEventListener("click", startBreakTimer);
    pauseBreak.addEventListener("click", pauseBreakTimer);
    resetBreak.addEventListener("click", resetBreakTimer);

    // =====================================
    // 20. RESTORE BREAK TIMER
    // =====================================

    function restoreBreakTimer() {

        if (breakEndTime !== null) {

            remainingBreakTime = Math.max(
                0,
                Math.ceil((breakEndTime - Date.now()) / 1000)
            );

            if (remainingBreakTime > 0) {

                startBreakTimer();

            } else {

                remainingBreakTime = 0;
                breakEndTime = null;

                saveBreakTimer();

                breakStatus.textContent =
                    "Break finished! Ready to focus again?";
            }
        }

        displayBreakTime();
    }

    breakButtons.forEach(button => {

        button.classList.toggle(
            "active",
            Number(button.dataset.time) === selectedBreakDuration
        );
    });

    // =====================================
    // 21. INITIALIZE STUDY SPACE
    // =====================================

    displayTime();
    updateStatistics();

    restoreStudyTimer();
    restoreBreakTimer();

    // =====================================
    // 22. AUTHENTICATE AND LOAD CLOUD DATA
    // =====================================

    if (supabaseClient) {

        try {

            const { data, error } =
                await supabaseClient.auth.getSession();

            if (error) throw error;

            currentUser = data.session?.user || null;

            if (currentUser) {
                await loadCloudSessions();
            }

        } catch (error) {

            console.error(
                "Study Space initialization error:",
                error
            );
        }
    }

    console.log("LifeOS Study Space initialized!");

});
