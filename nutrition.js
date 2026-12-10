
/* =========================================
   LIFEOS — NUTRITION MODULE
   Supabase-powered meal, water and notes tracker
========================================= */

(() => {
    "use strict";

    const nutritionSupabase = window.supabaseClient;

    if (!nutritionSupabase) {
        console.error("Nutrition: Supabase client not found.");
        return;
    }

    // =====================================
    // 1. ELEMENTS
    // =====================================

    const mealForm = document.getElementById("nutritionMealForm");
    const mealType = document.getElementById("nutritionMealType");
    const foodName = document.getElementById("nutritionFoodName");
    const mealTime = document.getElementById("nutritionMealTime");
    const mealNotes = document.getElementById("nutritionMealNotes");
    const saveMealBtn = document.getElementById("nutritionSaveMealBtn");
    const cancelEditBtn = document.getElementById("nutritionCancelEditBtn");
    const mealMessage = document.getElementById("nutritionMealMessage");
    const mealList = document.getElementById("nutritionMealList");

    const waterNumber = document.getElementById("nutritionWaterNumber");
    const waterMessage = document.getElementById("nutritionWaterMessage");
    const addWaterBtn = document.getElementById("nutritionAddWater");
    const removeWaterBtn = document.getElementById("nutritionRemoveWater");

    const dailyNotes = document.getElementById("nutritionDailyNotes");
    const saveNotesBtn = document.getElementById("nutritionSaveNotesBtn");
    const notesMessage = document.getElementById("nutritionNotesMessage");

    // =====================================
    // 2. STATE
    // =====================================

    let currentUser = null;
    let editingMealId = null;
    let waterGlasses = 0;

    // =====================================
    // 3. DATE HELPERS
    // =====================================

    function getLocalDate() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function displayTodayDate() {
        const dateElement = document.getElementById("nutritionTodayDate");

        if (dateElement) {
            dateElement.textContent = new Date().toLocaleDateString(
                "en-IN",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );
        }
    }

    // =====================================
    // 4. MESSAGE HELPER
    // =====================================

    function showMessage(element, message, isError = false) {
        if (!element) return;

        element.textContent = message;
        element.style.color = isError ? "#c0392b" : "";
    }

    // =====================================
    // 5. AUTHENTICATION
    // =====================================

    async function getCurrentUser() {
        const { data, error } = await nutritionSupabase.auth.getUser();

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error("Please log in to use Nutrition.");
        }

        currentUser = data.user;
    }

    // =====================================
    // 6. LOAD MEALS
    // =====================================

    async function loadMeals() {
        if (!currentUser || !mealList) return;

        const today = getLocalDate();

        const { data, error } = await nutritionSupabase
            .from("nutrition_meals")
            .select("*")
            .eq("user_id", currentUser.id)
            .eq("meal_date", today)
            .order("meal_time", { ascending: true });

        if (error) {
            console.error("Nutrition meal loading error:", error);
            showMessage(mealMessage, "Could not load meals.", true);
            return;
        }

        renderMeals(data || []);
        updateMealCount(data || []);
    }

    // =====================================
    // 7. DISPLAY MEALS
    // =====================================

    function renderMeals(meals) {
        if (!mealList) return;

        mealList.replaceChildren();

        if (meals.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.textContent = "No meals recorded today. Add your first entry!";
            emptyMessage.className = "nutrition-empty";
            mealList.appendChild(emptyMessage);
            return;
        }

        meals.forEach((meal) => {
            const card = document.createElement("div");
            card.className = "nutrition-meal-card";

            const details = document.createElement("div");
            details.className = "nutrition-meal-details";

            const heading = document.createElement("h3");
            heading.textContent = meal.food_name;

            const type = document.createElement("p");
            type.textContent = meal.meal_type;

            const time = document.createElement("p");
            time.textContent = meal.meal_time
                ? `Time: ${meal.meal_time.slice(0, 5)}`
                : "";

            details.append(heading, type, time);

            if (meal.notes) {
                const note = document.createElement("p");
                note.textContent = meal.notes;
                note.className = "nutrition-meal-note";
                details.appendChild(note);
            }

            const actions = document.createElement("div");
            actions.className = "nutrition-meal-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => {
                startMealEdit(meal);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => {
                deleteMeal(meal.id);
            });

            actions.append(editButton, deleteButton);
            card.append(details, actions);
            mealList.appendChild(card);
        });
    }

    // =====================================
    // 8. MEAL COUNT
    // =====================================

    function updateMealCount(meals) {
        const countElement = document.getElementById("nutritionMealCount");

        if (countElement) {
            countElement.textContent = meals.length;
        }
    }

    // =====================================
    // 9. SAVE MEAL
    // =====================================

    if (mealForm) {
        mealForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!currentUser) return;

            const name = foodName?.value.trim();

            if (!name) {
                showMessage(mealMessage, "Please enter a food name.", true);
                return;
            }

            const mealData = {
                user_id: currentUser.id,
                meal_type: mealType?.value || "Other",
                food_name: name,
                meal_time: mealTime?.value || null,
                notes: mealNotes?.value.trim() || null,
                meal_date: getLocalDate()
            };

            if (saveMealBtn) {
                saveMealBtn.disabled = true;
                saveMealBtn.textContent = "Saving...";
            }

            let result;

            if (editingMealId) {
                result = await nutritionSupabase
                    .from("nutrition_meals")
                    .update(mealData)
                    .eq("id", editingMealId)
                    .eq("user_id", currentUser.id);
            } else {
                result = await nutritionSupabase
                    .from("nutrition_meals")
                    .insert([mealData]);
            }

            if (saveMealBtn) {
                saveMealBtn.disabled = false;
                saveMealBtn.textContent = "Save Meal";
            }

            if (result.error) {
                console.error("Nutrition meal save error:", result.error);
                showMessage(mealMessage, "Could not save meal. Please try again.", true);
                return;
            }

            showMessage(
                mealMessage,
                editingMealId ? "Meal updated successfully!" : "Meal saved successfully!"
            );

            resetMealForm();
            await loadMeals();
        });
    }

    // =====================================
    // 10. EDIT MEAL
    // =====================================

    function startMealEdit(meal) {
        editingMealId = meal.id;

        if (mealType) mealType.value = meal.meal_type;
        if (foodName) foodName.value = meal.food_name;
        if (mealTime) mealTime.value = meal.meal_time || "";
        if (mealNotes) mealNotes.value = meal.notes || "";

        if (saveMealBtn) saveMealBtn.textContent = "Update Meal";
        if (cancelEditBtn) cancelEditBtn.hidden = false;

        showMessage(mealMessage, "Editing your meal entry.");
        mealForm?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // =====================================
    // 11. RESET MEAL FORM
    // =====================================

    function resetMealForm() {
        editingMealId = null;
        mealForm?.reset();

        if (saveMealBtn) saveMealBtn.textContent = "Save Meal";
        if (cancelEditBtn) cancelEditBtn.hidden = true;
    }

    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            resetMealForm();
            showMessage(mealMessage, "Editing cancelled.");
        });
    }

    // =====================================
    // 12. DELETE MEAL
    // =====================================

    async function deleteMeal(mealId) {
        if (!currentUser) return;

        const confirmed = window.confirm("Delete this meal entry?");

        if (!confirmed) return;

        const { error } = await nutritionSupabase
            .from("nutrition_meals")
            .delete()
            .eq("id", mealId)
            .eq("user_id", currentUser.id);

        if (error) {
            console.error("Nutrition meal delete error:", error);
            showMessage(mealMessage, "Could not delete meal.", true);
            return;
        }

        showMessage(mealMessage, "Meal deleted.");
        await loadMeals();
    }

    // =====================================
    // 13. LOAD WATER
    // =====================================

    async function loadWater() {
        if (!currentUser) return;

        const today = getLocalDate();

        const { data, error } = await nutritionSupabase
            .from("nutrition_water")
            .select("glasses")
            .eq("user_id", currentUser.id)
            .eq("log_date", today)
            .maybeSingle();

        if (error) {
            console.error("Nutrition water loading error:", error);
            showMessage(waterMessage, "Could not load water record.", true);
            return;
        }

        waterGlasses = data?.glasses || 0;
        updateWaterDisplay();
    }

    // =====================================
    // 14. UPDATE WATER DISPLAY
    // =====================================

    function updateWaterDisplay() {
        if (waterNumber) {
            waterNumber.textContent = waterGlasses;
        }

        const waterCount = document.getElementById("nutritionWaterCount");

        if (waterCount) {
            waterCount.textContent = waterGlasses;
        }
    }

    // =====================================
    // 15. SAVE WATER
    // =====================================

    async function saveWater() {
        if (!currentUser) return;

        const today = getLocalDate();

        const { error } = await nutritionSupabase
            .from("nutrition_water")
            .upsert(
                {
                    user_id: currentUser.id,
                    log_date: today,
                    glasses: waterGlasses
                },
                {
                    onConflict: "user_id,log_date"
                }
            );

        if (error) {
            console.error("Nutrition water save error:", error);
            showMessage(waterMessage, "Could not save water record.", true);
            return;
        }

        updateWaterDisplay();
        showMessage(waterMessage, "Water record updated.");
    }

    // =====================================
    // 16. WATER BUTTONS
    // =====================================

    if (addWaterBtn) {
        addWaterBtn.addEventListener("click", async () => {
            waterGlasses++;
            await saveWater();
        });
    }

    if (removeWaterBtn) {
        removeWaterBtn.addEventListener("click", async () => {
            if (waterGlasses > 0) {
                waterGlasses--;
                await saveWater();
            }
        });
    }

    // =====================================
    // 17. LOAD DAILY NOTES
    // =====================================

    async function loadDailyNotes() {
        if (!currentUser || !dailyNotes) return;

        const today = getLocalDate();

        const { data, error } = await nutritionSupabase
            .from("nutrition_notes")
            .select("content")
            .eq("user_id", currentUser.id)
            .eq("note_date", today)
            .maybeSingle();

        if (error) {
            console.error("Nutrition notes loading error:", error);
            showMessage(notesMessage, "Could not load daily notes.", true);
            return;
        }

        dailyNotes.value = data?.content || "";
    }

    // =====================================
    // 18. SAVE DAILY NOTES
    // =====================================

    if (saveNotesBtn) {
        saveNotesBtn.addEventListener("click", async () => {
            if (!currentUser) return;

            const content = dailyNotes?.value.trim() || "";

            saveNotesBtn.disabled = true;
            saveNotesBtn.textContent = "Saving...";

            const { error } = await nutritionSupabase
                .from("nutrition_notes")
                .upsert(
                    {
                        user_id: currentUser.id,
                        note_date: getLocalDate(),
                        content: content
                    },
                    {
                        onConflict: "user_id,note_date"
                    }
                );

            saveNotesBtn.disabled = false;
            saveNotesBtn.textContent = "Save Notes";

            if (error) {
                console.error("Nutrition notes save error:", error);
                showMessage(notesMessage, "Could not save notes.", true);
                return;
            }

            showMessage(notesMessage, "Daily notes saved!");
        });
    }

    // =====================================
    // 19. INITIALIZE NUTRITION
    // =====================================

    async function initializeNutrition() {
        displayTodayDate();

        try {
            await getCurrentUser();

            await Promise.all([
                loadMeals(),
                loadWater(),
                loadDailyNotes()
            ]);

            console.log("LifeOS Nutrition initialized successfully!");

        } catch (error) {
            console.error("Nutrition initialization error:", error);
            showMessage(
                mealMessage,
                error.message || "Nutrition could not be initialized.",
                true
            );
        }
    }

    initializeNutrition();

})();
