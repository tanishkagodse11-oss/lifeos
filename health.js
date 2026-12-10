
/* =========================================
   LIFEOS — HEALTH & WELLNESS MODULE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const supabase = window.supabaseClient;

    if (!supabase) {
        console.error("LifeOS: Supabase client not found.");
        return;
    }

    let currentUser = null;
    let dailyLog = null;
    let checkinSaving = false;

    const $ = (id) => document.getElementById(id);

    function getLocalDate() {
        const now = new Date();
        const offset = now.getTimezoneOffset();
        return new Date(now.getTime() - offset * 60000)
            .toISOString().split("T")[0];
    }

    function formatDate(date) {
        if (!date) return "";
        return new Date(date + "T00:00:00")
            .toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function showMessage(id, message, success = true) {
        const element = $(id);
        if (!element) return;

        element.textContent = message;
        element.style.color = success ? "#54836B" : "#B65D5D";
    }

    async function getDailyLog() {
        const today = getLocalDate();

        const { data, error } = await supabase
            .from("health_daily_logs")
            .select("*")
            .eq("user_id", currentUser.id)
            .eq("log_date", today)
            .maybeSingle();

        if (error) {
            console.error(error);
            return null;
        }

        dailyLog = data || {
            log_date: today,
            mood: "",
            energy: "",
            wellness_note: "",
            sleep_hours: null,
            sleep_quality: "",
            water_glasses: 0,
            habits: []
        };

        return dailyLog;
    }

    async function saveDailyLog(updates) {
        const payload = {
            ...dailyLog,
            ...updates,
            user_id: currentUser.id,
            log_date: getLocalDate(),
            updated_at: new Date().toISOString()
        };

        const { data, error } = await supabase
            .from("health_daily_logs")
            .upsert(payload, {
                onConflict: "user_id,log_date"
            })
            .select()
            .single();

        if (error) {
            console.error("Health save error:", error);
            return false;
        }

        dailyLog = data;
        updateOverview();
        return true;
    }

    function updateOverview() {
        if (!dailyLog) return;

        if ($("healthSleepSummary")) {
            $("healthSleepSummary").textContent =
                dailyLog.sleep_hours !== null &&
                dailyLog.sleep_hours !== ""
                    ? `${dailyLog.sleep_hours} hrs`
                    : "Not recorded";
        }

        if ($("healthWaterSummary")) {
            $("healthWaterSummary").textContent =
                `${dailyLog.water_glasses || 0} glasses`;
        }

        if ($("healthMoodSummary")) {
            $("healthMoodSummary").textContent =
                dailyLog.mood || "Not recorded";
        }

        if ($("healthHabitsSummary")) {
            const habits = Array.isArray(dailyLog.habits)
                ? dailyLog.habits
                : [];

            $("healthHabitsSummary").textContent =
                `${habits.length} completed`;
        }
    }

    // DAILY CHECK-IN
    function setupCheckin() {
        const form = $("wellnessCheckinForm");
        if (!form || form.dataset.healthHandlerAttached === "true") return;

        form.dataset.healthHandlerAttached = "true";

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (checkinSaving) return;
            checkinSaving = true;

            const button = form.querySelector('[type="submit"]');
            if (button) button.disabled = true;

            try {
                const mood = $("wellnessMood")?.value || "";
                const energy = $("wellnessEnergy")?.value || "";
                const note = $("wellnessNote")?.value.trim() || "";

                if (!mood || !energy) {
                    showMessage(
                        "wellnessCheckinMessage",
                        "Please select your mood and energy.",
                        false
                    );
                    return;
                }

                const saved = await saveDailyLog({
                    mood,
                    energy,
                    wellness_note: note
                });

                showMessage(
                    "wellnessCheckinMessage",
                    saved
                        ? "Your daily check-in has been saved!"
                        : "Could not save your check-in. Please try again.",
                    saved
                );
            } catch (error) {
                console.error("Check-in error:", error);
                showMessage(
                    "wellnessCheckinMessage",
                    "Something went wrong. Please try again.",
                    false
                );
            } finally {
                checkinSaving = false;
                if (button) button.disabled = false;
            }
        });
    }

    // SLEEP TRACKER
    async function loadSleepHistory() {
        const container = $("sleepHistory");
        if (!container) return;

        const { data, error } = await supabase
            .from("health_daily_logs")
            .select("log_date, sleep_hours, sleep_quality")
            .eq("user_id", currentUser.id)
            .not("sleep_hours", "is", null)
            .order("log_date", { ascending: false })
            .limit(7);

        if (error) {
            console.error(error);
            container.textContent = "Could not load sleep history.";
            return;
        }

        if (!data.length) {
            container.innerHTML =
                '<p class="health-empty-state">Your sleep records will appear here.</p>';
            return;
        }

        container.innerHTML = data.map(item => `
            <div class="health-history-item">
                <h4>${escapeHTML(formatDate(item.log_date))}</h4>
                <p>${escapeHTML(item.sleep_hours)} hours</p>
                <p>Quality: ${escapeHTML(item.sleep_quality || "Not recorded")}</p>
            </div>
        `).join("");
    }

    function setupSleep() {
        const form = $("sleepForm");
        if (!form || form.dataset.healthHandlerAttached === "true") return;

        form.dataset.healthHandlerAttached = "true";

        if ($("sleepDate")) {
            $("sleepDate").value = getLocalDate();
        }

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const date = $("sleepDate")?.value || getLocalDate();
            const hours = Number($("sleepHours")?.value);
            const quality = $("sleepQuality")?.value || "";

            if (!date || !Number.isFinite(hours) || hours < 0 || hours > 24) {
                showMessage("sleepMessage", "Please enter a valid sleep duration.", false);
                return;
            }

            const { data: existing, error: fetchError } = await supabase
                .from("health_daily_logs")
                .select("*")
                .eq("user_id", currentUser.id)
                .eq("log_date", date)
                .maybeSingle();

            if (fetchError) {
                showMessage("sleepMessage", "Could not save sleep record.", false);
                return;
            }

            const payload = {
                ...(existing || {}),
                user_id: currentUser.id,
                log_date: date,
                sleep_hours: hours,
                sleep_quality: quality,
                updated_at: new Date().toISOString()
            };

            const { error } = await supabase
                .from("health_daily_logs")
                .upsert(payload, {
                    onConflict: "user_id,log_date"
                });

            if (error) {
                console.error(error);
                showMessage("sleepMessage", "Could not save sleep record.", false);
                return;
            }

            if (date === getLocalDate()) {
                await getDailyLog();
                updateOverview();
            }

            showMessage("sleepMessage", "Sleep record saved!");
            await loadSleepHistory();
        });
    }

    // WATER TRACKER
    function updateWaterDisplay() {
        if ($("waterCount")) {
            $("waterCount").textContent = dailyLog?.water_glasses || 0;
        }
    }

    async function changeWater(amount) {
        const current = Number(dailyLog?.water_glasses || 0);
        const next = Math.max(0, Math.min(50, current + amount));

        if (next === current) return;

        const saved = await saveDailyLog({ water_glasses: next });

        if (saved) {
            updateWaterDisplay();
            showMessage("waterMessage", "Water record updated!");
        } else {
            showMessage("waterMessage", "Could not update water record.", false);
        }
    }

    function setupWater() {
        $("addWaterBtn")?.addEventListener("click", () => changeWater(1));
        $("removeWaterBtn")?.addEventListener("click", () => changeWater(-1));
        updateWaterDisplay();
    }

    // MOOD JOURNAL
    async function loadMoodHistory() {
        const container = $("moodJournalHistory");
        if (!container) return;

        const { data, error } = await supabase
            .from("health_mood_journal")
            .select("entry_date, feeling, entry")
            .eq("user_id", currentUser.id)
            .order("entry_date", { ascending: false })
            .limit(10);

        if (error) {
            console.error(error);
            container.textContent = "Could not load journal entries.";
            return;
        }

        if (!data.length) {
            container.innerHTML =
                '<p class="health-empty-state">Your journal entries will appear here.</p>';
            return;
        }

        container.innerHTML = data.map(item => `
            <div class="health-history-item">
                <h4>${escapeHTML(formatDate(item.entry_date))}</h4>
                <p><strong>Feeling:</strong> ${escapeHTML(item.feeling)}</p>
                <p>${escapeHTML(item.entry || "")}</p>
            </div>
        `).join("");
    }

    function setupMoodJournal() {
        const form = $("moodJournalForm");
        if (!form || form.dataset.healthHandlerAttached === "true") return;

        form.dataset.healthHandlerAttached = "true";

        if ($("moodJournalDate")) {
            $("moodJournalDate").value = getLocalDate();
        }

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const date = $("moodJournalDate")?.value || getLocalDate();
            const feeling = $("moodJournalFeeling")?.value || "";
            const entry = $("moodJournalEntry")?.value.trim() || "";

            if (!date || !feeling) {
                showMessage("moodJournalMessage", "Please select a date and feeling.", false);
                return;
            }

            const { error } = await supabase
                .from("health_mood_journal")
                .insert({
                    user_id: currentUser.id,
                    entry_date: date,
                    feeling,
                    entry
                });

            if (error) {
                console.error(error);
                showMessage("moodJournalMessage", "Could not save journal entry.", false);
                return;
            }

            form.reset();

            if ($("moodJournalDate")) {
                $("moodJournalDate").value = getLocalDate();
            }

            showMessage("moodJournalMessage", "Journal entry saved!");
            await loadMoodHistory();
        });
    }

    // WELLNESS HABITS
    function updateHabitsDisplay() {
        const checkboxes = document.querySelectorAll(".wellness-habit-checkbox");
        const completed = [...checkboxes].filter(box => box.checked).length;
        const total = checkboxes.length;
        const percentage = total ? (completed / total) * 100 : 0;

        if ($("wellnessHabitsProgressText")) {
            $("wellnessHabitsProgressText").textContent =
                `${completed} of ${total} habits completed`;
        }

        if ($("wellnessHabitsProgressBar")) {
            $("wellnessHabitsProgressBar").style.width = `${percentage}%`;
        }

        updateOverview();
    }

    async function setupHabits() {
        const checkboxes = document.querySelectorAll(".wellness-habit-checkbox");

        const savedHabits = Array.isArray(dailyLog?.habits)
            ? dailyLog.habits
            : [];

        checkboxes.forEach(box => {
            box.checked = savedHabits.includes(box.value);

            box.addEventListener("change", async () => {
                const habits = [...checkboxes]
                    .filter(item => item.checked)
                    .map(item => item.value);

                const saved = await saveDailyLog({ habits });

                if (!saved) {
                    box.checked = !box.checked;
                    showMessage(
                        "wellnessHabitsMessage",
                        "Could not save habits. Please try again.",
                        false
                    );
                } else {
                    showMessage(
                        "wellnessHabitsMessage",
                        "Your habits have been updated!"
                    );
                }

                updateHabitsDisplay();
            });
        });

        updateHabitsDisplay();
    }

    // INITIALIZE
    async function initializeHealth() {
        const { data, error } = await supabase.auth.getUser();

        if (error || !data?.user) {
            console.error("Health module: User not authenticated.");
            return;
        }

        currentUser = data.user;

        await getDailyLog();

        if ($("wellnessMood")) {
            $("wellnessMood").value = dailyLog.mood || "";
        }

        if ($("wellnessEnergy")) {
            $("wellnessEnergy").value = dailyLog.energy || "";
        }

        if ($("wellnessNote")) {
            $("wellnessNote").value = dailyLog.wellness_note || "";
        }

        updateOverview();

        setupCheckin();
        setupSleep();
        setupWater();
        setupMoodJournal();
        await setupHabits();

        await loadSleepHistory();
        await loadMoodHistory();
    }

    initializeHealth();
});
