"use client"
import { useEffect, useState } from "react";
import { CopilotPopup } from "@copilotkit/react-ui";
import { useCopilotAction } from "@copilotkit/react-core";

const STORAGE_KEY = "itodo-todos";

export default function Home() {
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setTodos(JSON.parse(saved));
      }
      const savedTheme = window.localStorage.getItem("itodo-dark-mode");
      setDarkMode(savedTheme === "true");
    } catch (error) {
      console.error("Failed to load saved todos", error);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("itodo-dark-mode", darkMode.toString());
  }, [darkMode]);

  const addTodo = (todoText) => {
    const trimmedTodo = todoText.trim();
    if (!trimmedTodo) return;
    setTodos([...todos, { text: trimmedTodo, completed: false }]);
    setNewTodo("");
  };

  const deleteTodo = (indexToDelete) => {
    setTodos(todos.filter((_, index) => index !== indexToDelete));
  };

  const toggleComplete = (indexToToggle) => {
    setTodos(
      todos.map((todo, index) =>
        index === indexToToggle
          ? { ...todo, completed: !todo.completed }
          : todo
      )
    );
  };

  const completedCount = todos.filter((todo) => todo.completed).length;
  const remainingCount = todos.length - completedCount;

  useCopilotAction({
    name: "addTodoItem",
    description: "Add a new todo item to the list",
    parameters: [
      {
        name: "todoText",
        type: "string",
        description: "The text of the todo item to add",
        required: true,
      },
    ],
    handler: async ({ todoText }) => {
      addTodo(todoText);
    },
  });

  useCopilotAction({
    name: "deleteTodoItem",
    description: "Delete a todo item from the list",
    parameters: [
      {
        name: "todoIndex",
        type: "number",
        description: "The index of the todo item to delete",
        required: true,
      },
    ],
    handler: async ({ todoIndex }) => {
      deleteTodo(todoIndex);
    },
  });

  return (
    <main
      className={`container mx-auto p-8 my-10 rounded-xl shadow-lg max-w-3xl transition-colors duration-300 ${
        darkMode ? "bg-slate-900 text-slate-100" : "bg-white text-slate-900"
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-bold text-3xl text-center md:text-left mb-2">
            Welcome to iTodo
          </h1>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-300">
            Keep your task list alive with smart persistence and easy controls.
          </p>
        </div>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="self-start rounded-xl border px-4 py-2 text-sm font-semibold transition duration-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-300"
        >
          {darkMode ? "Light mode" : "Dark mode"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Total tasks
          </p>
          <p className="mt-2 text-3xl font-semibold">{todos.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Remaining
          </p>
          <p className="mt-2 text-3xl font-semibold">{remainingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Completed
          </p>
          <p className="mt-2 text-3xl font-semibold">{completedCount}</p>
        </div>
      </div>

      <div className="flex flex-col items-center mb-8 gap-4">
        <textarea
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          placeholder="Enter a new todo"
          className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition duration-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-900"
          rows="3"
        />
        <button
          onClick={() => addTodo(newTodo)}
          className="w-full md:w-1/3 rounded-3xl bg-blue-500 px-6 py-3 text-white font-semibold transition duration-300 hover:bg-blue-600"
        >
          Add Todo
        </button>
      </div>

      {todos.length > 0 ? (
        <ul className="space-y-4">
          {todos.map((todo, index) => (
            <li
              key={index}
              className={`flex flex-col gap-3 rounded-3xl border p-4 shadow-sm transition duration-300 ${
                todo.completed
                  ? "border-green-300 bg-emerald-50 dark:border-green-700 dark:bg-emerald-950/20"
                  : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <span
                  className={`font-medium ${
                    todo.completed ? "text-slate-500 line-through" : "text-slate-900 dark:text-slate-100"
                  }`}
                >
                  {todo.text}
                </span>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => toggleComplete(index)}
                    className="rounded-full border border-blue-500 px-4 py-2 text-sm font-semibold text-blue-600 transition duration-300 hover:bg-blue-500 hover:text-white"
                  >
                    {todo.completed ? "Mark active" : "Mark done"}
                  </button>
                  <button
                    onClick={() => deleteTodo(index)}
                    className="rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white transition duration-300 hover:bg-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-slate-500 dark:text-slate-400">
          No todos yet! Add one above and keep work moving.
        </p>
      )}

      <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h2 className="text-xl font-semibold mb-3">AI assistant</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          Use the assistant to manage your todo list, add tasks quickly, or ask for suggestions.
        </p>
        <CopilotPopup
          instructions={
            "You are assisting the user as best as you can. Answer in the best way possible given the data you have."
          }
          labels={{
            title: "Popup Assistant",
            initial: "Need any help?",
          }}
        />
      </div>
    </main>
  );
}
