
document.addEventListener("DOMContentLoaded", async function () {

    const app = document.querySelector(".app-layout");
    const userName = document.getElementById("userName");
    const logoutBtn = document.getElementById("logoutBtn");

    const supabaseClient = window.supabaseClient;

    // Check Supabase connection
    if (!supabaseClient) {
        alert("Supabase connection failed. Please check your configuration.");
        window.location.href = "login.html";
        return;
    }

    // Verify logged-in user
    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        if (!session) {
            window.location.href = "login.html";
            return;
        }

        const user = session.user;

        const name =
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "there";

        if (userName) {
            userName.textContent = name;
        }

        if (app) {
            app.style.visibility = "visible";
        }

        console.log("LifeOS dashboard authenticated!");

    } catch (error) {
        console.error("Dashboard authentication error:", error);
        alert("Unable to verify your login. Please sign in again.");
        window.location.href = "login.html";
        return;
    }

    // Logout functionality
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function () {

            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out...";

            const { error } = await supabaseClient.auth.signOut();

            if (error) {
                console.error("Logout error:", error);
                alert("Logout failed. Please try again.");
                logoutBtn.disabled = false;
                logoutBtn.textContent = "Log Out";
                return;
            }

            window.location.href = "login.html";
        });
    }

});
