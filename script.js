
// ======================================
// LIFEOS - COMPLETE MAIN SCRIPT
// ======================================


// ======================================
// 1. SIDEBAR NAVIGATION
// ======================================

const navigationButtons = document.querySelectorAll(".app-nav-btn");
const appPages = document.querySelectorAll(".app-page");

function showPage(pageName) {

    const targetPage = document.getElementById(pageName + "Page");

    if (!targetPage) return;

    appPages.forEach(page => {
        page.hidden = page !== targetPage;
        page.classList.toggle("active", page === targetPage);
    });

    navigationButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

}

navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

if (document.getElementById("dashboardPage")) {
    showPage("dashboard");
}


// ======================================
// 2. DASHBOARD CARDS
// ======================================

const lifeAreaCards = document.querySelectorAll(".life-area-card");

const cardPages = {
    health: "health",
    nutrition: "nutrition",
    academics: "study",
    productivity: "productivity",
    "personal growth": "growth",
    journal: "journal"
};

lifeAreaCards.forEach(card => {

    const heading = card.querySelector("h3");

    if (!heading) return;

    const pageName = cardPages[heading.textContent.trim().toLowerCase()];

    if (!pageName) return;

    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    card.addEventListener("click", () => showPage(pageName));

    card.addEventListener("keydown", event => {

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            showPage(pageName);
        }

    });

});


// ======================================
// 3. THEME SWITCHER
// ======================================

const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("lifeosTheme");

if (savedTheme === "pulse") {
    document.body.classList.add("pulse-theme");
}

function updateThemeButton() {

    if (!themeToggle) return;

    themeToggle.textContent =
        document.body.classList.contains("pulse-theme")
            ? "Switch to Essence"
            : "Switch to Pulse";

}

updateThemeButton();

if (themeToggle) {

    themeToggle.addEventListener("click", () => {

        document.body.classList.toggle("pulse-theme");

        const currentTheme =
            document.body.classList.contains("pulse-theme")
                ? "pulse"
                : "essence";

        localStorage.setItem("lifeosTheme", currentTheme);

        updateThemeButton();

        window.dispatchEvent(new Event("lifeos-theme-change"));

    });

}


// ======================================
// 4. SUPABASE CONNECTION
// ======================================

const supabaseClient = window.supabaseClient;


// ======================================
// 5. PRODUCTIVITY - TASK ELEMENTS
// ======================================

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskCategory = document.getElementById("taskCategory");
const taskPriority = document.getElementById("taskPriority");
const taskDueDate = document.getElementById("taskDueDate");
const taskProject = document.getElementById("taskProject");

const taskList = document.getElementById("taskList");
const taskMessage = document.getElementById("taskMessage");

const taskSearch = document.getElementById("taskSearch");
const taskFilter = document.getElementById("taskFilter");
const categoryFilter = document.getElementById("categoryFilter");
const projectFilter = document.getElementById("projectFilter");

const taskSubmitBtn = document.getElementById("taskSubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const totalTasksDisplay = document.getElementById("totalTasks");
const completedTasksDisplay = document.getElementById("completedTasks");
const pendingTasksDisplay = document.getElementById("pendingTasks");
const overdueTasksDisplay = document.getElementById("overdueTasks");

const progressPercentage = document.getElementById("progressPercentage");
const progressBar = document.getElementById("progressBar");


// ======================================
// 6. PROJECT ELEMENTS
// ======================================

const projectForm = document.getElementById("projectForm");
const projectFormCard = document.getElementById("projectFormCard");

const projectName = document.getElementById("projectName");
const projectDescription = document.getElementById("projectDescription");
const projectTargetDate = document.getElementById("projectTargetDate");
const projectStatus = document.getElementById("projectStatus");

const projectSubmitBtn = document.getElementById("projectSubmitBtn");
const projectFormTitle = document.getElementById("projectFormTitle");

const showProjectFormBtn = document.getElementById("showProjectFormBtn");
const cancelProjectBtn = document.getElementById("cancelProjectBtn");

const projectMessage = document.getElementById("projectMessage");
const projectsGrid = document.getElementById("projectsGrid");
const projectsCount = document.getElementById("projectsCount");


// ======================================
// 7. APPLICATION STATE
// ======================================

let tasks = [];
let projects = [];

let currentUser = null;

let editingTaskId = null;
let editingProjectId = null;

let taskRequestInProgress = false;
let projectRequestInProgress = false;


// ======================================
// 8. MESSAGE HELPERS
// ======================================

function showTaskMessage(message, isError = false) {

    if (!taskMessage) return;

    taskMessage.textContent = message;

    taskMessage.style.color = isError
        ? "#B42318"
        : "var(--muted-text)";

}

function showProjectMessage(message, isError = false) {

    if (!projectMessage) return;

    projectMessage.textContent = message;

    projectMessage.style.color = isError
        ? "#B42318"
        : "var(--muted-text)";

}


// ======================================
// 9. DATE HELPERS
// ======================================

function getLocalDate() {

    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function formatDueDate(dateString) {

    if (!dateString) return "No deadline";

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}

function isOverdue(task) {

    return Boolean(
        task.due_date &&
        !task.completed &&
        task.due_date < getLocalDate()
    );

}


// ======================================
// 10. TASK STATISTICS
// ======================================

function updateTaskStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    const overdue = tasks.filter(
        task => isOverdue(task)
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    if (totalTasksDisplay) {
        totalTasksDisplay.textContent = total;
    }

    if (completedTasksDisplay) {
        completedTasksDisplay.textContent = completed;
    }

    if (pendingTasksDisplay) {
        pendingTasksDisplay.textContent = pending;
    }

    if (overdueTasksDisplay) {
        overdueTasksDisplay.textContent = overdue;
    }

    if (progressPercentage) {
        progressPercentage.textContent = percentage + "%";
    }

    if (progressBar) {
        progressBar.style.width = percentage + "%";
    }

}


// ======================================
// 11. PROJECT DROPDOWNS
// ======================================

function populateProjectDropdowns() {

    if (taskProject) {

        const previousValue = taskProject.value;

        taskProject.replaceChildren();

        const noProjectOption = document.createElement("option");
        noProjectOption.value = "";
        noProjectOption.textContent = "No project";

        taskProject.appendChild(noProjectOption);

        projects.forEach(project => {

            const option = document.createElement("option");

            option.value = project.id;
            option.textContent = project.name;

            taskProject.appendChild(option);

        });

        taskProject.value = projects.some(
            project => project.id === previousValue
        ) ? previousValue : "";

    }

    if (projectFilter) {

        const previousValue = projectFilter.value;

        projectFilter.replaceChildren();

        const allOption = document.createElement("option");
        allOption.value = "all";
        allOption.textContent = "All Projects";

        const noProjectOption = document.createElement("option");
        noProjectOption.value = "none";
        noProjectOption.textContent = "No Project";

        projectFilter.appendChild(allOption);
        projectFilter.appendChild(noProjectOption);

        projects.forEach(project => {

            const option = document.createElement("option");

            option.value = project.id;
            option.textContent = project.name;

            projectFilter.appendChild(option);

        });

        projectFilter.value =
            previousValue === "all" ||
            previousValue === "none" ||
            projects.some(project => project.id === previousValue)
                ? previousValue
                : "all";

    }

}


// ======================================
// 12. FILTER TASKS
// ======================================

function getFilteredTasks() {

    const search = taskSearch
        ? taskSearch.value.trim().toLowerCase()
        : "";

    const filter = taskFilter
        ? taskFilter.value
        : "all";

    const category = categoryFilter
        ? categoryFilter.value
        : "all";

    const selectedProject = projectFilter
        ? projectFilter.value
        : "all";

    return tasks.filter(task => {

        const matchesSearch = task.title
            .toLowerCase()
            .includes(search);

        const matchesCategory =
            category === "all" ||
            task.category === category;

        let matchesStatus = true;

        if (filter === "pending") {
            matchesStatus = !task.completed;
        }

        if (filter === "completed") {
            matchesStatus = task.completed;
        }

        if (filter === "overdue") {
            matchesStatus = isOverdue(task);
        }

        let matchesProject = true;

        if (selectedProject === "none") {
            matchesProject = !task.project_id;
        } else if (selectedProject !== "all") {
            matchesProject = task.project_id === selectedProject;
        }

        return (
            matchesSearch &&
            matchesCategory &&
            matchesStatus &&
            matchesProject
        );

    });

}


// ======================================
// 13. DISPLAY TASKS
// ======================================

function displayTasks() {

    if (!taskList) return;

    taskList.replaceChildren();

    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {

        const empty = document.createElement("p");

        empty.className = "task-empty-state";

        empty.textContent = tasks.length === 0
            ? "No tasks yet. Create your first task!"
            : "No tasks match your search or filters.";

        taskList.appendChild(empty);

        updateTaskStatistics();
        displayProjects();

        return;

    }

    filteredTasks.forEach(task => {

        const item = document.createElement("article");

        item.className = "productivity-task-item";

        if (task.completed) {
            item.classList.add("is-completed");
        }


        // CHECKBOX

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", "Complete task");

        checkbox.addEventListener("change", async () => {

            await updateTask(task.id, {
                completed: checkbox.checked
            });

        });


        // CONTENT

        const content = document.createElement("div");

        content.className = "productivity-task-content";

        const title = document.createElement("div");

        title.className = "productivity-task-title";
        title.textContent = task.title;

        content.appendChild(title);


        // METADATA

        const metadata = document.createElement("div");

        metadata.className = "productivity-task-meta";


        const category = document.createElement("span");

        category.className = "task-tag";
        category.textContent = task.category || "Personal";

        metadata.appendChild(category);


        const priority = document.createElement("span");

        priority.className = "task-tag priority-" + task.priority;

        priority.textContent =
            (task.priority || "medium").charAt(0).toUpperCase() +
            (task.priority || "medium").slice(1);

        metadata.appendChild(priority);


        const deadline = document.createElement("span");

        deadline.className = "task-tag";
        deadline.textContent = formatDueDate(task.due_date);

        metadata.appendChild(deadline);


        // LINKED PROJECT

        if (task.project_id) {

            const linkedProject = projects.find(
                project => project.id === task.project_id
            );

            if (linkedProject) {

                const projectTag = document.createElement("span");

                projectTag.className = "task-tag";
                projectTag.textContent = "Project: " + linkedProject.name;

                metadata.appendChild(projectTag);

            }

        }


        if (isOverdue(task)) {

            const overdue = document.createElement("span");

            overdue.className = "task-overdue";
            overdue.textContent = "OVERDUE";

            metadata.appendChild(overdue);

        }

        content.appendChild(metadata);


        // ACTIONS

        const actions = document.createElement("div");

        actions.className = "productivity-task-actions";


        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            startEditingTask(task);
        });


        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            await deleteTask(task.id);
        });


        actions.appendChild(editButton);
        actions.appendChild(deleteButton);


        item.appendChild(checkbox);
        item.appendChild(content);
        item.appendChild(actions);

        taskList.appendChild(item);

    });

    updateTaskStatistics();
    displayProjects();

}


// ======================================
// 14. LOAD TASKS
// ======================================

async function loadTasks() {

    if (!supabaseClient || !currentUser) return;

    showTaskMessage("Loading your tasks...");

    try {

        const { data, error } = await supabaseClient
            .from("tasks")
            .select("id, title, completed, priority, category, due_date, created_at, project_id")
            .eq("user_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        tasks = data || [];

        displayTasks();

        showTaskMessage("Your tasks are up to date.");

    } catch (error) {

        console.error("Loading tasks failed:", error);

        showTaskMessage(
            "Could not load tasks: " + error.message,
            true
        );

    }

}


// ======================================
// 15. ADD TASK
// ======================================

async function addTask(taskData) {

    const { data, error } = await supabaseClient
        .from("tasks")
        .insert({
            user_id: currentUser.id,
            title: taskData.title,
            category: taskData.category,
            priority: taskData.priority,
            due_date: taskData.due_date || null,
            project_id: taskData.project_id || null,
            completed: false
        })
        .select("id, title, completed, priority, category, due_date, created_at, project_id")
        .single();

    if (error) throw error;

    tasks.unshift(data);

}


// ======================================
// 16. EDIT TASK
// ======================================

function startEditingTask(task) {

    editingTaskId = task.id;

    taskInput.value = task.title;
    taskCategory.value = task.category || "Personal";
    taskPriority.value = task.priority || "medium";
    taskDueDate.value = task.due_date || "";

    if (taskProject) {
        taskProject.value = task.project_id || "";
    }

    taskSubmitBtn.textContent = "Save Changes";

    cancelEditBtn.hidden = false;

    taskInput.focus();

    showTaskMessage("Editing task: " + task.title);

    taskForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


function resetTaskForm() {

    editingTaskId = null;

    taskForm.reset();

    taskCategory.value = "Personal";
    taskPriority.value = "medium";

    if (taskProject) {
        taskProject.value = "";
    }

    taskSubmitBtn.textContent = "Add Task";

    cancelEditBtn.hidden = true;

}


// ======================================
// 17. UPDATE TASK
// ======================================

async function updateTask(taskId, changes) {

    if (!currentUser || taskRequestInProgress) return;

    const originalTask = tasks.find(
        task => task.id === taskId
    );

    if (!originalTask) return;

    const previousTask = { ...originalTask };

    Object.assign(originalTask, changes);

    displayTasks();

    taskRequestInProgress = true;

    try {

        const { data, error } = await supabaseClient
            .from("tasks")
            .update(changes)
            .eq("id", taskId)
            .eq("user_id", currentUser.id)
            .select("id")
            .single();

        if (error) throw error;

        if (!data) {
            throw new Error("Task was not updated.");
        }

        showTaskMessage("Task updated successfully.");

    } catch (error) {

        Object.assign(originalTask, previousTask);

        displayTasks();

        console.error("Task update failed:", error);

        showTaskMessage(
            "Could not update task: " + error.message,
            true
        );

    } finally {

        taskRequestInProgress = false;

    }

}


// ======================================
// 18. DELETE TASK
// ======================================

async function deleteTask(taskId) {

    if (!currentUser || taskRequestInProgress) return;

    const originalTasks = [...tasks];

    tasks = tasks.filter(
        task => task.id !== taskId
    );

    displayTasks();

    taskRequestInProgress = true;

    try {

        const { data, error } = await supabaseClient
            .from("tasks")
            .delete()
            .eq("id", taskId)
            .eq("user_id", currentUser.id)
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("Task could not be deleted.");
        }

        showTaskMessage("Task deleted successfully.");

    } catch (error) {

        tasks = originalTasks;

        displayTasks();

        console.error("Task deletion failed:", error);

        showTaskMessage(
            "Could not delete task: " + error.message,
            true
        );

    } finally {

        taskRequestInProgress = false;

    }

}


// ======================================
// 19. TASK FORM SUBMISSION
// ======================================

if (taskForm) {

    taskForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (!currentUser) {
            showTaskMessage("Please log in first.", true);
            return;
        }

        if (taskRequestInProgress) return;

        const title = taskInput.value.trim();

        if (!title) {
            showTaskMessage("Please enter a task name.", true);
            return;
        }

        const taskData = {
            title: title,
            category: taskCategory.value,
            priority: taskPriority.value,
            due_date: taskDueDate.value || null,
            project_id: taskProject ? taskProject.value || null : null
        };

        taskRequestInProgress = true;
        taskSubmitBtn.disabled = true;

        try {

            if (editingTaskId !== null) {

                const taskId = editingTaskId;

                const { data, error } = await supabaseClient
                    .from("tasks")
                    .update(taskData)
                    .eq("id", taskId)
                    .eq("user_id", currentUser.id)
                    .select("id, title, completed, priority, category, due_date, created_at, project_id")
                    .single();

                if (error) throw error;

                tasks = tasks.map(task =>
                    task.id === taskId ? data : task
                );

                showTaskMessage("Task edited successfully.");

            } else {

                await addTask(taskData);

                showTaskMessage("Task added successfully.");

            }

            resetTaskForm();
            displayTasks();

        } catch (error) {

            console.error("Saving task failed:", error);

            showTaskMessage(
                "Could not save task: " + error.message,
                true
            );

        } finally {

            taskRequestInProgress = false;
            taskSubmitBtn.disabled = false;

        }

    });

}


// ======================================
// 20. CANCEL TASK EDIT
// ======================================

if (cancelEditBtn) {

    cancelEditBtn.addEventListener("click", () => {

        resetTaskForm();

        showTaskMessage("Editing cancelled.");

    });

}


// ======================================
// 21. TASK SEARCH AND FILTERS
// ======================================

if (taskSearch) {
    taskSearch.addEventListener("input", displayTasks);
}

if (taskFilter) {
    taskFilter.addEventListener("change", displayTasks);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", displayTasks);
}

if (projectFilter) {
    projectFilter.addEventListener("change", displayTasks);
}


// ======================================
// 22. LOAD PROJECTS
// ======================================

async function loadProjects() {

    if (!supabaseClient || !currentUser) return;

    showProjectMessage("Loading your projects...");

    try {

        const { data, error } = await supabaseClient
            .from("projects")
            .select("id, name, description, status, target_date, created_at")
            .eq("user_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        projects = data || [];

        populateProjectDropdowns();
        displayProjects();
        displayTasks();

        showProjectMessage("Your projects are up to date.");

    } catch (error) {

        console.error("Loading projects failed:", error);

        showProjectMessage(
            "Could not load projects: " + error.message,
            true
        );

    }

}


// ======================================
// 23. PROJECT FORM CONTROLS
// ======================================

function openProjectForm() {

    if (!projectFormCard) return;

    projectForm.reset();

    editingProjectId = null;

    projectFormCard.hidden = false;

    projectFormTitle.textContent = "Create a Project";
    projectSubmitBtn.textContent = "Save Project";

    showProjectMessage("");

    projectFormCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    projectName.focus();

}


function resetProjectForm() {

    if (!projectForm) return;

    projectForm.reset();

    editingProjectId = null;

    projectFormCard.hidden = true;

    projectFormTitle.textContent = "Create a Project";
    projectSubmitBtn.textContent = "Save Project";

    showProjectMessage("");

}


if (showProjectFormBtn) {

    showProjectFormBtn.addEventListener("click", () => {
        openProjectForm();
    });

}

if (cancelProjectBtn) {

    cancelProjectBtn.addEventListener("click", () => {
        resetProjectForm();
    });

}


// ======================================
// 24. PROJECT PROGRESS
// ======================================

function getProjectProgress(projectId) {

    const projectTasks = tasks.filter(
        task => task.project_id === projectId
    );

    const total = projectTasks.length;

    const completed = projectTasks.filter(
        task => task.completed
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    return {
        total,
        completed,
        percentage
    };

}


// ======================================
// 25. DISPLAY PROJECTS
// ======================================

function displayProjects() {

    if (!projectsGrid) return;

    projectsGrid.replaceChildren();

    if (projectsCount) {

        projectsCount.textContent =
            projects.length +
            (projects.length === 1 ? " Project" : " Projects");

    }

    if (projects.length === 0) {

        const empty = document.createElement("p");

        empty.className = "project-empty-state";
        empty.textContent = "No projects yet. Create your first project!";

        projectsGrid.appendChild(empty);

        return;

    }

    projects.forEach(project => {

        const card = document.createElement("article");

        card.className = "project-card";


        // PROJECT TOP

        const top = document.createElement("div");

        top.className = "project-card-top";

        const heading = document.createElement("h3");

        heading.textContent = project.name;

        const status = document.createElement("span");

        status.className = "project-status";
        status.textContent =
            (project.status || "active").charAt(0).toUpperCase() +
            (project.status || "active").slice(1);

        top.appendChild(heading);
        top.appendChild(status);


        // DESCRIPTION

        const description = document.createElement("p");

        description.className = "project-description";

        description.textContent =
            project.description || "No description added.";


        // PROGRESS

        const progress = getProjectProgress(project.id);

        const progressInfo = document.createElement("div");

        progressInfo.className = "project-progress-info";

        const progressLabel = document.createElement("span");

        progressLabel.textContent = "Task progress";

        const progressValue = document.createElement("strong");

        progressValue.textContent = progress.percentage + "%";

        progressInfo.appendChild(progressLabel);
        progressInfo.appendChild(progressValue);


        const progressTrack = document.createElement("div");

        progressTrack.className = "project-progress-track";

        const progressFill = document.createElement("div");

        progressFill.className = "project-progress-fill";
        progressFill.style.width = progress.percentage + "%";

        progressTrack.appendChild(progressFill);


        const taskCount = document.createElement("p");

        taskCount.className = "project-task-count";

        taskCount.textContent =
            progress.completed + " of " +
            progress.total + " tasks completed";


        // DEADLINE

        const deadline = document.createElement("p");

        deadline.className = "project-deadline";

        deadline.textContent =
            "Target date: " + formatDueDate(project.target_date);


        // FOOTER

        const footer = document.createElement("div");

        footer.className = "project-card-footer";

        const actions = document.createElement("div");

        actions.className = "project-card-actions";


        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            startEditingProject(project);
        });


        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            await deleteProject(project.id);
        });


        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        footer.appendChild(actions);


        // BUILD CARD

        card.appendChild(top);
        card.appendChild(description);
        card.appendChild(progressInfo);
        card.appendChild(progressTrack);
        card.appendChild(taskCount);
        card.appendChild(deadline);
        card.appendChild(footer);

        projectsGrid.appendChild(card);

    });

}


// ======================================
// 26. CREATE OR UPDATE PROJECT
// ======================================

if (projectForm) {

    projectForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (!currentUser) {
            showProjectMessage("Please log in first.", true);
            return;
        }

        if (projectRequestInProgress) return;

        const name = projectName.value.trim();

        if (!name) {
            showProjectMessage("Please enter a project name.", true);
            return;
        }

        const projectData = {
            name: name,
            description: projectDescription.value.trim(),
            target_date: projectTargetDate.value || null,
            status: projectStatus.value
        };

        projectRequestInProgress = true;
        projectSubmitBtn.disabled = true;

        try {

            if (editingProjectId !== null) {

                const projectId = editingProjectId;

                const { data, error } = await supabaseClient
                    .from("projects")
                    .update(projectData)
                    .eq("id", projectId)
                    .eq("user_id", currentUser.id)
                    .select("id, name, description, status, target_date, created_at")
                    .single();

                if (error) throw error;

                if (!data) {
                    throw new Error("Project was not updated.");
                }

                projects = projects.map(project =>
                    project.id === projectId ? data : project
                );

                showProjectMessage("Project updated successfully.");

            } else {

                const { data, error } = await supabaseClient
                    .from("projects")
                    .insert({
                        user_id: currentUser.id,
                        ...projectData
                    })
                    .select("id, name, description, status, target_date, created_at")
                    .single();

                if (error) throw error;

                projects.unshift(data);

                showProjectMessage("Project created successfully.");

            }

            resetProjectForm();

            populateProjectDropdowns();
            displayProjects();
            displayTasks();

        } catch (error) {

            console.error("Saving project failed:", error);

            showProjectMessage(
                "Could not save project: " + error.message,
                true
            );

        } finally {

            projectRequestInProgress = false;
            projectSubmitBtn.disabled = false;

        }

    });

}


// ======================================
// 27. EDIT PROJECT
// ======================================

function startEditingProject(project) {

    editingProjectId = project.id;

    projectName.value = project.name;
    projectDescription.value = project.description || "";
    projectTargetDate.value = project.target_date || "";
    projectStatus.value = project.status || "active";

    projectFormCard.hidden = false;

    projectFormTitle.textContent = "Edit Project";
    projectSubmitBtn.textContent = "Save Changes";

    showProjectMessage("Editing project: " + project.name);

    projectFormCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    projectName.focus();

}


// ======================================
// 28. DELETE PROJECT
// ======================================

async function deleteProject(projectId) {

    if (!currentUser || projectRequestInProgress) return;

    const confirmed = window.confirm(
        "Delete this project? Its tasks will remain, but they will no longer be linked to this project."
    );

    if (!confirmed) return;

    const originalProjects = [...projects];
    const originalTasks = [...tasks];

    projects = projects.filter(
        project => project.id !== projectId
    );

    tasks = tasks.map(task => {

        if (task.project_id === projectId) {
            return { ...task, project_id: null };
        }

        return task;

    });

    populateProjectDropdowns();
    displayProjects();
    displayTasks();

    projectRequestInProgress = true;

    try {

        const { data, error } = await supabaseClient
            .from("projects")
            .delete()
            .eq("id", projectId)
            .eq("user_id", currentUser.id)
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("Project could not be deleted.");
        }

        showProjectMessage("Project deleted successfully.");
        showTaskMessage("Tasks from the deleted project are now unlinked.");

    } catch (error) {

        projects = originalProjects;
        tasks = originalTasks;

        populateProjectDropdowns();
        displayProjects();
        displayTasks();

        console.error("Project deletion failed:", error);

        showProjectMessage(
            "Could not delete project: " + error.message,
            true
        );

    } finally {

        projectRequestInProgress = false;

    }

}


// ======================================
// 29. INITIALIZE PRODUCTIVITY
// ======================================

async function initializeProductivity() {

    if (!taskForm) return;

    if (!supabaseClient) {

        showTaskMessage(
            "Supabase connection is unavailable.",
            true
        );

        showProjectMessage(
            "Supabase connection is unavailable.",
            true
        );

        return;

    }

    try {

        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        if (!data.session) {

            showTaskMessage("Please log in to manage your tasks.", true);

            return;

        }

        currentUser = data.session.user;

        await loadProjects();
        await loadTasks();

        populateProjectDropdowns();
        displayProjects();
        displayTasks();

    } catch (error) {

        console.error("Productivity initialization failed:", error);

        showTaskMessage(
            "Unable to connect: " + error.message,
            true
        );

    }

}

initializeProductivity();


// ======================================
// 30. LANDING PAGE ANIMATIONS
// ======================================

if (document.body.classList.contains("landing-page")) {

    const landingPage = document.body;

    const revealElements =
        document.querySelectorAll(".reveal-content");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
        reducedMotion ||
        !("IntersectionObserver" in window)
    ) {

        revealElements.forEach(element => {
            element.classList.add("is-visible");
        });

    } else {

        landingPage.classList.add("motion-ready");

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("is-visible");

                        observer.unobserve(entry.target);

                    }

                });

            },
            { threshold: 0.15 }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });

    }


    function updateSunsetScroll() {

        if (!landingPage.classList.contains("pulse-theme")) {

            landingPage.style.setProperty(
                "--sunset-position",
                "0%"
            );

            return;

        }

        const maxScroll =
            document.documentElement.scrollHeight - window.innerHeight;

        const progress = maxScroll > 0
            ? window.scrollY / maxScroll
            : 0;

        landingPage.style.setProperty(
            "--sunset-position",
            `${progress * 100}%`
        );

    }

    let animationFrameActive = false;

    window.addEventListener("scroll", () => {

        if (animationFrameActive) return;

        animationFrameActive = true;

        window.requestAnimationFrame(() => {

            updateSunsetScroll();

            animationFrameActive = false;

        });

    }, { passive: true });

    window.addEventListener(
        "lifeos-theme-change",
        updateSunsetScroll
    );

    updateSunsetScroll();

}


// ======================================
// LIFEOS MAIN SCRIPT ENDS
// ======================================
