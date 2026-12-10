
// ======================================
// LIFEOS — FINANCE ANALYTICS
// ======================================

let incomeExpenseChart = null;
let expenseCategoryChart = null;
let monthlyTrendChart = null;

document.addEventListener("DOMContentLoaded", loadFinanceAnalytics);

async function loadFinanceAnalytics() {
    const supabase = window.supabaseClient;

    if (!supabase || typeof Chart === "undefined") {
        console.error("Supabase or Chart.js is not available.");
        return;
    }

    const { data: { user }, error: authError } =
        await supabase.auth.getUser();

    if (authError || !user) {
        console.error("User not logged in.");
        return;
    }

    const { data: transactions, error } = await supabase
        .from("finance_transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("transaction_date", { ascending: true });

    if (error) {
        console.error("Analytics loading error:", error.message);
        return;
    }

    createFinanceCharts(transactions || []);
}


// ======================================
// CURRENCY FORMAT
// ======================================

function formatINR(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount);
}


// ======================================
// CREATE ALL CHARTS
// ======================================

function createFinanceCharts(transactions) {

    const today = new Date();

    const currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    const currentMonthTransactions = transactions.filter(item =>
        item.transaction_date?.startsWith(currentMonth)
    );

    const income = currentMonthTransactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = currentMonthTransactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);


    // INCOME VS EXPENSES

    const incomeCanvas = document.getElementById("incomeExpenseChart");

    if (incomeCanvas) {
        if (incomeExpenseChart) incomeExpenseChart.destroy();

        incomeExpenseChart = new Chart(incomeCanvas, {
            type: "bar",
            data: {
                labels: ["Income", "Expenses"],
                datasets: [{
                    label: "Amount",
                    data: [income, expenses],
                    backgroundColor: ["#668B72", "#B66B65"],
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => formatINR(context.raw)
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value => formatINR(value)
                        }
                    }
                }
            }
        });
    }


    // EXPENSE BREAKDOWN

    const categoryTotals = {};

    currentMonthTransactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            const category = item.category || "Other";

            categoryTotals[category] =
                (categoryTotals[category] || 0) +
                Number(item.amount);
        });

    const categoryCanvas =
        document.getElementById("expenseCategoryChart");

    if (categoryCanvas) {
        if (expenseCategoryChart) expenseCategoryChart.destroy();

        expenseCategoryChart = new Chart(categoryCanvas, {
            type: "doughnut",
            data: {
                labels: Object.keys(categoryTotals).length
                    ? Object.keys(categoryTotals)
                    : ["No expenses yet"],
                datasets: [{
                    data: Object.keys(categoryTotals).length
                        ? Object.values(categoryTotals)
                        : [1],
                    backgroundColor: [
                        "#9B6A70",
                        "#C49A6C",
                        "#788B78",
                        "#7889A5",
                        "#A18AB0",
                        "#C58D78"
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: context =>
                                context.label === "No expenses yet"
                                    ? context.label
                                    : context.label + ": " +
                                      formatINR(context.raw)
                        }
                    }
                }
            }
        });
    }


    // MONTHLY FINANCIAL TRENDS

    const months = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        months.push({
            key: date.getFullYear() + "-" +
                String(date.getMonth() + 1).padStart(2, "0"),
            label: date.toLocaleString("en-IN", {
                month: "short",
                year: "2-digit"
            })
        });
    }

    const monthlyIncome = months.map(month =>
        transactions
            .filter(item =>
                item.type === "income" &&
                item.transaction_date?.startsWith(month.key)
            )
            .reduce((sum, item) => sum + Number(item.amount), 0)
    );

    const monthlyExpenses = months.map(month =>
        transactions
            .filter(item =>
                item.type === "expense" &&
                item.transaction_date?.startsWith(month.key)
            )
            .reduce((sum, item) => sum + Number(item.amount), 0)
    );

    const trendCanvas =
        document.getElementById("monthlyTrendChart");

    if (trendCanvas) {
        if (monthlyTrendChart) monthlyTrendChart.destroy();

        monthlyTrendChart = new Chart(trendCanvas, {
            type: "line",
            data: {
                labels: months.map(month => month.label),
                datasets: [
                    {
                        label: "Income",
                        data: monthlyIncome,
                        borderColor: "#668B72",
                        backgroundColor: "#668B72",
                        tension: 0.35
                    },
                    {
                        label: "Expenses",
                        data: monthlyExpenses,
                        borderColor: "#B66B65",
                        backgroundColor: "#B66B65",
                        tension: 0.35
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: context =>
                                context.dataset.label + ": " +
                                formatINR(context.raw)
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value => formatINR(value)
                        }
                    }
                }
            }
        });
    }
}
