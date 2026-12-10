
// =============================================
// LIFEOS — PERSONAL GROWTH
// Goals | Habits | Milestones | Reflections
// =============================================

(() => {
    "use strict";

    const growthDB = window.supabaseClient;

    let growthUser = null;

    let goals = [];
    let habits = [];
    let habitLogs = [];
    let milestones = [];
    let reflections = [];

    const today = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const getElement = (id) => document.getElementById(id);

    function setMessage(id, message, isError = false) {
        const element = getElement(id);

        if (!element) return;

        element.textContent = message;
        element.style.color = isError ? "#C45B5B" : "";
    }

    function createElement(tag, className, text = "") {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = text;

        return element;
    }

    function createButton(text, className, callback) {
        const button = createElement("button", className, text);

        button.type = "button";
        button.addEventListener("click", callback);

        return button;
    }

    function createEmptyState(container, message) {
        container.innerHTML = "";

        container.appendChild(
            createElement("div", "growth-empty", message)
        );
    }

    function formatDate(date) {
        if (!date) return "";

        const parsed = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // =============================================
    // INITIALIZATION
    // =============================================

    async function initializeGrowth() {
        if (!growthDB) {
            console.error("LifeOS Supabase client not found.");
            return;
        }

        try {
            const { data, error } = await growthDB.auth.getUser();

            if (error) throw error;

            if (!data.user) {
                console.warn("No authenticated user found.");
                return;
            }

            growthUser = data.user;

            setDefaultDates();

            await loadGrowthData();

            connectForms();

            console.log("LifeOS Personal Growth initialized!");
        } catch (error) {
            console.error("Growth initialization error:", error);
        }
    }

    function setDefaultDates() {
        const goalDate = getElement("growthGoalDate");
        const milestoneDate = getElement("growthMilestoneDate");
        const reflectionDate = getElement("growthReflectionDate");

        if (goalDate) goalDate.min = today();

        if (milestoneDate) {
            milestoneDate.value = today();
        }

        if (reflectionDate) {
            reflectionDate.value = today();
        }
    }

    // =============================================
    // LOAD ALL DATA
    // =============================================

    async function loadGrowthData() {
        const results = await Promise.all([
            growthDB
                .from("growth_goals")
                .select("*")
                .eq("user_id", growthUser.id)
                .order("created_at", { ascending: false }),

            growthDB
                .from("growth_habits")
                .select("*")
                .eq("user_id", growthUser.id)
                .eq("active", true)
                .order("created_at", { ascending: false }),

            growthDB
                .from("growth_habit_logs")
                .select("*")
                .eq("user_id", growthUser.id)
                .eq("log_date", today()),

            growthDB
                .from("growth_milestones")
                .select("*")
                .eq("user_id", growthUser.id)
                .order("milestone_date", { ascending: false }),

            growthDB
                .from("growth_reflections")
                .select("*")
                .eq("user_id", growthUser.id)
                .order("reflection_date", { ascending: false })
        ]);

        const tableNames = [
            "Goals",
            "Habits",
            "Habit logs",
            "Milestones",
            "Reflections"
        ];

        results.forEach((result, index) => {
            if (result.error) {
                console.error(
                    `${tableNames[index]} loading error:`,
                    result.error
                );
            }
        });

        goals = results[0].data || [];
        habits = results[1].data || [];
        habitLogs = results[2].data || [];
        milestones = results[3].data || [];
        reflections = results[4].data || [];

        renderEverything();
    }

    // =============================================
    // RENDER EVERYTHING
    // =============================================

    function renderEverything() {
        renderOverview();
        renderGoals();
        renderHabits();
        renderMilestones();
        renderReflections();
    }

    // =============================================
    // OVERVIEW
    // =============================================

    function renderOverview() {
        const activeGoals = goals.filter(
            goal => goal.status !== "completed"
        );

        if (getElement("growthGoalCount")) {
            getElement("growthGoalCount").textContent = activeGoals.length;
        }

        if (getElement("growthHabitCount")) {
            getElement("growthHabitCount").textContent = habits.length;
        }

        if (getElement("growthMilestoneCount")) {
            getElement("growthMilestoneCount").textContent =
                milestones.length;
        }
    }

    // =============================================
    // GOALS
    // =============================================

    function renderGoals() {
        const container = getElement("growthGoalsList");

        if (!container) return;

        if (goals.length === 0) {
            createEmptyState(
                container,
                "Your goals will appear here. Start with one small goal!"
            );
            return;
        }

        container.innerHTML = "";

        goals.forEach(goal => {
            const item = createElement(
                "div",
                "growth-item"
            );

            const content = createElement(
                "div",
                "growth-item-content"
            );

            const title = createElement("h3", "", goal.title);

            const description = createElement(
                "p",
                "",
                goal.description || "No description added."
            );

            content.append(title, description);

            const details = [];

            if (goal.category) {
                details.push(goal.category);
            }

            if (goal.target_date) {
                details.push(`Target: ${formatDate(goal.target_date)}`);
            }

            details.push(
                goal.status === "completed" ? "Completed" : "In progress"
            );

            content.appendChild(
                createElement("small", "", details.join(" · "))
            );

            const actions = createElement(
                "div",
                "growth-item-actions"
            );

            if (goal.status !== "completed") {
                actions.appendChild(
                    createButton("Complete", "", () => {
                        updateGoalStatus(goal.id, "completed");
                    })
                );
            } else {
                actions.appendChild(
                    createButton("Reopen", "", () => {
                        updateGoalStatus(goal.id, "active");
                    })
                );
            }

            actions.appendChild(
                createButton("Delete", "growth-delete-btn", () => {
                    deleteRecord(
                        "growth_goals",
                        goal.id,
                        "Goal deleted."
                    );
                })
            );

            item.append(content, actions);
            container.appendChild(item);
        });
    }

    async function addGoal(event) {
        event.preventDefault();

        const title = getElement("growthGoalTitle").value.trim();
        const description = getElement("growthGoalDescription").value.trim();
        const category = getElement("growthGoalCategory").value;
        const targetDate = getElement("growthGoalDate").value;

        if (!title) {
            setMessage("growthGoalMessage", "Please enter a goal.", true);
            return;
        }

        const { error } = await growthDB
            .from("growth_goals")
            .insert({
                user_id: growthUser.id,
                title,
                description,
                category,
                target_date: targetDate || null,
                status: "active"
            });

        if (error) {
            console.error("Goal saving error:", error);
            setMessage("growthGoalMessage", error.message, true);
            return;
        }

        getElement("growthGoalForm").reset();

        setMessage("growthGoalMessage", "Goal added successfully!");

        await loadGrowthData();
    }

    async function updateGoalStatus(id, status) {
        const { error } = await growthDB
            .from("growth_goals")
            .update({ status })
            .eq("id", id)
            .eq("user_id", growthUser.id);

        if (error) {
            console.error("Goal update error:", error);
            alert("Could not update this goal.");
            return;
        }

        await loadGrowthData();
    }

    // =============================================
    // HABITS
    // =============================================

    function renderHabits() {
        const container = getElement("growthHabitsList");

        if (!container) return;

        if (habits.length === 0) {
            createEmptyState(
                container,
                "No habits yet. Add a small habit you'd like to build."
            );
            return;
        }

        container.innerHTML = "";

        habits.forEach(habit => {
            const item = createElement("div", "growth-item");

            const content = createElement(
                "div",
                "growth-item-content"
            );

            const title = createElement("h3", "", habit.name);

            const completedToday = habitLogs.some(
                log =>
                    log.habit_id === habit.id &&
                    log.completed === true
            );

            if (completedToday) {
                item.classList.add("growth-completed");
            }

            const description = createElement(
                "p",
                "",
                completedToday
                    ? "Completed today. Well done!"
                    : "A small step counts."
            );

            content.append(title, description);

            const actions = createElement(
                "div",
                "growth-item-actions"
            );

            actions.appendChild(
                createButton(
                    completedToday ? "Undo today" : "Mark done",
                    "",
                    () => toggleHabit(habit, completedToday)
                )
            );

            actions.appendChild(
                createButton("Delete", "growth-delete-btn", () => {
                    deleteRecord(
                        "growth_habits",
                        habit.id,
                        "Habit deleted."
                    );
                })
            );

            item.append(content, actions);
            container.appendChild(item);
        });
    }

    async function addHabit(event) {
        event.preventDefault();

        const name = getElement("growthHabitName").value.trim();

        if (!name) {
            setMessage("growthHabitMessage", "Please enter a habit.", true);
            return;
        }

        const { error } = await growthDB
            .from("growth_habits")
            .insert({
                user_id: growthUser.id,
                name,
                active: true
            });

        if (error) {
            console.error("Habit saving error:", error);
            setMessage("growthHabitMessage", error.message, true);
            return;
        }

        getElement("growthHabitForm").reset();

        setMessage("growthHabitMessage", "Habit added successfully!");

        await loadGrowthData();
    }

    async function toggleHabit(habit, completedToday) {
        if (completedToday) {
            const { error } = await growthDB
                .from("growth_habit_logs")
                .delete()
                .eq("habit_id", habit.id)
                .eq("user_id", growthUser.id)
                .eq("log_date", today());

            if (error) {
                console.error("Habit log removal error:", error);
                alert("Could not update this habit.");
                return;
            }
        } else {
            const { error } = await growthDB
                .from("growth_habit_logs")
                .upsert(
                    {
                        user_id: growthUser.id,
                        habit_id: habit.id,
                        log_date: today(),
                        completed: true
                    },
                    {
                        onConflict: "habit_id,log_date"
                    }
                );

            if (error) {
                console.error("Habit completion error:", error);
                alert("Could not mark this habit as complete.");
                return;
            }
        }

        await loadGrowthData();
    }

    // =============================================
    // MILESTONES
    // =============================================

    function renderMilestones() {
        const container = getElement("growthMilestonesList");

        if (!container) return;

        if (milestones.length === 0) {
            createEmptyState(
                container,
                "Your achievements and special moments will appear here."
            );
            return;
        }

        container.innerHTML = "";

        milestones.forEach(milestone => {
            const item = createElement("div", "growth-item");

            const content = createElement(
                "div",
                "growth-item-content"
            );

            content.appendChild(
                createElement("h3", "", milestone.title)
            );

            content.appendChild(
                createElement(
                    "p",
                    "",
                    milestone.description || "A milestone worth remembering."
                )
            );

            if (milestone.milestone_date) {
                content.appendChild(
                    createElement(
                        "small",
                        "",
                        formatDate(milestone.milestone_date)
                    )
                );
            }

            const actions = createElement(
                "div",
                "growth-item-actions"
            );

            actions.appendChild(
                createButton("Delete", "growth-delete-btn", () => {
                    deleteRecord(
                        "growth_milestones",
                        milestone.id,
                        "Milestone deleted."
                    );
                })
            );

            item.append(content, actions);
            container.appendChild(item);
        });
    }

    async function addMilestone(event) {
        event.preventDefault();

        const title = getElement("growthMilestoneTitle").value.trim();
        const description = getElement(
            "growthMilestoneDescription"
        ).value.trim();

        const milestoneDate = getElement(
            "growthMilestoneDate"
        ).value;

        if (!title) {
            setMessage(
                "growthMilestoneMessage",
                "Please enter a milestone.",
                true
            );
            return;
        }

        const { error } = await growthDB
            .from("growth_milestones")
            .insert({
                user_id: growthUser.id,
                title,
                description,
                milestone_date: milestoneDate || null
            });

        if (error) {
            console.error("Milestone saving error:", error);
            setMessage("growthMilestoneMessage", error.message, true);
            return;
        }

        getElement("growthMilestoneForm").reset();

        getElement("growthMilestoneDate").value = today();

        setMessage(
            "growthMilestoneMessage",
            "Milestone saved successfully!"
        );

        await loadGrowthData();
    }

    // =============================================
    // REFLECTIONS
    // =============================================

    function renderReflections() {
        const container = getElement("growthReflectionsList");

        if (!container) return;

        if (reflections.length === 0) {
            createEmptyState(
                container,
                "Your reflections will appear here. Take a moment to write about your day."
            );
            return;
        }

        container.innerHTML = "";

        reflections.forEach(reflection => {
            const item = createElement(
                "div",
                "growth-reflection-item"
            );

            const date = createElement(
                "div",
                "growth-reflection-date",
                formatDate(reflection.reflection_date)
            );

            const content = createElement(
                "p",
                "",
                reflection.content
            );

            const actions = createElement(
                "div",
                "growth-item-actions"
            );

            actions.appendChild(
                createButton("Delete", "growth-delete-btn", () => {
                    deleteRecord(
                        "growth_reflections",
                        reflection.id,
                        "Reflection deleted."
                    );
                })
            );

            item.append(date, content, actions);
            container.appendChild(item);
        });
    }

    async function addReflection(event) {
        event.preventDefault();

        const content = getElement(
            "growthReflectionContent"
        ).value.trim();

        const reflectionDate = getElement(
            "growthReflectionDate"
        ).value;

        if (!content) {
            setMessage(
                "growthReflectionMessage",
                "Please write something before saving.",
                true
            );
            return;
        }

        const { error } = await growthDB
            .from("growth_reflections")
            .insert({
                user_id: growthUser.id,
                content,
                reflection_date: reflectionDate || today()
            });

        if (error) {
            console.error("Reflection saving error:", error);
            setMessage("growthReflectionMessage", error.message, true);
            return;
        }

        getElement("growthReflectionForm").reset();

        getElement("growthReflectionDate").value = today();

        setMessage(
            "growthReflectionMessage",
            "Reflection saved successfully!"
        );

        await loadGrowthData();
    }

    // =============================================
    // DELETE RECORD
    // =============================================

    async function deleteRecord(table, id, successMessage) {
        const confirmed = confirm(
            "Are you sure you want to delete this?"
        );

        if (!confirmed) return;

        const { error } = await growthDB
            .from(table)
            .delete()
            .eq("id", id)
            .eq("user_id", growthUser.id);

        if (error) {
            console.error("Delete error:", error);
            alert("Could not delete this record.");
            return;
        }

        console.log(successMessage);

        await loadGrowthData();
    }

    // =============================================
    // CONNECT FORMS
    // =============================================

    function connectForms() {
        const goalForm = getElement("growthGoalForm");
        const habitForm = getElement("growthHabitForm");
        const milestoneForm = getElement("growthMilestoneForm");
        const reflectionForm = getElement("growthReflectionForm");

        if (goalForm) {
            goalForm.addEventListener("submit", addGoal);
        }

        if (habitForm) {
            habitForm.addEventListener("submit", addHabit);
        }

        if (milestoneForm) {
            milestoneForm.addEventListener("submit", addMilestone);
        }

        if (reflectionForm) {
            reflectionForm.addEventListener("submit", addReflection);
        }
    }

    // =============================================
    // START
    // =============================================

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeGrowth
        );
    } else {
        initializeGrowth();
    }

})();
