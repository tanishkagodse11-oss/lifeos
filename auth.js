
document.addEventListener("DOMContentLoaded", function () {

    // Check Supabase connection
    const supabaseClient = window.supabaseClient;

    if (!supabaseClient) {
        console.error("LifeOS: Supabase client not initialized.");

        const message = document.getElementById("authMessage");

        if (message) {
            message.textContent = "Supabase connection failed. Please check your configuration.";
        }

        return;
    }

    console.log("LifeOS authentication ready!");

    // SIGN IN
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const message = document.getElementById("authMessage");
            const button = loginForm.querySelector("button");

            button.disabled = true;
            message.textContent = "Signing in...";

            try {
                const { error } = await supabaseClient.auth.signInWithPassword({
                    email: email,
                    password: password
                });

                if (error) throw error;

                message.textContent = "Login successful!";
                window.location.href = "dashboard.html";

            } catch (error) {
                message.textContent = error.message;
                console.error("Login error:", error);
            } finally {
                button.disabled = false;
            }
        });
    }

    // SIGN UP
    const signupForm = document.getElementById("signupForm");

    if (signupForm) {
        signupForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const message = document.getElementById("authMessage");
            const button = signupForm.querySelector("button");

            button.disabled = true;
            message.textContent = "Creating your account...";

            try {
                const { data, error } = await supabaseClient.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        data: {
                            full_name: fullName
                        }
                    }
                });

                if (error) throw error;

                if (data.session) {
                    message.textContent = "Account created successfully!";
                    window.location.href = "dashboard.html";
                } else {
                    message.textContent = "Account created! Please confirm your email before signing in.";
                }

            } catch (error) {
                message.textContent = error.message;
                console.error("Signup error:", error);
            } finally {
                button.disabled = false;
            }
        });
    }

});
