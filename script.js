

   (function () {
    'use strict';
  
    /* ---------- 1. Constants & State ---------- */
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));

    if (!currentUser) {
        window.location.href = "login.html";
    }
    
    const STORAGE_KEY = `flowboard.tasks.${currentUser.username}`;
    const THEME_KEY = "flowboard.theme.v1";

    
  
    /** @type {{id:string,title:string,priority:string,category:string,dueDate:string|null,completed:boolean,createdAt:number}[]} */
    let tasks = [];
  
    // UI filter/sort state
    const ui = {
      search: '',
      priority: 'all',
      category: 'all',
      status: 'all',     // all | active | completed
      sort: 'created',   // created | priority | due
      editingId: null,
    };
  
    const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
  
    /* ---------- 2. DOM References ---------- */
    const $ = (sel) => document.querySelector(sel);
  
    const els = {
      form:           $('#taskForm'),
      title:          $('#taskTitle'),
      priority:       $('#taskPriority'),
      category:       $('#taskCategory'),
      dueDate:        $('#taskDueDate'),
      list:           $('#taskList'),
      empty:          $('#emptyState'),
      search:         $('#searchInput'),
      filterPriority: $('#filterPriority'),
      filterCategory: $('#filterCategory'),
      sortBy:         $('#sortBy'),
      tabs:           document.querySelectorAll('.tab'),
      themeToggle:    $('#themeToggle'),
      statTotal:      $('#statTotal'),
      statActive:     $('#statActive'),
      statDone:       $('#statDone'),
      statPercent:    $('#statPercent'),
      progressBar:    $('#progressBar'),
      toast:          $('#toast'),
      year:           $('#year'),
    };
  
    /* ---------- 3. Persistence ---------- */
    const storage = {
      load() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          return raw ? JSON.parse(raw) : [];
        } catch { return []; }
      },
      save(data) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
      },
    };
  
    /* ---------- 4. Utility Helpers ---------- */
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  
    const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  
    /** Relative human-friendly due-date label. */
    function formatDueDate(iso) {
      if (!iso) return null;
      const due = new Date(iso + 'T00:00:00');
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const diff = Math.round((due - today) / 86400000);
  
      let label, state = '';
      if (diff < 0)      { label = `Overdue · ${Math.abs(diff)}d`; state = 'is-overdue'; }
      else if (diff === 0) { label = 'Due today';                  state = 'is-today'; }
      else if (diff === 1) { label = 'Due tomorrow'; }
      else if (diff < 7)   { label = `In ${diff} days`; }
      else { label = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
      return { label, state };
    }
  
    function toast(message, type = "info") {

        els.toast.textContent = message;
    
        els.toast.className = "toast";
    
        els.toast.classList.add(type);
    
        els.toast.classList.add("is-visible");
    
        clearTimeout(toast._t);
    
        toast._t = setTimeout(() => {
    
            els.toast.classList.remove("is-visible");
    
        }, 2500);
    
    }
  
    /* ---------- 5. Theme ---------- */
    function initTheme() {
      const saved = localStorage.getItem(THEME_KEY);
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const theme = saved || (prefersDark ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    }
    function toggleTheme() {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(THEME_KEY, next);
    }
  
    /* ---------- 6. CRUD Operations ---------- */
    function addTask(data) {
      const task = {
        id: uid(),
        title: data.title.trim(),
        priority: data.priority,
        category: data.category,
        dueDate: data.dueDate || null,
        completed: false,
        createdAt: Date.now(),
      };
      tasks.unshift(task);
      persistAndRender();
      toast("✅ Task added successfully", "success");
        }
  
    function toggleTask(id) {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      t.completed = !t.completed;
      persistAndRender();
    }
  
    function deleteTask(id) {

        const card = document.querySelector(`[data-id="${id}"]`);
    
        if(card){
    
            card.classList.add("removing");
    
            setTimeout(()=>{
    
                tasks = tasks.filter(t => t.id !== id);
    
                persistAndRender();
    
                toast("🗑️ Task deleted", "error");
    
            },350);
    
        }
    
    }
  
    function updateTaskTitle(id, newTitle) {
      const t = tasks.find((x) => x.id === id);
      if (!t || !newTitle.trim()) return;
      t.title = newTitle.trim();
      ui.editingId = null;
      persistAndRender();
      toast("✏️ Task updated", "info");    }
  
    /* ---------- 7. Filtering & Sorting ---------- */
    function getVisibleTasks() {
      let result = tasks.slice();
  
      if (ui.status === 'active')    result = result.filter((t) => !t.completed);
      if (ui.status === 'completed') result = result.filter((t) =>  t.completed);
      if (ui.priority !== 'all') result = result.filter((t) => t.priority === ui.priority);
      if (ui.category !== 'all') result = result.filter((t) => t.category === ui.category);
      if (ui.search) {
        const q = ui.search.toLowerCase();
        result = result.filter((t) => t.title.toLowerCase().includes(q));
      }
  
      result.sort((a, b) => {
        if (ui.sort === 'priority') return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (ui.sort === 'due') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.createdAt - a.createdAt;
      });
  
      return result;
    }
  
    /* ---------- 8. Rendering ---------- */
    function renderStats() {
      const total = tasks.length;
      const done  = tasks.filter((t) => t.completed).length;
      const active = total - done;
      const pct = total ? Math.round((done / total) * 100) : 0;
  
      els.statTotal.textContent   = total;
      els.statActive.textContent  = active;
      els.statDone.textContent    = done;
      els.statPercent.textContent = pct + '%';
      els.progressBar.style.width = pct + '%';
    }
    function renderCounters(){

        document.getElementById("countAll").textContent =
            tasks.length;
    
        document.getElementById("countActive").textContent =
            tasks.filter(t => !t.completed).length;
    
        document.getElementById("countCompleted").textContent =
            tasks.filter(t => t.completed).length;
    
    }
  
    function taskTemplate(t) {
      const due = formatDueDate(t.dueDate);
      const isEditing = ui.editingId === t.id;
  
      const titleHTML = isEditing
        ? `<input class="task__edit-input" data-edit-input value="${escapeHtml(t.title)}" maxlength="120" />`
        : `<p class="task__title">${escapeHtml(t.title)}</p>`;
  
      return `
        <li class="task ${t.completed ? 'is-done' : ''}" data-id="${t.id}" data-priority="${t.priority}">
          <button class="task__check" data-action="toggle" aria-label="Toggle complete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
          </button>
  
          <div class="task__body">
            ${titleHTML}
            <div class="task__meta">
              <span class="chip chip--priority-${t.priority}">${t.priority}</span>
              <span class="chip chip--category-${t.category}">${t.category}</span>
              ${due ? `<span class="chip chip--due ${due.state}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                ${due.label}
              </span>` : ''}
            </div>
          </div>
  
          <div class="task__actions">
            ${isEditing
              ? `<button class="task-btn" data-action="save" aria-label="Save">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                </button>`
              : `<button class="task-btn" data-action="edit" aria-label="Edit">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>`
            }
            <button class="task-btn task-btn--danger" data-action="delete" aria-label="Delete">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </li>
      `;
    }
  
    function renderList() {
      const visible = getVisibleTasks();
      if (!visible.length) {
        els.list.innerHTML = '';
        els.empty.hidden = false;
        return;
      }
      els.empty.hidden = true;
      els.list.innerHTML = visible.map(taskTemplate).join('');
  
      // Focus inline-edit input when in edit mode
      if (ui.editingId) {
        const input = els.list.querySelector('[data-edit-input]');
        if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      }
    }
  
    function render(){

        renderStats();
    
        renderCounters();
    
        renderList();
    
    }
  
    function persistAndRender() {
      storage.save(tasks);
      render();
    }
  
    /* ---------- 9. Event Wiring ---------- */
    function bindEvents() {
        function clearAllTasks(){

            if(tasks.length===0){
        
                toast("No tasks to delete");
        
                return;
        
            }
        
            document
                .getElementById("deleteModal")
                .classList.add("show");
        
        }
        document
.getElementById("cancelDelete")
.addEventListener("click",()=>{

    document
    .getElementById("deleteModal")
    .classList.remove("show");

});

document
.getElementById("confirmDelete")
.addEventListener("click",()=>{

    tasks=[];

    persistAndRender();

    toast("All tasks deleted");

    document
    .getElementById("deleteModal")
    .classList.remove("show");

});

document
.getElementById("deleteModal")
.addEventListener("click",(e)=>{

    if(e.target.id==="deleteModal"){

        e.currentTarget.classList.remove("show");

    }


});

const firstTaskBtn = document.getElementById("firstTaskBtn");

if(firstTaskBtn){

    firstTaskBtn.addEventListener("click",()=>{

        window.scrollTo({

            top:0,

            behavior:"smooth"

        });

        els.title.focus();

    });

}
      // Form submission
      els.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = els.title.value.trim();
        if (!title) { els.title.focus(); return; }
        addTask({
          title,
          priority: els.priority.value,
          category: els.category.value,
          dueDate: els.dueDate.value,
        });
        els.form.reset();
        els.priority.value = 'medium';
        els.category.value = 'work';
      });
  
      // List delegation: toggle / edit / save / delete
      els.list.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const li = btn.closest('.task');
        const id = li?.dataset.id;
        if (!id) return;
        const action = btn.dataset.action;
  
        if (action === 'toggle') toggleTask(id);
        if (action === 'delete') deleteTask(id);
        if (action === 'edit')   { ui.editingId = id; render(); }
        if (action === 'save')   {
          const input = li.querySelector('[data-edit-input]');
          if (input) updateTaskTitle(id, input.value);
        }
      });
  
      // Edit input: enter to save, escape to cancel
      els.list.addEventListener('keydown', (e) => {
        if (!e.target.matches('[data-edit-input]')) return;
        if (e.key === 'Enter')  {
          e.preventDefault();
          const li = e.target.closest('.task');
          if (li) updateTaskTitle(li.dataset.id, e.target.value);
        }
        if (e.key === 'Escape') { ui.editingId = null; render(); }
      });
  
      // Filters
      els.search.addEventListener('input', (e) => { ui.search = e.target.value; renderList(); });
      els.filterPriority.addEventListener('change', (e) => { ui.priority = e.target.value; renderList(); });
      els.filterCategory.addEventListener('change', (e) => { ui.category = e.target.value; renderList(); });
      els.sortBy.addEventListener('change', (e) => { ui.sort = e.target.value; renderList(); });
  
      // Status tabs
      els.tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          els.tabs.forEach((t) => t.classList.remove('is-active'));
          tab.classList.add('is-active');
          ui.status = tab.dataset.filter;
          renderList();
        });
      });
  
      // Theme toggle
      els.themeToggle.addEventListener('click', toggleTheme);

      document.getElementById("clearAllBtn")
      .addEventListener("click", clearAllTasks);    }
  
    /* ---------- 10. Boot ---------- */
    function init() {
      initTheme();
      tasks = storage.load();
      els.year.textContent = new Date().getFullYear();
      document.getElementById("welcomeUser").textContent =
`Welcome back, ${currentUser.username} 👋`;
document.getElementById("profileName").textContent =
currentUser.username;

document.getElementById("profileAvatar").textContent =
currentUser.username.charAt(0).toUpperCase();
      bindEvents();
      render();
    }
  
    document.addEventListener('DOMContentLoaded', init);
  })();
  const logoutBtn = document.getElementById("logoutBtn");

  if (logoutBtn) {
  
      logoutBtn.addEventListener("click", () => {
  
          localStorage.removeItem("currentUser");
  
          window.location.href = "login.html";
  
      });
  
  }
  window.addEventListener("load",()=>{

    setTimeout(()=>{

        document.getElementById("loader").style.opacity="0";

        setTimeout(()=>{

            document.getElementById("loader").remove();

        },800);

    },1000);

});