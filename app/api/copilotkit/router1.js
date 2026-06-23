import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "app", "api", "copilotkit", "todos.json");
const MAX_REQUESTS_PER_MINUTE = 30;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const apiUsage = new Map();

function getClientKey(request) {
  return request.headers.get("x-forwarded-for") || request.ip || "unknown";
}

function createTodoItem(text) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

async function readTodoData() {
  try {
    const file = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(file);
  } catch (error) {
    return [];
  }
}

async function writeTodoData(todos) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(todos, null, 2), "utf8");
}

function validateApiKey(request) {
  const secret = process.env.TODO_API_KEY;
  if (!secret) return true;
  const provided = request.headers.get("x-api-key") || "";
  return provided === secret;
}

function rateLimit(request) {
  const key = getClientKey(request);
  const now = Date.now();
  const entry = apiUsage.get(key) || { count: 0, windowStart: now };

  if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }

  if (entry.count >= MAX_REQUESTS_PER_MINUTE) {
    apiUsage.set(key, entry);
    return false;
  }

  entry.count += 1;
  apiUsage.set(key, entry);
  return true;
}

export async function GET(request) {
  if (!validateApiKey(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!rateLimit(request)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const todos = await readTodoData();
  return NextResponse.json({ todos });
}

export async function POST(request) {
  if (!validateApiKey(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!rateLimit(request)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action" }, { status: 400 });
  }

  const todos = await readTodoData();

  switch (body.action) {
    case "add": {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text) {
        return NextResponse.json({ error: "Todo text cannot be empty" }, { status: 400 });
      }
      const newTodo = createTodoItem(text);
      const updated = [...todos, newTodo];
      await writeTodoData(updated);
      return NextResponse.json({ todo: newTodo, todos: updated });
    }
    case "delete": {
      const index = Number(body.index);
      if (!Number.isInteger(index) || index < 0 || index >= todos.length) {
        return NextResponse.json({ error: "Invalid todo index" }, { status: 400 });
      }
      const updated = todos.filter((_, i) => i !== index);
      await writeTodoData(updated);
      return NextResponse.json({ todos: updated });
    }
    case "toggle": {
      const index = Number(body.index);
      if (!Number.isInteger(index) || index < 0 || index >= todos.length) {
        return NextResponse.json({ error: "Invalid todo index" }, { status: 400 });
      }
      const updated = todos.map((todo, i) =>
        i === index ? { ...todo, completed: !todo.completed } : todo
      );
      await writeTodoData(updated);
      return NextResponse.json({ todos: updated });
    }
    default:
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  }
}
