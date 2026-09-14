import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Edit2,
  Search,
  Filter,
  Download,
  Upload,
  Check,
  X,
  Clock,
  Code2,
  Tag,
  AlertCircle,
  Sparkles
} from "lucide-react";

// Default initial tasks if localStorage is empty
const INITIAL_TASKS = [
  {
    id: "task-1",
    title: "OPD Add Visit & Update Rx/Prescription Title Only",
    description: "In Rx and Prescription input, show only medicine title in suggestion dropdown. Removed second line details (dosage, meal_time, quantity, etc.).",
    category: "Bug Fix",
    priority: "High",
    status: "Completed",
    createdAt: new Date().toISOString().split("T")[0],
    completedAt: new Date().toISOString().split("T")[0],
  },
  {
    id: "task-3",
    title: "Fitness Certificate Single Page Print Fix",
    description: "Fixed Fitness Certificate print layout so it fits cleanly on 1 A4 page without generating a second page/overflow. Maintained exact original design, table structure, font sizes, and top margin space.",
    category: "Bug Fix",
    priority: "High",
    status: "Completed",
    createdAt: new Date().toISOString().split("T")[0],
    completedAt: new Date().toISOString().split("T")[0],
  }
];

export default function DeveloperTasks() {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("hayat_developer_tasks");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Remove task-2 if it exists
          const cleaned = parsed.filter(t => t.id !== "task-2");
          const existingIds = new Set(cleaned.map((t) => t.id));
          const missingInitial = INITIAL_TASKS.filter((t) => !existingIds.has(t.id));
          return [...missingInitial, ...cleaned];
        }
      } catch (e) {
        console.error("Failed to parse saved tasks", e);
      }
    }
    return INITIAL_TASKS;
  });

  const [filterStatus, setFilterStatus] = useState("All"); // All | Pending | Completed
  const [filterCategory, setFilterCategory] = useState("All"); // All | Bug Fix | Feature | Refactor | Maintenance
  const [searchQuery, setSearchQuery] = useState("");

  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    category: "Bug Fix",
    priority: "Medium",
    status: "Completed", // Default to completed as user requested auto-marking
  });

  // Toast / notification
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    localStorage.setItem("hayat_developer_tasks", JSON.stringify(tasks));
  }, [tasks]);

  const showNotification = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const handleOpenAddModal = (status = "Completed") => {
    setEditingTaskId(null);
    setTaskForm({
      title: "",
      description: "",
      category: "Bug Fix",
      priority: "Medium",
      status: status,
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (task) => {
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title,
      description: task.description || "",
      category: task.category || "Bug Fix",
      priority: task.priority || "Medium",
      status: task.status || "Pending",
    });
    setShowModal(true);
  };

  const handleSaveTask = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;

    const today = new Date().toISOString().split("T")[0];

    if (editingTaskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTaskId
            ? {
              ...t,
              title: taskForm.title.trim(),
              description: taskForm.description.trim(),
              category: taskForm.category,
              priority: taskForm.priority,
              status: taskForm.status,
              completedAt:
                taskForm.status === "Completed"
                  ? t.completedAt || today
                  : null,
            }
            : t
        )
      );
      showNotification("Task updated successfully!");
    } else {
      const newTask = {
        id: `task-${Date.now()}`,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        category: taskForm.category,
        priority: taskForm.priority,
        status: taskForm.status,
        createdAt: today,
        completedAt: taskForm.status === "Completed" ? today : null,
      };
      setTasks((prev) => [newTask, ...prev]);
      showNotification("New task created!");
    }

    setShowModal(false);
  };

  const toggleTaskStatus = (id) => {
    const today = new Date().toISOString().split("T")[0];
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextStatus = t.status === "Completed" ? "Pending" : "Completed";
          return {
            ...t,
            status: nextStatus,
            completedAt: nextStatus === "Completed" ? today : null,
          };
        }
        return t;
      })
    );
  };

  const handleDeleteTask = (id) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showNotification("Task deleted");
    }
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tasks, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `developer_tasks_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification("Tasks exported as JSON");
  };

  const handleImportJSON = (e) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (Array.isArray(parsed)) {
            setTasks(parsed);
            showNotification("Tasks imported successfully!");
          } else {
            alert("Invalid JSON format (must be an array of tasks)");
          }
        } catch (err) {
          alert("Failed to parse JSON file");
        }
      };
    }
  };

  // Filtering
  const filteredTasks = tasks.filter((t) => {
    const matchesStatus =
      filterStatus === "All" ? true : t.status === filterStatus;
    const matchesCategory =
      filterCategory === "All" ? true : t.category === filterCategory;
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesCategory && matchesSearch;
  });

  // Summary counts
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const pendingCount = tasks.filter((t) => t.status === "Pending").length;
  const completionPercentage = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-50 text-red-700 border-red-200";
      case "Medium":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Low":
        return "bg-blue-50 text-blue-700 border-blue-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getCategoryBadgeClass = (cat) => {
    switch (cat) {
      case "Bug Fix":
        return "bg-rose-100 text-rose-800";
      case "Feature":
        return "bg-indigo-100 text-indigo-800";
      case "Refactor":
        return "bg-purple-100 text-purple-800";
      case "Maintenance":
        return "bg-emerald-100 text-emerald-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="w-full px-4 py-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium flex items-center gap-2 transition-all animate-bounce">
          <Sparkles size={16} className="text-amber-400" />
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Code2 size={24} className="text-blue-600" />
            <h1 className="text-xl font-bold text-gray-900">Developer Task Manager</h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Track problem fixes, new feature tasks, and work log entries for the project.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenAddModal("Completed")}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="px-3 py-2 text-white rounded-lg text-xs font-semibold hover:opacity-90 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <CheckCircle2 size={16} />
            + Add Completed Problem/Task
          </button>
          <button
            onClick={() => handleOpenAddModal("Pending")}
            className="px-3 py-2 bg-amber-500 text-white rounded-lg text-xs font-semibold hover:bg-amber-600 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={16} />
            + Add Pending Task
          </button>
          <button
            onClick={handleExportJSON}
            className="p-2 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium transition-all"
            title="Export Tasks (JSON)"
          >
            <Download size={16} />
          </button>
          <label
            className="p-2 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium cursor-pointer transition-all"
            title="Import Tasks (JSON)"
          >
            <Upload size={16} />
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold uppercase text-gray-400 tracking-wider">Total Tasks</span>
          <div className="text-2xl font-extrabold text-gray-900 mt-1">{totalCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold uppercase text-amber-500 tracking-wider">Pending</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{pendingCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold uppercase text-emerald-500 tracking-wider">Completed</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-xs font-semibold uppercase text-blue-500 tracking-wider">Progress</span>
          <div className="flex items-center gap-2 mt-1">
            <div className="text-2xl font-extrabold text-blue-600">{completionPercentage}%</div>
            <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
              <div className="bg-blue-600 h-full transition-all duration-300" style={{ width: `${completionPercentage}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg w-full md:w-auto">
            {["All", "Pending", "Completed"].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex-1 md:flex-none ${filterStatus === status
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-900"
                  }`}
              >
                {status} {status === "All" ? `(${totalCount})` : status === "Pending" ? `(${pendingCount})` : `(${completedCount})`}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search task or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Category Pill Filters */}
        <div className="flex items-center gap-2 pt-2 border-t border-gray-100 overflow-x-auto text-xs">
          <span className="text-gray-400 font-semibold uppercase text-[10px] tracking-wider shrink-0 flex items-center gap-1">
            <Tag size={12} /> Category:
          </span>
          {["All", "Bug Fix", "Feature", "Refactor", "Maintenance"].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-all ${filterCategory === cat
                  ? "bg-gray-900 text-white font-semibold"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-gray-200 shadow-2xs">
            <AlertCircle size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="text-sm font-semibold text-gray-700">No tasks found</h3>
            <p className="text-xs text-gray-400 mt-1">Try changing filters or add a new task.</p>
          </div>
        ) : (
          filteredTasks.map((t) => {
            const isCompleted = t.status === "Completed";
            return (
              <div
                key={t.id}
                className={`bg-white p-4 rounded-xl border transition-all shadow-2xs hover:shadow-xs flex items-start gap-3.5 ${isCompleted ? "border-emerald-200/60 bg-emerald-50/10" : "border-gray-200"
                  }`}
              >
                {/* Toggle Checkbox Button */}
                <button
                  type="button"
                  onClick={() => toggleTaskStatus(t.id)}
                  className="mt-0.5 text-gray-400 hover:text-emerald-600 transition-colors shrink-0"
                  title={isCompleted ? "Mark as Pending" : "Mark as Completed"}
                >
                  {isCompleted ? (
                    <CheckCircle2 size={22} className="text-emerald-600 fill-emerald-100" />
                  ) : (
                    <Circle size={22} className="text-gray-300 hover:text-amber-500" />
                  )}
                </button>

                {/* Task Body */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className={`text-sm font-bold text-gray-900 ${isCompleted ? "line-through text-gray-500" : ""
                        }`}
                    >
                      {t.title}
                    </h3>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleOpenEditModal(t)}
                        className="p-1 text-gray-400 hover:text-blue-600 rounded hover:bg-gray-100 transition-all"
                        title="Edit Task"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteTask(t.id)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-gray-100 transition-all"
                        title="Delete Task"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {t.description && (
                    <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap leading-relaxed">
                      {t.description}
                    </p>
                  )}

                  {/* Metadata Tags */}
                  <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase ${getCategoryBadgeClass(
                        t.category
                      )}`}
                    >
                      {t.category || "Task"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase border ${getPriorityBadgeClass(
                        t.priority
                      )}`}
                    >
                      {t.priority} Priority
                    </span>

                    <span className="text-gray-400 flex items-center gap-1 ml-auto text-[10px]">
                      <Clock size={12} /> Created: {t.createdAt}
                      {t.completedAt && ` • Completed: ${t.completedAt}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Task Modal (Add/Edit) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <h3 className="font-bold text-sm text-gray-800">
                {editingTaskId ? "Edit Task" : "Add Task / Problem Record"}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Task / Problem Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. OPD Add Visit Rx dropdown title fix"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Description / Details
                </label>
                <textarea
                  rows={3}
                  placeholder="Details about what was done or what needs to be solved..."
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={taskForm.category}
                    onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Bug Fix">Bug Fix</option>
                    <option value="Feature">Feature</option>
                    <option value="Refactor">Refactor</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Status
                  </label>
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500 bg-white font-semibold"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: "rgb(1, 65, 162)" }}
                  className="px-4 py-2 text-white rounded-lg text-xs font-semibold hover:opacity-90 transition-all shadow-xs"
                >
                  {editingTaskId ? "Update Task" : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
