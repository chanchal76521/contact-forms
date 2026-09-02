// ========================================
// API CONFIGURATION
// ========================================

const API_URL = "https://jsonplaceholder.typicode.com/todos";


// ========================================
// VARIABLES
// ========================================

let todos = [];

let currentFilter = "all";

let searchTerm = "";

let editingTodoId = null;


// ========================================
// DOM ELEMENTS
// ========================================

const todoList = document.getElementById("todoList");

const todoForm = document.getElementById("todoForm");

const todoInput = document.getElementById("todoInput");

const searchInput = document.getElementById("searchInput");

const loading = document.getElementById("loading");

const errorMessage = document.getElementById("errorMessage");

const emptyState = document.getElementById("emptyState");

const totalTasks = document.getElementById("totalTasks");

const activeTasks = document.getElementById("activeTasks");

const completedTasks = document.getElementById("completedTasks");

const itemsLeft = document.getElementById("itemsLeft");

const progressPercent = document.getElementById("progressPercent");

const progressText = document.getElementById("progressText");

const currentDate = document.getElementById("currentDate");

const themeBtn = document.getElementById("themeBtn");

const editModal = document.getElementById("editModal");

const editInput = document.getElementById("editInput");

const saveEdit = document.getElementById("saveEdit");

const cancelEdit = document.getElementById("cancelEdit");

const closeModal = document.getElementById("closeModal");

const clearCompleted = document.getElementById("clearCompleted");


// ========================================
// INITIALIZE APP
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    showCurrentDate();

    loadTheme();

    fetchTodos();

});


// ========================================
// SHOW CURRENT DATE
// ========================================

function showCurrentDate() {

    const date = new Date();

    currentDate.textContent = date.toLocaleDateString(
        "en-IN",
        {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );

}


// ========================================
// FETCH TODOS FROM API
// ========================================

async function fetchTodos() {

    showLoading(true);

    hideError();

    try {

        const response = await fetch(
            `${API_URL}?_limit=10`
        );


        if (!response.ok) {

            throw new Error(
                "Failed to fetch todos"
            );

        }


        const data = await response.json();


        todos = data.map(todo => ({

            id: todo.id,

            title: todo.title,

            completed: todo.completed

        }));


        // Check LocalStorage
        const savedTodos =
            JSON.parse(
                localStorage.getItem("myTodos")
            );


        if (savedTodos && savedTodos.length > 0) {

            todos = savedTodos;

        }


        renderTodos();


    } catch (error) {

        console.error(error);

        showError(
            "Unable to load tasks. Please check your internet connection."
        );

    } finally {

        showLoading(false);

    }

}


// ========================================
// RENDER TODOS
// ========================================

function renderTodos() {

    let filteredTodos = [...todos];


    // Filter
    if (currentFilter === "active") {

        filteredTodos =
            filteredTodos.filter(
                todo => !todo.completed
            );

    }


    if (currentFilter === "completed") {

        filteredTodos =
            filteredTodos.filter(
                todo => todo.completed
            );

    }


    // Search
    if (searchTerm.trim() !== "") {

        filteredTodos =
            filteredTodos.filter(todo =>
                todo.title
                    .toLowerCase()
                    .includes(
                        searchTerm.toLowerCase()
                    )
            );

    }


    todoList.innerHTML = "";


    if (filteredTodos.length === 0) {

        emptyState.classList.remove("hide");

    } else {

        emptyState.classList.add("hide");


        filteredTodos.forEach(todo => {

            const todoElement =
                createTodoElement(todo);

            todoList.appendChild(todoElement);

        });

    }


    updateStats();

}


// ========================================
// CREATE TODO ELEMENT
// ========================================

function createTodoElement(todo) {

    const item =
        document.createElement("div");


    item.className =
        `todo-item ${
            todo.completed ? "completed" : ""
        }`;


    item.innerHTML = `

        <div
            class="todo-check"
            onclick="toggleTodo(${todo.id})"
            title="Complete task"
        >

            <i class="bi bi-check-lg"></i>

        </div>


        <div class="todo-title">
            ${escapeHTML(todo.title)}
        </div>


        <div class="todo-actions">

            <button
                class="action-btn"
                onclick="openEditModal(${todo.id})"
                title="Edit"
            >
                <i class="bi bi-pencil"></i>
            </button>


            <button
                class="action-btn delete"
                onclick="deleteTodo(${todo.id})"
                title="Delete"
            >
                <i class="bi bi-trash3"></i>
            </button>

        </div>

    `;


    return item;

}


// ========================================
// ADD TODO
// ========================================

todoForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();


        const title =
            todoInput.value.trim();


        if (!title) return;


        const newTodo = {

            title: title,

            completed: false

        };


        try {

            const response =
                await fetch(API_URL, {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify(newTodo)

                });


            if (!response.ok) {

                throw new Error(
                    "Unable to create task"
                );

            }


            const createdTodo =
                await response.json();


            /*
                JSONPlaceholder does not
                permanently save data.

                Therefore we generate a
                local ID and store the task
                locally as well.
            */

            createdTodo.id =
                Date.now();


            todos.unshift(createdTodo);


            saveTodos();


            todoInput.value = "";


            currentFilter = "all";


            updateActiveFilter();


            renderTodos();


        } catch (error) {

            console.error(error);

            showError(
                "Unable to add task."
            );

        }

    }
);


// ========================================
// TOGGLE TODO
// ========================================

async function toggleTodo(id) {

    const todo =
        todos.find(
            todo => todo.id === id
        );


    if (!todo) return;


    const newStatus =
        !todo.completed;


    try {

        const response =
            await fetch(
                `${API_URL}/${id}`,
                {

                    method: "PATCH",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        completed: newStatus
                    })

                }
            );


        if (!response.ok) {

            throw new Error(
                "Update failed"
            );

        }


        todo.completed = newStatus;


        saveTodos();


        renderTodos();


    } catch (error) {

        console.error(error);

        showError(
            "Unable to update task."
        );

    }

}


// ========================================
// DELETE TODO
// ========================================

async function deleteTodo(id) {

    const todo =
        todos.find(
            todo => todo.id === id
        );


    if (!todo) return;


    const confirmDelete =
        confirm(
            "Are you sure you want to delete this task?"
        );


    if (!confirmDelete) return;


    try {

        const response =
            await fetch(
                `${API_URL}/${id}`,
                {
                    method: "DELETE"
                }
            );


        if (!response.ok) {

            throw new Error(
                "Delete failed"
            );

        }


        todos =
            todos.filter(
                todo => todo.id !== id
            );


        saveTodos();


        renderTodos();


    } catch (error) {

        console.error(error);

        showError(
            "Unable to delete task."
        );

    }

}


// ========================================
// OPEN EDIT MODAL
// ========================================

function openEditModal(id) {

    const todo =
        todos.find(
            todo => todo.id === id
        );


    if (!todo) return;


    editingTodoId = id;


    editInput.value =
        todo.title;


    editModal.classList.add("show");


    setTimeout(() => {

        editInput.focus();

    }, 100);

}


// ========================================
// CLOSE MODAL
// ========================================

function closeEditModal() {

    editModal.classList.remove("show");

    editingTodoId = null;

}


closeModal.addEventListener(
    "click",
    closeEditModal
);


cancelEdit.addEventListener(
    "click",
    closeEditModal
);


// ========================================
// SAVE EDIT
// ========================================

saveEdit.addEventListener(
    "click",
    async () => {

        const newTitle =
            editInput.value.trim();


        if (!newTitle) {

            alert(
                "Please enter a task."
            );

            return;

        }


        const todo =
            todos.find(
                todo => todo.id === editingTodoId
            );


        if (!todo) return;


        try {

            const response =
                await fetch(
                    `${API_URL}/${editingTodoId}`,
                    {

                        method: "PUT",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            id: editingTodoId,

                            title: newTitle,

                            completed:
                                todo.completed

                        })

                    }
                );


            if (!response.ok) {

                throw new Error(
                    "Edit failed"
                );

            }


            todo.title = newTitle;


            saveTodos();


            closeEditModal();


            renderTodos();


        } catch (error) {

            console.error(error);

            showError(
                "Unable to edit task."
            );

        }

    }
);


// ========================================
// SEARCH
// ========================================

searchInput.addEventListener(
    "input",
    event => {

        searchTerm =
            event.target.value;


        renderTodos();

    }
);


// ========================================
// FILTER
// ========================================

document
    .querySelectorAll(".filter-btn")
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                currentFilter =
                    button.dataset.filter;


                updateActiveFilter();


                renderTodos();

            }
        );

    });


function updateActiveFilter() {

    document
        .querySelectorAll(".filter-btn")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.filter ===
                currentFilter
            );

        });

}


// ========================================
// CLEAR COMPLETED
// ========================================

clearCompleted.addEventListener(
    "click",
    () => {

        const completed =
            todos.filter(
                todo => todo.completed
            );


        if (completed.length === 0) {

            alert(
                "There are no completed tasks."
            );

            return;

        }


        const confirmClear =
            confirm(
                "Clear all completed tasks?"
            );


        if (!confirmClear) return;


        todos =
            todos.filter(
                todo => !todo.completed
            );


        saveTodos();


        renderTodos();

    }
);


// ========================================
// UPDATE STATISTICS
// ========================================

function updateStats() {

    const total =
        todos.length;


    const completed =
        todos.filter(
            todo => todo.completed
        ).length;


    const active =
        total - completed;


    totalTasks.textContent =
        total;


    activeTasks.textContent =
        active;


    completedTasks.textContent =
        completed;


    itemsLeft.textContent =
        `${active} ${
            active === 1 ? "item" : "items"
        } left`;


    const percentage =
        total === 0
            ? 0
            : Math.round(
                (completed / total) * 100
            );


    progressPercent.textContent =
        `${percentage}%`;


    progressText.textContent =
        `${completed} of ${total} completed`;


    const degrees =
        percentage * 3.6;


    document
        .querySelector(".progress-circle")
        .style.background =
        `
        conic-gradient(
            var(--primary)
            ${degrees}deg,
            #e9eaf1
            ${degrees}deg
        )
        `;

}


// ========================================
// LOCAL STORAGE
// ========================================

function saveTodos() {

    localStorage.setItem(
        "myTodos",
        JSON.stringify(todos)
    );

}


// ========================================
// THEME
// ========================================

themeBtn.addEventListener(
    "click",
    () => {

        document.body.classList.toggle(
            "dark"
        );


        const isDark =
            document.body.classList.contains(
                "dark"
            );


        localStorage.setItem(
            "theme",
            isDark ? "dark" : "light"
        );


        themeBtn.innerHTML =
            isDark
                ? `<i class="bi bi-sun-fill"></i>`
                : `<i class="bi bi-moon-fill"></i>`;

    }
);


function loadTheme() {

    const savedTheme =
        localStorage.getItem("theme");


    if (savedTheme === "dark") {

        document.body.classList.add("dark");

        themeBtn.innerHTML =
            `<i class="bi bi-sun-fill"></i>`;

    }

}


// ========================================
// LOADING
// ========================================

function showLoading(show) {

    loading.classList.toggle(
        "show",
        show
    );

}


// ========================================
// ERROR
// ========================================

function showError(message) {

    errorMessage
        .querySelector("span")
        .textContent = message;


    errorMessage.classList.add(
        "show"
    );


    setTimeout(() => {

        hideError();

    }, 4000);

}


function hideError() {

    errorMessage.classList.remove(
        "show"
    );

}


// ========================================
// SECURITY HELPER
// ========================================

function escapeHTML(text) {

    const div =
        document.createElement("div");


    div.textContent = text;


    return div.innerHTML;

}


// ========================================
// CLOSE MODAL WHEN CLICK OUTSIDE
// ========================================

editModal.addEventListener(
    "click",
    event => {

        if (event.target === editModal) {

            closeEditModal();

        }

    }
);


// ========================================
// ENTER KEY IN EDIT MODAL
// ========================================

editInput.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {

            saveEdit.click();

        }


        if (event.key === "Escape") {

            closeEditModal();

        }

    }
);