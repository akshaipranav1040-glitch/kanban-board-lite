
const STORAGE_KEY = "kanban:state";

let cards = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

const columns = ["todo", "doing", "done"];

let draggedId = null;

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

function addTask(column) {
    const title = prompt("Enter task title:");

    if (!title || !title.trim()) return;

    const description = prompt("Enter description:") || "";
    const due = prompt("Enter due date (YYYY-MM-DD):") || "";

    const label = prompt(
        "Enter label: blue, purple, green, orange, pink, gray",
        "blue"
    ) || "blue";

    cards.push({
        id: Date.now().toString(),
        title: title.trim(),
        description,
        column,
        due,
        label: ["blue", "purple", "green", "orange", "pink", "gray"].includes(label)
            ? label : "gray",
        checklist: [],
        order: cards.filter(c => c.column === column).length
    });

    save();
    render();
}

function editTask(id) {
    const card = cards.find(c => c.id === id);
    if (!card) return;

    const title = prompt("Edit task title:", card.title);

    if (!title || !title.trim()) return;

    card.title = title.trim();

    card.description = prompt(
        "Edit description:", card.description
    ) ?? card.description;

    card.due = prompt(
        "Edit due date (YYYY-MM-DD):", card.due
    ) ?? card.due;

    save();
    render();
}

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    cards = cards.filter(c => c.id !== id);

    save();
    render();
}

function moveTask(id, column, index) {
    const card = cards.find(c => c.id === id);

    if (!card) return;

    card.column = column;

    const target = cards
        .filter(c => c.column === column && c.id !== id)
        .sort((a, b) => a.order - b.order);

    target.splice(index, 0, card);

    target.forEach((c, i) => c.order = i);

    if (column === "done") {
        card.completedAt = new Date().toISOString();
    } else {
        delete card.completedAt;
    }

    save();
    render();

    document.getElementById("announcement").textContent =
        card.title + " moved to " + column;
}

function clearDone() {
    if (!confirm("Delete all completed tasks?")) return;

    cards = cards.filter(c => c.column !== "done");

    save();
    render();
}

function render() {
    const search = document.getElementById("search").value.toLowerCase();
    const filter = document.getElementById("filter").value;

    columns.forEach(column => {
        const container = document.getElementById(column);

        container.innerHTML = "";

        const columnCards = cards
            .filter(c => c.column === column)
            .sort((a, b) => a.order - b.order);

        columnCards.forEach(card => {
            const matchesSearch =
                (card.title + " " + card.description)
                .toLowerCase().includes(search);

            const matchesLabel =
                filter === "all" || card.label === filter;

            const overdue =
                card.due &&
                card.due < new Date().toISOString().slice(0, 10) &&
                card.column !== "done";

            const div = document.createElement("div");

            div.className = "card";
            div.draggable = true;
            div.tabIndex = 0;
            div.dataset.id = card.id;

            if (column === "done") div.classList.add("done");
            if (overdue) div.classList.add("overdue");

            if (!matchesSearch || !matchesLabel) {
                div.style.opacity = "0.2";
            }

            const title = document.createElement("h3");
            title.textContent = card.title;

            const description = document.createElement("p");
            description.textContent = card.description;

            const label = document.createElement("span");
            label.className = "label " + card.label;
            label.textContent = card.label;

            const due = document.createElement("p");
            due.textContent = card.due
                ? (overdue ? "⚠ Overdue: " : "Due: ") + card.due
                : "";

            const edit = document.createElement("button");
            edit.textContent = "Edit";
            edit.onclick = () => editTask(card.id);

            const del = document.createElement("button");
            del.textContent = "Delete";
            del.onclick = () => deleteTask(card.id);

            const check = document.createElement("button");
            check.textContent = "Checklist";
            check.onclick = () => editChecklist(card.id);

            div.append(
                label, title, description, due,
                edit, check, del
            );

            div.addEventListener("dragstart", e => {
                draggedId = card.id;
                div.classList.add("dragging");
                e.dataTransfer.setData("text/plain", card.id);
            });

            div.addEventListener("dragend", () => {
                div.classList.remove("dragging");
            });

            div.addEventListener("keydown", e => {
                const index = columns.indexOf(card.column);

                if (e.key === "ArrowLeft" && index > 0) {
                    e.preventDefault();
                    moveTask(card.id, columns[index - 1], 0);
                }

                if (e.key === "ArrowRight" && index < 2) {
                    e.preventDefault();
                    moveTask(
                        card.id,
                        columns[index + 1],
                        cards.filter(c => c.column === columns[index + 1]).length
                    );
                }

                if (e.key === "Delete") {
                    e.preventDefault();
                    deleteTask(card.id);
                }
            });

            container.appendChild(div);
        });

        document.getElementById(column + "Count")?.remove();
    });

    updateStats();
}

function editChecklist(id) {
    const card = cards.find(c => c.id === id);
    if (!card) return;

    const text = prompt("Enter checklist item:");

    if (!text || !text.trim()) return;

    card.checklist.push({
        text: text.trim(),
        done: false
    });

    const done = confirm("Is this checklist item completed?");

    card.checklist[card.checklist.length - 1].done = done;

    save();
    render();
}

function updateStats() {
    document.getElementById("todoCount").textContent =
        cards.filter(c => c.column === "todo").length;

    document.getElementById("doingCount").textContent =
        cards.filter(c => c.column === "doing").length;

    document.getElementById("doneCount").textContent =
        cards.filter(c => c.column === "done").length;

    document.getElementById("overdueCount").textContent =
        cards.filter(c =>
            c.due &&
            c.due < new Date().toISOString().slice(0, 10) &&
            c.column !== "done"
        ).length;
}

// Drag and drop support
document.querySelectorAll(".column").forEach(column => {

    column.addEventListener("dragover", e => {
        e.preventDefault();
        column.classList.add("drag-over");
    });

    column.addEventListener("dragleave", () => {
        column.classList.remove("drag-over");
    });

    column.addEventListener("drop", e => {
        e.preventDefault();
        column.classList.remove("drag-over");

        const id = e.dataTransfer.getData("text/plain") || draggedId;

        if (!id) return;

        const target = e.target.closest(".card");

        let index = cards.filter(
            c => c.column === column.dataset.column && c.id !== id
        ).length;

        if (target) {
            const targetCard = cards.find(c => c.id === target.dataset.id);

            if (targetCard) {
                index = cards
                    .filter(c => c.column === column.dataset.column && c.id !== id)
                    .sort((a, b) => a.order - b.order)
                    .findIndex(c => c.id === targetCard.id);

                if (index < 0) index = 0;
            }
        }

        moveTask(id, column.dataset.column, index);
    });
});

// Search and filter
document.getElementById("search").addEventListener("input", render);
document.getElementById("filter").addEventListener("change", render);

// Initial display
render();
