// Firebase 초기화 및 Realtime Database import
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { 
    getDatabase,
    ref, 
    push, 
    set, 
    update, 
    remove, 
    onValue, 
    get,
    query,
    orderByChild
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

// Firebase 설정
const firebaseConfig = {
    apiKey: "AIzaSyBYXOY_VEzQLL_tkS91-Ecn_6aJ6xfZ2wk",
    authDomain: "zn-todo-backend-c06fb.firebaseapp.com",
    projectId: "zn-todo-backend-c06fb",
    storageBucket: "zn-todo-backend-c06fb.firebasestorage.app",
    messagingSenderId: "65858926990",
    appId: "1:65858926990:web:cee4daa3f2d6458968ccdf",
    databaseURL: "https://zn-todo-backend-c06fb-default-rtdb.firebaseio.com"
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);

// Realtime Database 초기화
const db = getDatabase(app);

// 상수 정의
const MAX_TODO_LENGTH = 100;
const TODOS_PATH = 'todos';
// DOM 요소 선택
const todoInput = document.getElementById('todoInput');
const todoTime = document.getElementById('todoTime');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const emptyState = document.getElementById('emptyState');
const filterBtns = document.querySelectorAll('.filter-btn');
const totalCount = document.getElementById('totalCount');
const activeCount = document.getElementById('activeCount');
const completedCount = document.getElementById('completedCount');
const editModal = document.getElementById('editModal');
const editInput = document.getElementById('editInput');
const editTime = document.getElementById('editTime');
const closeModal = document.getElementById('closeModal');
const cancelEdit = document.getElementById('cancelEdit');
const saveEdit = document.getElementById('saveEdit');

// 상태 관리
let todos = [];
let currentFilter = 'all';
let editingTodoId = null;

// 초기화
function init() {
    setupEventListeners();
    setupRealtimeListener();
}

// 이벤트 리스너 설정
function setupEventListeners() {
    addBtn.addEventListener('click', handleAddTodo);
    todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAddTodo();
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTodos();
        });
    });

    closeModal.addEventListener('click', closeEditModal);
    cancelEdit.addEventListener('click', closeEditModal);
    saveEdit.addEventListener('click', handleSaveEdit);
    editInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSaveEdit();
        }
    });

    // 모달 외부 클릭 시 닫기
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
}

// 할일 추가 (Firebase Realtime Database 사용)
async function handleAddTodo() {
    const text = todoInput.value.trim();
    const time = todoTime.value;

    // 입력 검증
    if (!validateTodoInput(text)) {
        return;
    }

    try {
        // Firebase Realtime Database에 저장할 할일 데이터 생성
        const newTodo = {
            text: text,
            time: time || null,
            completed: false,
            createdAt: new Date().toISOString()
        };

        // Firebase Realtime Database의 todos 경로에 새 할일 추가
        const todosRef = ref(db, TODOS_PATH);
        await push(todosRef, newTodo);
        
        // 입력 필드 초기화
        todoInput.value = '';
        todoTime.value = '';
        
        // 성공 메시지 (선택사항)
        console.log('할일이 Firebase에 성공적으로 추가되었습니다.');
    } catch (error) {
        console.error('할일 추가 중 오류 발생:', error);
        showNotification('할일 추가에 실패했습니다. 다시 시도해주세요.');
    }
}

// 할일 입력 검증
function validateTodoInput(text) {
    if (text === '') {
        showNotification('할일을 입력해주세요.');
        return false;
    }

    if (text.length > MAX_TODO_LENGTH) {
        showNotification(`할일은 ${MAX_TODO_LENGTH}자 이하로 입력해주세요.`);
        return false;
    }

    return true;
}

// 알림 표시 (간단한 구현)
function showNotification(message) {
    // 실제 프로덕션에서는 토스트 라이브러리 사용 권장
    alert(message);
}

// 할일 삭제
async function handleDeleteTodo(id) {
    if (confirm('정말 삭제하시겠습니까?')) {
        try {
            const todoRef = ref(db, `${TODOS_PATH}/${id}`);
            await remove(todoRef);
        } catch (error) {
            console.error('할일 삭제 중 오류 발생:', error);
            showNotification('할일 삭제에 실패했습니다.');
        }
    }
}

// 할일 완료 토글
async function handleToggleComplete(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        try {
            const todoRef = ref(db, `${TODOS_PATH}/${id}`);
            await update(todoRef, {
                completed: !todo.completed
            });
        } catch (error) {
            console.error('할일 상태 변경 중 오류 발생:', error);
            showNotification('할일 상태 변경에 실패했습니다.');
        }
    }
}

// 할일 수정 모달 열기
function handleEditTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        editingTodoId = id;
        editInput.value = todo.text;
        editTime.value = todo.time || '';
        editModal.classList.add('show');
        editInput.focus();
    }
}

// 수정 저장
async function handleSaveEdit() {
    const text = editInput.value.trim();
    const time = editTime.value;

    if (!validateTodoInput(text)) {
        return;
    }

    try {
        const todoRef = ref(db, `${TODOS_PATH}/${editingTodoId}`);
        await update(todoRef, {
            text: text,
            time: time || null
        });
        closeEditModal();
    } catch (error) {
        console.error('할일 수정 중 오류 발생:', error);
        showNotification('할일 수정에 실패했습니다.');
    }
}

// 수정 모달 닫기
function closeEditModal() {
    editModal.classList.remove('show');
    editInput.value = '';
    editTime.value = '';
    editingTodoId = null;
}

// 할일 목록 렌더링
function renderTodos() {
    const filteredTodos = getFilteredTodos();
    
    todoList.innerHTML = '';

    if (filteredTodos.length === 0) {
        emptyState.classList.add('show');
        return;
    }

    emptyState.classList.remove('show');

    filteredTodos.forEach(todo => {
        const li = createTodoElement(todo);
        todoList.appendChild(li);
    });
}

// 필터링된 할일 목록 가져오기
function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            return todos.filter(todo => !todo.completed);
        case 'completed':
            return todos.filter(todo => todo.completed);
        default:
            return todos;
    }
}

// 할일 요소 생성
function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => handleToggleComplete(todo.id));

    const textContainer = document.createElement('div');
    textContainer.className = 'todo-text-container';

    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = todo.text;

    textContainer.appendChild(textSpan);

    if (todo.time) {
        const timeSpan = document.createElement('span');
        timeSpan.className = 'todo-time';
        timeSpan.textContent = formatTime(todo.time);
        textContainer.appendChild(timeSpan);
    }

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-edit';
    editBtn.textContent = '수정';
    editBtn.addEventListener('click', () => handleEditTodo(todo.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = '삭제';
    deleteBtn.addEventListener('click', () => handleDeleteTodo(todo.id));

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(textContainer);
    li.appendChild(actionsDiv);

    return li;
}

// 시간 포맷팅 (HH:MM 형식을 오후 3:00 형식으로)
function formatTime(timeString) {
    if (!timeString) return '';
    
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const minute = parseInt(minutes, 10);
    
    if (hour === 0) {
        return `오전 12:${minute.toString().padStart(2, '0')}`;
    } else if (hour < 12) {
        return `오전 ${hour}:${minute.toString().padStart(2, '0')}`;
    } else if (hour === 12) {
        return `오후 12:${minute.toString().padStart(2, '0')}`;
    } else {
        return `오후 ${hour - 12}:${minute.toString().padStart(2, '0')}`;
    }
}

// 통계 업데이트
function updateStats() {
    const total = todos.length;
    const active = todos.filter(todo => !todo.completed).length;
    const completed = todos.filter(todo => todo.completed).length;

    totalCount.textContent = total;
    activeCount.textContent = active;
    completedCount.textContent = completed;
}

// 실시간 리스너 설정 (Realtime Database 변경사항 자동 동기화)
function setupRealtimeListener() {
    const todosRef = ref(db, TODOS_PATH);
    const todosQuery = query(todosRef, orderByChild('createdAt'));
    
    onValue(todosQuery, (snapshot) => {
        todos = [];
        const data = snapshot.val();
        
        if (data) {
            // 객체를 배열로 변환하고 createdAt 기준으로 정렬
            Object.keys(data).forEach((id) => {
                todos.push({
                    id: id,
                    ...data[id]
                });
            });
            
            // 내림차순 정렬 (최신순)
            todos.sort((a, b) => {
                const dateA = new Date(a.createdAt || 0);
                const dateB = new Date(b.createdAt || 0);
                return dateB - dateA;
            });
        }
        
        renderTodos();
        updateStats();
    }, (error) => {
        console.error('실시간 업데이트 중 오류 발생:', error);
        showNotification('데이터를 불러오는데 실패했습니다.');
    });
}

// 앱 초기화 실행
init();

