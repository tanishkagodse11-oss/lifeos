
// ======================================
// LIFEOS — MONTHLY BUDGET MODULE
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("budgetForm");
    const budgetList = document.getElementById("budgetList");

    if (!form || !budgetList) return;

    const categoryInput = document.getElementById("budgetCategory");
    const amountInput = document.getElementById("budgetAmount");
    const monthInput = document.getElementById("budgetMonth");
    const message = document.getElementById("budgetMessage");

    let budgets = [];
    let expenses = [];

    const db = () => window.supabaseClient;

    function getMonthStart() {
        return monthInput.value + "-01";
    }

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

    async function loadBudgets() {
        try {
            const client = db();
            const user = await getUser();
            const month = getMonthStart();

            const nextMonth = new Date(
                Number(month.slice(0, 4)),
                Number(month.slice(5, 7)),
                1
            );

            const endDate = new Date(
                nextMonth.getFullYear(),
                nextMonth.getMonth() + 1,
                0
            ).toISOString().slice(0, 10);

            const { data: budgetData, error: budgetError } = await client
                .from("finance_budgets")
                .select("*")
                .eq("user_id", user.id)
                .eq("month", month);

            if (budgetError) throw budgetError;

            const { data: expenseData, error: expenseError } = await client
                .from("finance_transactions")
                .select("*")
                .eq("user_id", user.id)
                .eq("type", "expense")
                .gte("transaction_date", month)
                .lte("transaction_date", endDate);

            if (expenseError) throw expenseError;

            budgets = budgetData || [];
            expenses = expenseData || [];

            renderBudgets();

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    function renderBudgets() {
        budgetList.innerHTML = "";

        if (budgets.length === 0) {
            budgetList.textContent = "No budgets added for this month yet.";
            budgetList.className = "finance-empty";
            return;
        }

        budgetList.className = "";

        budgets.forEach(budget => {
            const spent = expenses
                .filter(item => item.category === budget.category)
                .reduce((total, item) => total + Number(item.amount), 0);

            const limit = Number(budget.monthly_limit);
            const remaining = limit - spent;
            const percentage = limit > 0
                ? Math.min((spent / limit) * 100, 100)
                : 0;

            const card = document.createElement("div");
            card.className = "budget-item";

            const heading = document.createElement("div");
            heading.className = "budget-item-heading";

            const title = document.createElement("strong");
            title.textContent = budget.category;

            const limitText = document.createElement("span");
            limitText.textContent = currency(limit);

            heading.append(title, limitText);

            const progress = document.createElement("div");
            progress.className = "finance-budget-progress";

            const fill = document.createElement("div");
            fill.style.width = percentage + "%";

            if (spent > limit) {
                fill.style.background = "#b65c64";
            }

            progress.appendChild(fill);

            const details = document.createElement("p");
            details.className = "budget-details";
            details.textContent =
                `Spent: ${currency(spent)} • ` +
                (remaining >= 0
                    ? `Remaining: ${currency(remaining)}`
                    : `Over budget by: ${currency(Math.abs(remaining))}`);

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete Budget";

            deleteButton.addEventListener("click", () => {
                deleteBudget(budget.id);
            });

            card.append(heading, progress, details, deleteButton);
            budgetList.appendChild(card);
        });
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const amount = Number(amountInput.value);

        if (!Number.isFinite(amount) || amount <= 0) {
            showMessage("Enter a valid budget amount.", true);
            return;
        }

        try {
            const client = db();
            const user = await getUser();

            const newBudget = {
                user_id: user.id,
                category: categoryInput.value,
                monthly_limit: amount,
                month: getMonthStart()
            };

            const { error } = await client
                .from("finance_budgets")
                .upsert(newBudget, {
                    onConflict: "user_id,category,month"
                });

            if (error) throw error;

            amountInput.value = "";

            await loadBudgets();
            showMessage("Monthly budget saved!");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    });

    async function deleteBudget(id) {
        if (!confirm("Delete this monthly budget?")) return;

        try {
            const client = db();
            const user = await getUser();

            const { error } = await client
                .from("finance_budgets")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id);

            if (error) throw error;

            await loadBudgets();
            showMessage("Budget deleted.");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    monthInput.value = new Date().toISOString().slice(0, 7);

    monthInput.addEventListener("change", loadBudgets);

    loadBudgets();

});
