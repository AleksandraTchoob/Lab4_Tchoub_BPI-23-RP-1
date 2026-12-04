// Ключи для хранилищ
const KEY_LIST = 'p4_reading_list';
const KEY_FILTER = 'p4_current_filter';
const KEY_DRAFT = 'p4_input_draft';

// Состояние приложения
let records = [];
let currentFilter = 'all';

// DOM-элементы
const messageEl = document.getElementById('message');
const titleInput = document.getElementById('title-input');
const addBtn = document.getElementById('add-btn');
const filterBtns = document.querySelectorAll('.filter-btn');
const recordsList = document.getElementById('records-list');

// Ошибки хранения и валидация
function isValidRecords(data) {
  if (!Array.isArray(data)) return false;
  return data.every(item => 
    typeof item.id === 'number' && 
    typeof item.title === 'string' && 
    (item.status === 'unread' || item.status === 'read')
  );
}

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `message visible ${type}`;
}

function clearMessage() {
  messageEl.textContent = '';
  messageEl.className = 'message';
}

function saveToLocalStorage() {
  try {
    localStorage.setItem(KEY_LIST, JSON.stringify(records));
    localStorage.setItem(KEY_FILTER, currentFilter);
  } catch (e) {
    showMessage('Ошибка записи в хранилище. Данные работают только в памяти.', 'warning');
  }
}

// Список и фильтр (Инициализация)
function init() {
  // Черновик: восстановление из sessionStorage
  const draft = sessionStorage.getItem(KEY_DRAFT);
  if (draft) {
    titleInput.value = draft;
  }

  // Восстановление фильтра
  const savedFilter = localStorage.getItem(KEY_FILTER);
  if (savedFilter === 'all' || savedFilter === 'unread' || savedFilter === 'read') {
    currentFilter = savedFilter;
  }

  // Восстановление списка с обработкой ошибок
  const savedList = localStorage.getItem(KEY_LIST);
  if (savedList) {
    try {
      const parsed = JSON.parse(savedList);
      if (isValidRecords(parsed)) {
        records = parsed;
      } else {
        throw new Error('Неверный формат данных');
      }
    } catch (e) {
      showMessage('Данные в хранилище повреждены. Открыт пустой список.', 'warning');
      localStorage.removeItem(KEY_LIST);
      records = [];
    }
  }

  updateFilterButtonsUI();
  render();
}

// Записи и фильтры (Отрисовка)
function render() {
  recordsList.innerHTML = '';

  // Фильтрация (массив сохраняется целиком, меняется только отображение)
  const filteredRecords = records.filter(record => {
    if (currentFilter === 'all') return true;
    return record.status === currentFilter;
  });

  if (filteredRecords.length === 0) {
    if (!messageEl.classList.contains('warning')) {
      showMessage('В текущем режиме нет записей.', 'info');
    }
    return;
  }

  clearMessage();

  filteredRecords.forEach(record => {
    const li = document.createElement('li');
    li.className = `record-item ${record.status}`;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'record-title';
    titleSpan.textContent = record.title; // Безопасный вывод через textContent

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'record-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn btn-sm btn-toggle';
    toggleBtn.textContent = record.status === 'unread' ? 'Прочитано' : 'К прочтению';
    toggleBtn.addEventListener('click', () => toggleStatus(record.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-sm btn-delete';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => deleteRecord(record.id));

    actionsDiv.append(toggleBtn, deleteBtn);
    li.append(titleSpan, actionsDiv);
    recordsList.appendChild(li);
  });
}

function updateFilterButtonsUI() {
  filterBtns.forEach(btn => {
    if (btn.dataset.filter === currentFilter) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// Действия с записями
function addRecord() {
  // Убираем пробелы по краям и отклоняем пустой ввод
  const rawTitle = titleInput.value;
  const cleanTitle = rawTitle.trim();

  if (!cleanTitle) {
    showMessage('Название не может быть пустым.', 'error');
    return;
  }

  const newRecord = {
    id: Date.now(), // Уникальный идентификатор
    title: cleanTitle, // Название
    status: 'unread' // Статус (по умолчанию - "К прочтению")
  };

  records.push(newRecord);
  saveToLocalStorage();
  
  // Черновик: очистка поля и удаление ключа
  titleInput.value = '';
  sessionStorage.removeItem(KEY_DRAFT);
  
  clearMessage();
  render();
}

function toggleStatus(id) {
  const record = records.find(r => r.id === id);
  if (record) {
    record.status = record.status === 'unread' ? 'read' : 'unread';
    saveToLocalStorage();
    render();
  }
}

function deleteRecord(id) {
  records = records.filter(r => r.id !== id);
  saveToLocalStorage();
  render();
}

// Обработчики событий
addBtn.addEventListener('click', addRecord);

// Обработка нажатия Enter в поле ввода
titleInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addRecord();
});

// Черновик: сохранение при вводе в sessionStorage
titleInput.addEventListener('input', (e) => {
  const value = e.target.value;
  if (value) {
    sessionStorage.setItem(KEY_DRAFT, value);
  } else {
    sessionStorage.removeItem(KEY_DRAFT);
  }
});

// Фильтры: переключение
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    saveToLocalStorage();
    updateFilterButtonsUI();
    render();
  });
});

// Запуск приложения
document.addEventListener('DOMContentLoaded', init);
