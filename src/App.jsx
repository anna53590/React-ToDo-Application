
import { useState, useEffect, useRef } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";

import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";
import "./App.css";

//Individual draggable task
function SortableTask({ task, toggleTask, deleteTask }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 0
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`task-item ${isDragging ? "dragging" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        {...attributes}
        {...listeners}
        aria-label={`Move ${task.text}`}
        title="Hold and drag to reorder"
      >
        ⠿
      </button>

      <input
        type="checkbox"
        checked={task.completed}
        aria-label={`Complete ${task.text}`}
        onChange={() => toggleTask(task.id)}
      />

      <span className={task.completed ? "completed" : ""}>
        {task.text}
      </span>

      <button
        className="delete-button"
        onClick={() => deleteTask(task.id)}
      >
        Delete
      </button>
    </li>
  );
}

//Main application
function App() {
  const [tasks, setTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("myTasks") || "[]");
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteDialogRef = useRef(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;

    if (deleteOpen && !dialog.open) {
      dialog.showModal();
    } else if (!deleteOpen && dialog.open) {
      dialog.close();
    }
  }, [deleteOpen]);

  //Automatically save tasks
  useEffect(() => {
    localStorage.setItem("myTasks", JSON.stringify(tasks));
  }, [tasks]);

  //Mouse, touchscreen and keyboard support
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  //Add a new task
  function addTask(event) {
    event.preventDefault();

    if (input.trim() === "") {
      setError("Please enter a task before adding it.");
      return;
    }

    const newTask = {
      id: Date.now(),
      text: input.trim(),
      completed: false
    };

    setTasks(previous => [...previous, newTask]);
    setInput("");
    setError("");
  }

  //Delete a task
  //Open the confirmation window
  function deleteTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    setTaskToDelete(task);
    setDeleteOpen(true);
  }

  //Confirm deletion
  function confirmDelete() {
    if (!taskToDelete) return;

    setTasks(previous =>
      previous.filter(task => task.id !== taskToDelete.id)
    );

    setDeleteOpen(false);
  }

  //Cancel deletion
  function cancelDelete() {
   setDeleteOpen(false);
  }

  //Mark a task as completed
  function toggleTask(id) {
    setTasks(previous =>
      previous.map(task =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  }

  //Change the position of a dragged task
  function handleDragEnd(event) {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    setTasks(previous => {
      const oldIndex = previous.findIndex(
        task => task.id === active.id
      );

      const newIndex = previous.findIndex(
        task => task.id === over.id
      );

      return arrayMove(previous, oldIndex, newIndex);
    });
  }

  const completed = tasks.filter(task => task.completed).length;

  const progress = tasks.length
    ? (completed / tasks.length) * 100
    : 0;

  return (
    <main className="container">
      <p className="subtitle">PERSONAL PRODUCTIVITY</p>

      <h1>My Daily Planner</h1>

      <p className="description">
        Organize your day, one task at a time.
      </p>

      
  <div className="task-form-wrapper">
    <form onSubmit={addTask}>
      <input
        type="text"
        placeholder="Enter a new task..."
        aria-label="New task"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "task-error" : undefined}
        className={error ? "input-error" : ""}
        value={input}
        onChange={event => {
          setInput(event.target.value);
          setError("");
        }}
      />

      <button type="submit">+ Add Task</button>
    </form>

   {error && (
      <div className="error-message" id="task-error" role="alert">
       <svg
         width="16"
         height="16"
         viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         strokeWidth="2"
         strokeLinecap="round"
          aria-hidden="true"
        >
         <circle cx="12" cy="12" r="10" />
         <path d="M12 8v4" />
         <path d="M12 16h.01" />
        </svg>

        <span>{error}</span>
     </div>
    )}
  </div>


      <div className="progress-info">
        <span>Daily progress</span>
        <span>{completed} / {tasks.length} completed</span>
      </div>

      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      {tasks.length > 0 && (
        <p className="drag-hint">
          ⠿ Drag tasks to change their priority
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={tasks.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <ul className="task-list">
            {tasks.map(task => (
              <SortableTask
                key={task.id}
                task={task}
                toggleTask={toggleTask}
                deleteTask={deleteTask}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      {tasks.length === 0 && (
        <p className="empty">
          No tasks yet. Add your first task!
        </p>
      )}

<dialog
  ref={deleteDialogRef}
  className="delete-dialog"
  aria-labelledby="delete-title"
  aria-describedby="delete-description"
  onCancel={event => {
    event.preventDefault();
    cancelDelete();
  }}
  onClick={event => {
    if (event.target === event.currentTarget) {
      cancelDelete();
    }
  }}
>
  <div className="confirmation-modal">

    <div className="modal-icon">
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 6h18" />
        <path d="M19 6v14H5V6" />
        <path d="M8 6V3h8v3" />
        <path d="M10 10v6" />
        <path d="M14 10v6" />
      </svg>
    </div>

    <h2 id="delete-title">Delete task?</h2>

    <p id="delete-description">
      Are you sure you want to delete
      <strong className="modal-task-name">
        "{taskToDelete?.text}"?
      </strong>
    </p>

    <p className="modal-warning">
      This action cannot be undone.
    </p>

    <div className="modal-buttons">
      <button
        type="button"
        className="cancel-button"
        onClick={cancelDelete}
      >
        Cancel
      </button>

      <button
        type="button"
        className="confirm-delete-button"
        onClick={confirmDelete}
      >
        Delete task
      </button>
    </div>

  </div>
</dialog>

      <footer>
        Web Application Development — Lab N2
      </footer>
    </main>
  );
}

export default App;
