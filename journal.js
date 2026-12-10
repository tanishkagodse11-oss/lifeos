
/* =========================================
   LIFEOS — JOURNAL MODULE
   Supabase-powered Journal
========================================= */

(() => {
    "use strict";

    // SUPABASE CLIENT
    const journalSupabase = window.supabaseClient;

    // DOM ELEMENTS
    const journalForm = document.getElementById("journalForm");
    const journalTitle = document.getElementById("journalTitle");
    const journalDate = document.getElementById("journalDate");
    const journalContent = document.getElementById("journalContent");
    const journalFormHeading = document.getElementById("journalFormHeading");
    const journalSaveBtn = document.getElementById("journalSaveBtn");
    const journalCancelBtn = document.getElementById("journalCancelBtn");
    const journalMessage = document.getElementById("journalMessage");
    const journalEntries = document.getElementById("journalEntries");
    const journalSearch = document.getElementById("journalSearch");

    let allJournalEntries = [];
    let editingJournalId = null;


    // =========================================
    // 1. INITIALIZE JOURNAL
    // =========================================

    function initializeJournal() {

        if (!journalForm || !journalEntries) {
            console.error("Journal HTML elements were not found.");
            return;
        }

        if (!journalSupabase) {
            console.error("Supabase client is missing.");
            showJournalMessage("Supabase connection is missing.", "error");
            return;
        }

        setTodayDate();

        journalForm.addEventListener("submit", saveJournalEntry);

        journalCancelBtn?.addEventListener("click", cancelJournalEdit);

        journalSearch?.addEventListener("input", () => {
            renderJournalEntries(journalSearch.value);
        });

        loadJournalEntries();

        console.log("LifeOS Journal initialized!");
    }


    // =========================================
    // 2. SET TODAY'S DATE
    // =========================================

    function setTodayDate() {

        const today = new Date();

        const localDate =
            today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0") + "-" +
            String(today.getDate()).padStart(2, "0");

        journalDate.value = localDate;
    }


    // =========================================
    // 3. DISPLAY MESSAGE
    // =========================================

    function showJournalMessage(message, type = "info") {

        if (!journalMessage) return;

        journalMessage.textContent = message;
        journalMessage.className = "journal-message " + type;
    }


    // =========================================
    // 4. GET SELECTED MOOD
    // =========================================

    function getSelectedMood() {

        const selected = document.querySelector(
            'input[name="journalMood"]:checked'
        );

        return selected ? selected.value : "";
    }


    // =========================================
    // 5. LOAD JOURNAL ENTRIES
    // =========================================

    async function loadJournalEntries() {

        try {

            const { data: authData, error: authError } =
                await journalSupabase.auth.getUser();

            if (authError) throw authError;

            const user = authData.user;

            if (!user) {
                showJournalMessage(
                    "Please sign in to use your journal.",
                    "error"
                );
                return;
            }

            const { data, error } = await journalSupabase
                .from("journal_entries")
                .select("*")
                .eq("user_id", user.id)
                .order("entry_date", { ascending: false })
                .order("created_at", { ascending: false });

            if (error) throw error;

            allJournalEntries = data || [];

            renderJournalEntries();

        } catch (error) {

            console.error("Journal loading error:", error);

            showJournalMessage(
                "Unable to load journal entries: " + error.message,
                "error"
            );
        }
    }


    // =========================================
    // 6. SAVE OR UPDATE ENTRY
    // =========================================

    async function saveJournalEntry(event) {

        // Prevent page refresh and form submission
        event.preventDefault();

        const title = journalTitle.value.trim();
        const content = journalContent.value.trim();
        const mood = getSelectedMood();
        const entryDate = journalDate.value;

        if (!title || !content || !mood || !entryDate) {

            showJournalMessage(
                "Please complete all journal fields.",
                "error"
            );

            return;
        }

        journalSaveBtn.disabled = true;

        showJournalMessage("Saving your entry...", "info");

        try {

            const { data: authData, error: authError } =
                await journalSupabase.auth.getUser();

            if (authError) throw authError;

            const user = authData.user;

            if (!user) {
                throw new Error("Please sign in again.");
            }

            const entry = {
                title: title,
                content: content,
                mood: mood,
                entry_date: entryDate
            };

            let result;

            if (editingJournalId !== null) {

                result = await journalSupabase
                    .from("journal_entries")
                    .update(entry)
                    .eq("id", editingJournalId)
                    .eq("user_id", user.id)
                    .select();

            } else {

                result = await journalSupabase
                    .from("journal_entries")
                    .insert({
                        ...entry,
                        user_id: user.id
                    })
                    .select();
            }

            if (result.error) throw result.error;

            if (!result.data || result.data.length === 0) {
                throw new Error(
                    "No entry was saved. Please try again."
                );
            }

            showJournalMessage(
                editingJournalId !== null
                    ? "Journal entry updated successfully."
                    : "Journal entry saved successfully.",
                "success"
            );

            resetJournalForm();

            await loadJournalEntries();

        } catch (error) {

            console.error("Journal save error:", error);

            showJournalMessage(
                "Unable to save entry: " + error.message,
                "error"
            );

        } finally {

            journalSaveBtn.disabled = false;
        }
    }


    // =========================================
    // 7. RENDER JOURNAL ENTRIES
    // =========================================

    function renderJournalEntries(searchTerm = "") {

        journalEntries.replaceChildren();

        const search = searchTerm.trim().toLowerCase();

        const filteredEntries = allJournalEntries.filter(entry => {

            const searchableText = [
                entry.title,
                entry.content,
                entry.mood,
                entry.entry_date
            ].join(" ").toLowerCase();

            return searchableText.includes(search);
        });

        if (filteredEntries.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "journal-empty";

            emptyMessage.textContent = search
                ? "No journal entries match your search."
                : "No journal entries yet. Write your first entry!";

            journalEntries.appendChild(emptyMessage);

            return;
        }

        filteredEntries.forEach(entry => {

            const card = document.createElement("article");
            card.className = "journal-entry-card";

            const heading = document.createElement("h3");
            heading.textContent = entry.title;

            const meta = document.createElement("div");
            meta.className = "journal-entry-meta";

            const date = document.createElement("span");
            date.textContent = formatJournalDate(entry.entry_date);

            const mood = document.createElement("span");
            mood.textContent = "Mood: " + entry.mood;

            meta.append(date, mood);

            const content = document.createElement("p");
            content.className = "journal-entry-content";
            content.textContent = entry.content;

            const actions = document.createElement("div");
            actions.className = "journal-entry-actions";

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.className = "journal-edit-btn";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {
                editJournalEntry(entry.id);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "journal-delete-btn";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteJournalEntry(entry.id);
            });

            actions.append(editButton, deleteButton);

            card.append(heading, meta, content, actions);

            journalEntries.appendChild(card);
        });
    }


    // =========================================
    // 8. FORMAT DATE
    // =========================================

    function formatJournalDate(dateString) {

        if (!dateString) return "";

        const parts = dateString.split("-");

        if (parts.length !== 3) return dateString;

        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
        );

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }


    // =========================================
    // 9. EDIT JOURNAL ENTRY
    // =========================================

    function editJournalEntry(id) {

        const entry = allJournalEntries.find(
            item => item.id === id
        );

        if (!entry) return;

        editingJournalId = id;

        journalTitle.value = entry.title;
        journalContent.value = entry.content;
        journalDate.value = entry.entry_date;

        const moodRadio = document.querySelector(
            `input[name="journalMood"][value="${CSS.escape(entry.mood)}"]`
        );

        if (moodRadio) {
            moodRadio.checked = true;
        }

        journalFormHeading.textContent = "Edit Journal Entry";
        journalSaveBtn.textContent = "Update Entry";

        if (journalCancelBtn) {
            journalCancelBtn.hidden = false;
        }

        showJournalMessage(
            "You are editing an existing entry.",
            "info"
        );

        journalForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }


    // =========================================
    // 10. DELETE JOURNAL ENTRY
    // =========================================

    async function deleteJournalEntry(id) {

        const confirmed = window.confirm(
            "Are you sure you want to delete this journal entry?"
        );

        if (!confirmed) return;

        try {

            const { data: authData, error: authError } =
                await journalSupabase.auth.getUser();

            if (authError) throw authError;

            const user = authData.user;

            if (!user) {
                throw new Error("Please sign in again.");
            }

            const { data, error } = await journalSupabase
                .from("journal_entries")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id)
                .select();

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("Entry could not be deleted.");
            }

            showJournalMessage(
                "Journal entry deleted.",
                "success"
            );

            await loadJournalEntries();

        } catch (error) {

            console.error("Journal delete error:", error);

            showJournalMessage(
                "Unable to delete entry: " + error.message,
                "error"
            );
        }
    }


    // =========================================
    // 11. CANCEL EDIT
    // =========================================

    function cancelJournalEdit() {

        resetJournalForm();

        showJournalMessage(
            "Editing cancelled.",
            "info"
        );
    }


    // =========================================
    // 12. RESET FORM
    // =========================================

    function resetJournalForm() {

        journalForm.reset();

        editingJournalId = null;

        setTodayDate();

        journalFormHeading.textContent = "Write a New Entry";
        journalSaveBtn.textContent = "Save Entry";

        if (journalCancelBtn) {
            journalCancelBtn.hidden = true;
        }
    }


    // =========================================
    // 13. START JOURNAL
    // =========================================

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeJournal
        );

    } else {

        initializeJournal();
    }

})();
