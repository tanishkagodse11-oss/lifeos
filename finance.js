// ======================================
// LIFEOS — FINANCE MODULE
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("financeForm");
    const transactionList = document.getElementById("financeTransactions");

    if (!form || !transactionList) return;

    const amountInput = document.getElementById("financeAmount");
    const typeInput = document.getElementById("financeType");
    const categoryInput = document.getElementById("financeCategory");
    const descriptionInput = document.getElementById("financeDescription");
    const dateInput = document.getElementById("financeDate");

    const incomeDisplay = document.getElementById("financeIncome");
    const expenseDisplay = document.getElementById("financeExpense");
    const balanceDisplay = document.getElementById("financeBalance");
    const message = document.getElementById("financeMessage");

    let transactions = [];

    const client = () => window.supabaseClient;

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
        const db = client();

        if (!db) {
            throw new Error("Supabase connection not found.");
        }

        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            throw new Error("Please log in first.");
        }

        return data.session.user;
    }

    async function loadTransactions() {
        try {
            const db = client();
            const user = await getUser();

            const { data, error } = await db
                .from("finance_transactions")
                .select("*")
                .eq("user_id", user.id)
                .order("transaction_date", { ascending: false });

            if (error) throw error;

            transactions = data || [];

            renderTransactions();
            updateSummary();

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    function updateSummary() {
        const now = new Date();

        const monthly = transactions.filter(item => {
            const date = new Date(item.transaction_date + "T00:00:00");

            return date.getMonth() === now.getMonth()
                && date.getFullYear() === now.getFullYear();
        });

        const income = monthly
            .filter(item => item.type === "income")
            .reduce((total, item) => total + Number(item.amount), 0);

        const expenses = monthly
            .filter(item => item.type === "expense")
            .reduce((total, item) => total + Number(item.amount), 0);

        incomeDisplay.textContent = currency(income);
        expenseDisplay.textContent = currency(expenses);
        balanceDisplay.textContent = currency(income - expenses);
    }

    function renderTransactions() {
        transactionList.innerHTML = "";

        if (transactions.length === 0) {
            transactionList.textContent = "No transactions added yet.";
            transactionList.className = "finance-empty";
            return;
        }

        transactionList.className = "";

        transactions.forEach(item => {
            const row = document.createElement("div");
            row.className = "finance-transaction";

            const details = document.createElement("div");

            const title = document.createElement("strong");
            title.textContent = item.description || item.category;

            const info = document.createElement("small");
            info.textContent =
                `${item.category} • ${item.transaction_date}`;

            details.append(title, info);

            const amount = document.createElement("strong");
            amount.textContent =
                `${item.type === "income" ? "+" : "-"}${currency(item.amount)}`;

            amount.style.color =
                item.type === "income" ? "#548568" : "#b65c64";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteTransaction(item.id);
            });

            const rightSide = document.createElement("div");
            rightSide.append(amount, deleteButton);

            row.append(details, rightSide);
            transactionList.appendChild(row);
        });
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const amount = Number(amountInput.value);

        if (!Number.isFinite(amount) || amount <= 0) {
            showMessage("Enter a valid amount.", true);
            return;
        }

        try {
            const db = client();
            const user = await getUser();

            const newTransaction = {
                user_id: user.id,
                amount,
                type: typeInput.value,
                category: categoryInput.value,
                description: descriptionInput.value.trim(),
                transaction_date: dateInput.value
            };

            const { error } = await db
                .from("finance_transactions")
                .insert([newTransaction]);

            if (error) throw error;

            form.reset();
            dateInput.value = new Date().toISOString().slice(0, 10);

            await loadTransactions();

            showMessage("Transaction saved successfully!");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    });

    async function deleteTransaction(id) {
        if (!confirm("Delete this transaction?")) return;

        try {
            const db = client();
            const user = await getUser();

            const { error } = await db
                .from("finance_transactions")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id);

            if (error) throw error;

            await loadTransactions();
            showMessage("Transaction deleted.");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);
        }
    }

    dateInput.value = new Date().toISOString().slice(0, 10);

    loadTransactions();

});