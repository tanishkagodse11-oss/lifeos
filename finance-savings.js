
// ======================================
// LIFEOS — SAVINGS GOALS
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("savingsForm");
    const list = document.getElementById("savingsList");

    if (!form || !list) return;

    const nameInput = document.getElementById("savingsGoalName");
    const targetInput = document.getElementById("savingsTarget");
    const savedInput = document.getElementById("savingsSaved");
    const dateInput = document.getElementById("savingsDate");
    const message = document.getElementById("savingsMessage");

    let goals = [];
    let editingId = null;

    const db = () => window.supabaseClient;

    function currency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount);
    }

    function showMessage(text, error = false) {
        message.textContent = text;
        message.style.color = error ? "#b42318" : "#548568";
    }

    async function getUser() {
        const client = db();

        if (!client) throw new Error("Supabase connection not found.");

        const { data, error } = await client.auth.getSession();

        if (error) throw error;
        if (!data.session) throw new Error("Please log in first.");

        return data.session.user;
    }

    async function loadGoals() {
        try {
            const client = db();
            const user = await getUser();

            const { data, error } = await client
                .from("finance_savings_goals")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) throw error;

            goals = data || [];
            renderGoals();

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    function renderGoals() {
        list.innerHTML = "";

        if (goals.length === 0) {
            list.textContent = "No savings goals created yet.";
            list.className = "finance-empty";
            return;
        }

        list.className = "";

        goals.forEach(goal => {
            const target = Number(goal.target_amount);
            const saved = Number(goal.saved_amount);
            const remaining = Math.max(target - saved, 0);
            const percentage = target > 0
                ? Math.min((saved / target) * 100, 100)
                : 0;

            const card = document.createElement("div");
            card.className = "savings-goal-card";

            const heading = document.createElement("div");
            heading.className = "savings-goal-heading";

            const title = document.createElement("strong");
            title.textContent = goal.goal_name;

            const percent = document.createElement("span");
            percent.textContent = Math.round(percentage) + "%";

            heading.append(title, percent);

            const amounts = document.createElement("p");
            amounts.textContent =
                `${currency(saved)} saved of ${currency(target)}`;

            const progress = document.createElement("div");
            progress.className = "finance-budget-progress";

            const fill = document.createElement("div");
            fill.style.width = percentage + "%";
            progress.appendChild(fill);

            const remainingText = document.createElement("p");
            remainingText.className = "savings-remaining";
            remainingText.textContent = saved >= target
                ? "Goal completed!"
                : `${currency(remaining)} remaining`;

            const actions = document.createElement("div");
            actions.className = "savings-actions";

            const addButton = document.createElement("button");
            addButton.type = "button";
            addButton.textContent = "Add Savings";
            addButton.addEventListener("click", () => addSavings(goal));

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => editGoal(goal));

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteGoal(goal.id));

            actions.append(addButton, editButton, deleteButton);

            card.append(
                heading,
                amounts,
                progress,
                remainingText,
                actions
            );

            if (goal.target_date) {
                const date = document.createElement("small");
                date.textContent = "Target date: " + goal.target_date;
                card.appendChild(date);
            }

            list.appendChild(card);
        });
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const target = Number(targetInput.value);
        const saved = Number(savedInput.value);

        if (
            !nameInput.value.trim() ||
            !Number.isFinite(target) ||
            target <= 0 ||
            !Number.isFinite(saved) ||
            saved < 0 ||
            saved > target
        ) {
            showMessage(
                "Enter a name, a valid target, and savings between zero and the target.",
                true
            );
            return;
        }

        try {
            const client = db();
            const user = await getUser();

            const goalData = {
                user_id: user.id,
                goal_name: nameInput.value.trim(),
                target_amount: target,
                saved_amount: saved,
                target_date: dateInput.value || null
            };

            let result;

            if (editingId) {
                result = await client
                    .from("finance_savings_goals")
                    .update(goalData)
                    .eq("id", editingId)
                    .eq("user_id", user.id);
            } else {
                result = await client
                    .from("finance_savings_goals")
                    .insert([goalData]);
            }

            if (result.error) throw result.error;

            form.reset();
            savedInput.value = "0";
            editingId = null;

            document.getElementById("savingsSubmitButton").textContent =
                "Create Savings Goal";

            await loadGoals();
            showMessage("Savings goal saved!");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    });

    function editGoal(goal) {
        editingId = goal.id;

        nameInput.value = goal.goal_name;
        targetInput.value = goal.target_amount;
        savedInput.value = goal.saved_amount;
        dateInput.value = goal.target_date || "";

        document.getElementById("savingsSubmitButton").textContent =
            "Update Savings Goal";

        form.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    async function addSavings(goal) {
        const input = prompt(
            `How much would you like to add to "${goal.goal_name}"?`
        );

        if (input === null) return;

        const amount = Number(input);

        if (!Number.isFinite(amount) || amount <= 0) {
            showMessage("Enter a valid amount greater than zero.", true);
            return;
        }

        try {
            const client = db();
            const user = await getUser();

            const newSaved = Number(goal.saved_amount) + amount;

            const { error } = await client
                .from("finance_savings_goals")
                .update({ saved_amount: newSaved })
                .eq("id", goal.id)
                .eq("user_id", user.id);

            if (error) throw error;

            await loadGoals();
            showMessage("Savings updated!");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    async function deleteGoal(id) {
        if (!confirm("Delete this savings goal?")) return;

        try {
            const client = db();
            const user = await getUser();

            const { error } = await client
                .from("finance_savings_goals")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id);

            if (error) throw error;

            await loadGoals();
            showMessage("Savings goal deleted.");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    savedInput.value = "0";
    loadGoals();

});
