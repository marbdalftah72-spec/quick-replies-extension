'use strict';

const STORAGE_KEY = 'quickReplies_v1';
const LAST_REPLY_KEY = 'quickReplies_lastReply_v1';

// يحفظ آخر رد تم نسخه أو إدراجه، ليشتغل اختصار لوحة المفاتيح Ctrl+Shift+Y
// الذي يرسله background.js كرسالة INSERT_LAST_REPLY.
function saveLastReply(text) {
  try {
    chrome.storage.local.set({ [LAST_REPLY_KEY]: text });
  } catch (e) {}
}

const SEED_REPLIES = [
  {
    id: 'seed-1',
    title: 'الرد على السعر',
    shortcut: '/سعر',
    category: 'مبيعات',
    body: 'أهلًا {الاسم}، سعر المنتج 450 جنيه مصري، والسعر شامل الضريبة. تقدر تطلب دلوقتي وهنأكد معاك الطلب في نفس اليوم {التاريخ}.'
  },
  {
    id: 'seed-2',
    title: 'الشحن والتوصيل',
    shortcut: '/توصيل',
    category: 'مبيعات',
    body: 'أهلًا {الاسم}، التوصيل داخل القاهرة والجيزة من 1 إلى 2 يوم عمل، وباقي المحافظات من 2 إلى 4 أيام. مصاريف الشحن 60 جنيه، ومجاني للطلبات فوق 1000 جنيه.'
  },
  {
    id: 'seed-3',
    title: 'عرض اليوم',
    shortcut: '/عرض',
    category: 'مبيعات',
    body: 'أهلًا {الاسم}، عندنا عرض النهاردة {اليوم} {التاريخ}: خصم 15% عند شراء قطعتين أو أكتر. العرض ساري لحد نهاية اليوم أو نفاد الكمية.'
  },
  {
    id: 'seed-4',
    title: 'تأكيد الطلب',
    shortcut: '/تأكيد',
    category: 'مبيعات',
    body: 'تمام {الاسم}، تم استلام طلبك بنجاح بتاريخ {التاريخ} الساعة {الوقت}. هنتصل بيك للتأكيد قبل الشحن. لو حابب تعدل العنوان أو رقم الموبايل ابعته هنا.'
  },
  {
    id: 'seed-5',
    title: 'تحية وبداية محادثة',
    shortcut: '/تحية',
    category: 'دعم',
    body: 'أهلًا {الاسم}، نورتنا. أنا معاك من فريق الدعم، قولي إزاي أقدر أساعدك النهاردة؟'
  },
  {
    id: 'seed-6',
    title: 'طلب بيانات المشكلة',
    shortcut: '/بيانات',
    category: 'دعم',
    body: 'أهلًا {الاسم}، عشان أقدر أساعدك بسرعة ابعتلي من فضلك: رقم الطلب، ورقم الموبايل المسجل، ووصف مختصر للمشكلة، وصورة لو المشكلة باينة في صورة.'
  },
  {
    id: 'seed-7',
    title: 'متابعة مشكلة مفتوحة',
    shortcut: '/متابعة',
    category: 'دعم',
    body: 'أهلًا {الاسم}، بنتابع معاك حالة طلب الدعم بتاريخ {التاريخ}. المشكلة لسه قيد المراجعة مع الفريق المختص، وهنبلغك بأي تحديث هنا فور ما يوصلنا رد.'
  },
  {
    id: 'seed-8',
    title: 'شكر وإغلاق المحادثة',
    shortcut: '/شكر',
    category: 'دعم',
    body: 'شكرًا ليك {الاسم} على تواصلك معانا. لو احتجت أي حاجة تانية في أي وقت ابعتلنا هنا وهنرد عليك على طول. يومك سعيد.'
  }
];

let replies = [];
let toastTimer = null;

const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const categoryList = document.getElementById('categoryList');
const newReplyBtn = document.getElementById('newReplyBtn');
const countText = document.getElementById('countText');
const openOptions = document.getElementById('openOptions');
const formSection = document.getElementById('formSection');
const formTitle = document.getElementById('formTitle');
const replyForm = document.getElementById('replyForm');
const replyId = document.getElementById('replyId');
const titleInput = document.getElementById('titleInput');
const shortcutInput = document.getElementById('shortcutInput');
const categoryInput = document.getElementById('categoryInput');
const bodyInput = document.getElementById('bodyInput');
const formError = document.getElementById('formError');
const cancelFormBtn = document.getElementById('cancelFormBtn');
const repliesList = document.getElementById('repliesList');
const emptyState = document.getElementById('emptyState');
const toast = document.getElementById('toast');
const replyItemTemplate = document.getElementById('replyItemTemplate');

function generateId() {
  return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function normalizeShortcut(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.startsWith('/') ? text : '/' + text;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.add('hidden');
  }, 2200);
}

function showFormError(message) {
  if (!message) {
    formError.textContent = '';
    formError.classList.add('hidden');
    return;
  }
  formError.textContent = message;
  formError.classList.remove('hidden');
}

function saveReplies() {
  return new Promise(function (resolve) {
    chrome.storage.local.set({ [STORAGE_KEY]: replies }, function () {
      resolve();
    });
  });
}

function loadReplies() {
  return new Promise(function (resolve) {
    chrome.storage.local.get([STORAGE_KEY], function (result) {
      const stored = result[STORAGE_KEY];
      if (Array.isArray(stored)) {
        replies = stored;
        resolve(false);
      } else {
        replies = SEED_REPLIES.slice();
        chrome.storage.local.set({ [STORAGE_KEY]: replies }, function () {
          resolve(true);
        });
      }
    });
  });
}

function getCategories() {
  const set = new Set();
  replies.forEach(function (item) {
    const cat = String(item.category || '').trim();
    if (cat) set.add(cat);
  });
  return Array.from(set).sort(function (a, b) {
    return a.localeCompare(b, 'ar');
  });
}

function renderCategoryFilter() {
  const current = categoryFilter.value;
  const categories = getCategories();
  categoryFilter.innerHTML = '';
  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = 'كل التصنيفات';
  categoryFilter.appendChild(allOption);
  categories.forEach(function (cat) {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    categoryFilter.appendChild(option);
  });
  if (categories.includes(current)) {
    categoryFilter.value = current;
  } else {
    categoryFilter.value = '';
  }

  categoryList.innerHTML = '';
  categories.forEach(function (cat) {
    const option = document.createElement('option');
    option.value = cat;
    categoryList.appendChild(option);
  });
}

function getFilteredReplies() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  return replies.filter(function (item) {
    if (category && item.category !== category) return false;
    if (!query) return true;
    const haystack = [item.title, item.body, item.shortcut, item.category]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

function applyVariables(text) {
  let result = String(text || '');
  if (result.includes('{الاسم}')) {
    const name = window.prompt('اكتب اسم العميل (اتركه فارغًا لو مش عايز تحط اسم):', '');
    result = result.split('{الاسم}').join(name ? name.trim() : '');
  }
  const now = new Date();
  const dateText = now.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
  const timeText = now.toLocaleTimeString('ar-EG', {
    hour: 'numeric',
    minute: '2-digit'
  });
  const dayText = now.toLocaleDateString('ar-EG', { weekday: 'long' });
  result = result.split('{التاريخ}').join(dateText);
  result = result.split('{الوقت}').join(timeText);
  result = result.split('{اليوم}').join(dayText);
  result = result.split('{الشركة}').join('');
  result = result.replace(/[ \t]{2,}/g, ' ');
  return result.trim();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(temp);
    return ok;
  }
}

function insertText(text) {
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    const tab = tabs && tabs[0];
    if (!tab || typeof tab.id !== 'number') {
      showToast('لا يوجد تبويب نشط');
      return;
    }
    chrome.tabs.sendMessage(tab.id, { type: 'INSERT_REPLY', text: text }, function (response) {
      if (chrome.runtime.lastError) {
        copyText(text).then(function () {
          showToast('تعذر الإدراج المباشر، تم نسخ الرد بدلًا من ذلك');
        });
        return;
      }
      if (response && response.ok) {
        showToast('تم إدراج الرد');
        window.close();
      } else {
        copyText(text).then(function () {
          showToast('ضع المؤشر داخل خانة كتابة أولًا، تم نسخ الرد');
        });
      }
    });
  });
}

function renderReplies() {
  renderCategoryFilter();
  const filtered = getFilteredReplies();
  countText.textContent = replies.length + ' رد';
  repliesList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  filtered.forEach(function (item) {
    const node = replyItemTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = item.id;
    node.querySelector('.reply-title').textContent = item.title || '';
    node.querySelector('.reply-category').textContent = item.category || '';
    node.querySelector('.reply-body').textContent = item.body || '';
    node.querySelector('.reply-shortcut').textContent = item.shortcut || '';

    node.querySelector('.btn-copy').addEventListener('click', async function () {
      const finalText = applyVariables(item.body);
      if (!finalText) return;
      saveLastReply(finalText);
      const ok = await copyText(finalText);
      showToast(ok ? 'تم نسخ الرد' : 'تعذر النسخ');
    });

    node.querySelector('.btn-insert').addEventListener('click', function () {
      const finalText = applyVariables(item.body);
      if (!finalText) return;
      saveLastReply(finalText);
      insertText(finalText);
    });

    node.querySelector('.btn-edit').addEventListener('click', function () {
      openEditForm(item);
    });

    node.querySelector('.btn-delete').addEventListener('click', async function () {
      const confirmed = window.confirm('هل تريد حذف هذا الرد نهائيًا؟\n' + item.title);
      if (!confirmed) return;
      replies = replies.filter(function (r) {
        return r.id !== item.id;
      });
      await saveReplies();
      if (replyId.value === item.id) closeForm();
      renderReplies();
      showToast('تم حذف الرد');
    });

    repliesList.appendChild(node);
  });
}

function openNewForm() {
  replyForm.reset();
  replyId.value = '';
  showFormError('');
  formTitle.textContent = 'إضافة رد جديد';
  formSection.classList.remove('hidden');
  titleInput.focus();
}

function openEditForm(item) {
  replyId.value = item.id;
  titleInput.value = item.title || '';
  shortcutInput.value = item.shortcut || '';
  categoryInput.value = item.category || '';
  bodyInput.value = item.body || '';
  showFormError('');
  formTitle.textContent = 'تعديل الرد';
  formSection.classList.remove('hidden');
  titleInput.focus();
}

function closeForm() {
  replyForm.reset();
  replyId.value = '';
  showFormError('');
  formSection.classList.add('hidden');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  const shortcut = normalizeShortcut(shortcutInput.value);
  const category = categoryInput.value.trim();
  const body = bodyInput.value.trim();
  const editingId = replyId.value;

  if (!title) {
    showFormError('اكتب عنوان الرد');
    titleInput.focus();
    return;
  }
  if (!category) {
    showFormError('اكتب تصنيف الرد');
    categoryInput.focus();
    return;
  }
  if (!body) {
    showFormError('اكتب نص الرد');
    bodyInput.focus();
    return;
  }
  if (shortcut) {
    const duplicate = replies.some(function (item) {
      return item.shortcut === shortcut && item.id !== editingId;
    });
    if (duplicate) {
      showFormError('هذا الاختصار مستخدم في رد آخر، اختر اختصارًا مختلفًا');
      shortcutInput.focus();
      return;
    }
  }

  showFormError('');

  if (editingId) {
    const index = replies.findIndex(function (item) {
      return item.id === editingId;
    });
    if (index !== -1) {
      replies[index] = {
        id: editingId,
        title: title,
        shortcut: shortcut,
        category: category,
        body: body
      };
    }
    await saveReplies();
    closeForm();
    renderReplies();
    showToast('تم حفظ التعديل');
  } else {
    replies.unshift({
      id: generateId(),
      title: title,
      shortcut: shortcut,
      category: category,
      body: body
    });
    await saveReplies();
    closeForm();
    renderReplies();
    showToast('تمت إضافة الرد');
  }
}

function bindEvents() {
  searchInput.addEventListener('input', renderReplies);
  categoryFilter.addEventListener('change', renderReplies);
  newReplyBtn.addEventListener('click', openNewForm);
  cancelFormBtn.addEventListener('click', closeForm);
  replyForm.addEventListener('submit', handleFormSubmit);

  openOptions.addEventListener('click', function (event) {
    event.preventDefault();
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
    }
  });

  document.querySelectorAll('.var-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const value = btn.getAttribute('data-var') || '';
      const start = bodyInput.selectionStart || bodyInput.value.length;
      const end = bodyInput.selectionEnd || bodyInput.value.length;
      bodyInput.value =
        bodyInput.value.slice(0, start) + value + bodyInput.value.slice(end);
      const pos = start + value.length;
      bodyInput.focus();
      bodyInput.setSelectionRange(pos, pos);
    });
  });
}

document.addEventListener('DOMContentLoaded', async function () {
  bindEvents();
  await loadReplies();
  renderReplies();
});
