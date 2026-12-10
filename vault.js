/* =========================================
   LIFEOS — DIGITAL VAULT
   Documents, Contacts, Reminders,
   Inventory and Quick Notes
========================================= */

(() => {
    "use strict";

    const STORAGE_KEY = "lifeosDigitalVault";

    const emptyVault = {
        documents: [],
        contacts: [],
        reminders: [],
        inventory: [],
        notes: []
    };

    function loadVault() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (!saved || typeof saved !== "object") {
                return { ...emptyVault };
            }

            return {
                documents: Array.isArray(saved.documents) ? saved.documents : [],
                contacts: Array.isArray(saved.contacts) ? saved.contacts : [],
                reminders: Array.isArray(saved.reminders) ? saved.reminders : [],
                inventory: Array.isArray(saved.inventory) ? saved.inventory : [],
                notes: Array.isArray(saved.notes) ? saved.notes : []
            };
        } catch (error) {
            console.error("Vault loading error:", error);
            return { ...emptyVault };
        }
    }

    let vault = loadVault();

    function saveVault() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
        } catch (error) {
            console.error("Vault saving error:", error);
            alert("Could not save your changes. Your browser storage may be full.");
        }
    }

    function getElement(id) {
        return document.getElementById(id);
    }

    function getValue(id) {
        return getElement(id)?.value.trim() || "";
    }

    function showMessage(id, message) {
        const element = getElement(id);
        if (element) element.textContent = message;
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    function formatDate(date) {
        if (!date) return "No date added";

        const parsed = new Date(date + "T00:00:00");

        if (Number.isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function makeId() {
        return Date.now().toString(36) +
            Math.random().toString(36).slice(2, 8);
    }

    function renderList(containerId, items, emptyMessage, buildItem) {
        const container = getElement(containerId);
        if (!container) return;

        container.replaceChildren();

        if (items.length === 0) {
            container.appendChild(
                createElement("div", "vault-empty", emptyMessage)
            );
            return;
        }

        items.forEach(item => {
            container.appendChild(buildItem(item));
        });
    }

    function createVaultItem(title, details, id, collection) {
        const card = createElement("article", "vault-item");
        const content = createElement("div", "vault-item-content");

        content.appendChild(
            createElement("h3", "", title || "Untitled")
        );

        details.filter(Boolean).forEach(detail => {
            content.appendChild(
                createElement("p", "", detail)
            );
        });

        const deleteButton = createElement(
            "button",
            "vault-delete-btn",
            "Delete"
        );

        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => {
            if (!confirm("Delete this item from your Digital Vault?")) {
                return;
            }

            vault[collection] = vault[collection].filter(
                item => item.id !== id
            );

            saveVault();
            renderAll();
        });

        card.append(content, deleteButton);

        return card;
    }

    /* =========================================
       DOCUMENTS
    ========================================= */

    function renderDocuments() {
        renderList(
            "vaultDocumentsList",
            vault.documents,
            "No documents saved yet.",
            item => createVaultItem(
                item.name,
                [
                    "Category: " + item.category,
                    item.expiry ? "Expiry: " + formatDate(item.expiry) : "",
                    item.notes
                ],
                item.id,
                "documents"
            )
        );
    }

    function setupDocuments() {
        const form = getElement("vaultDocumentForm");
        if (!form) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            const name = getValue("vaultDocumentName");
            const category = getValue("vaultDocumentCategory");
            const expiry = getValue("vaultDocumentExpiry");
            const notes = getValue("vaultDocumentNotes");

            if (!name || !category) {
                showMessage(
                    "vaultDocumentMessage",
                    "Please enter a document name and category."
                );
                return;
            }

            vault.documents.unshift({
                id: makeId(),
                name,
                category,
                expiry,
                notes
            });

            saveVault();
            form.reset();
            showMessage("vaultDocumentMessage", "Document added successfully.");
            renderAll();
        });
    }

    /* =========================================
       CONTACTS
    ========================================= */

    function renderContacts() {
        renderList(
            "vaultContactsList",
            vault.contacts,
            "No contacts saved yet.",
            item => createVaultItem(
                item.name,
                [
                    item.relation ? "Category: " + item.relation : "",
                    item.number ? "Contact: " + item.number : ""
                ],
                item.id,
                "contacts"
            )
        );
    }

    function setupContacts() {
        const form = getElement("vaultContactForm");
        if (!form) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            const name = getValue("vaultContactName");
            const number = getValue("vaultContactNumber");
            const relation = getValue("vaultContactRelation");

            if (!name) {
                showMessage("vaultContactMessage", "Please enter a name.");
                return;
            }

            vault.contacts.unshift({
                id: makeId(),
                name,
                number,
                relation
            });

            saveVault();
            form.reset();
            showMessage("vaultContactMessage", "Contact added successfully.");
            renderAll();
        });
    }

    /* =========================================
       REMINDERS
    ========================================= */

    function renderReminders() {
        const sorted = [...vault.reminders].sort((a, b) => {
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date.localeCompare(b.date);
        });

        renderList(
            "vaultRemindersList",
            sorted,
            "No reminders saved yet.",
            item => createVaultItem(
                item.title,
                [
                    item.date ? "Date: " + formatDate(item.date) : "",
                    item.notes
                ],
                item.id,
                "reminders"
            )
        );
    }

    function setupReminders() {
        const form = getElement("vaultReminderForm");
        if (!form) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            const title = getValue("vaultReminderTitle");
            const date = getValue("vaultReminderDate");
            const notes = getValue("vaultReminderNotes");

            if (!title) {
                showMessage("vaultReminderMessage", "Please enter a reminder title.");
                return;
            }

            vault.reminders.unshift({
                id: makeId(),
                title,
                date,
                notes
            });

            saveVault();
            form.reset();
            showMessage("vaultReminderMessage", "Reminder added successfully.");
            renderAll();
        });
    }

    /* =========================================
       PERSONAL INVENTORY
    ========================================= */

    function renderInventory() {
        renderList(
            "vaultInventoryList",
            vault.inventory,
            "Your inventory is empty.",
            item => createVaultItem(
                item.name,
                [
                    item.category ? "Category: " + item.category : "",
                    item.notes
                ],
                item.id,
                "inventory"
            )
        );
    }

    function setupInventory() {
        const form = getElement("vaultInventoryForm");
        if (!form) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            const name = getValue("vaultItemName");
            const category = getValue("vaultItemCategory");
            const notes = getValue("vaultItemNotes");

            if (!name) {
                showMessage("vaultInventoryMessage", "Please enter an item name.");
                return;
            }

            vault.inventory.unshift({
                id: makeId(),
                name,
                category,
                notes
            });

            saveVault();
            form.reset();
            showMessage("vaultInventoryMessage", "Item added successfully.");
            renderAll();
        });
    }

    /* =========================================
       QUICK NOTES
    ========================================= */

    function renderNotes() {
        renderList(
            "vaultQuickNotesList",
            vault.notes,
            "No quick notes saved yet.",
            item => createVaultItem(
                item.title,
                [
                    item.content,
                    "Created: " + formatDate(item.date)
                ],
                item.id,
                "notes"
            )
        );
    }

    function setupNotes() {
        const form = getElement("vaultQuickNoteForm");
        if (!form) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            const title = getValue("vaultQuickNoteTitle");
            const content = getValue("vaultQuickNoteContent");

            if (!title || !content) {
                showMessage(
                    "vaultQuickNoteMessage",
                    "Please enter both a title and note."
                );
                return;
            }

            vault.notes.unshift({
                id: makeId(),
                title,
                content,
                date: new Date().toISOString().slice(0, 10)
            });

            saveVault();
            form.reset();
            showMessage("vaultQuickNoteMessage", "Note saved successfully.");
            renderAll();
        });
    }

    /* =========================================
       OVERVIEW COUNTS
    ========================================= */

    function updateCounts() {
        const counts = {
            vaultDocumentCount: vault.documents.length,
            vaultContactCount: vault.contacts.length,
            vaultReminderCount: vault.reminders.length
        };

        Object.entries(counts).forEach(([id, count]) => {
            const element = getElement(id);
            if (element) element.textContent = count;
        });
    }

    /* =========================================
       RENDER EVERYTHING
    ========================================= */

    function renderAll() {
        updateCounts();
        renderDocuments();
        renderContacts();
        renderReminders();
        renderInventory();
        renderNotes();
    }

    function init() {
        setupDocuments();
        setupContacts();
        setupReminders();
        setupInventory();
        setupNotes();

        renderAll();

        console.log("LifeOS Digital Vault initialized!");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();