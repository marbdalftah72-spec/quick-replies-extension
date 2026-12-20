'use strict';

const STORAGE_KEY = 'quickReplies_v1';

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

const statsText = document.getElementById('statsText');
const optionsList = document.getElementById('optionsList');
const optionsEmpty = document.getElementById('optionsEmpty');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const importText = document.getElementById('importText');
const importBtn = document.getElementById('importBtn');
const resetBtn = document.getElementById('resetBtn');
const clearBtn = document.getElementById('clearBtn');
const statusMsg = document.getElementById('statusMsg');

function generateId() {
  return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function normalizeShortcut(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.startsWith('/') ? text : '/' + text;
}

function showStatus(message, isError) {
  statusMsg.textContent = message;
  statusMsg.classList.remove('hidden');
  statusMsg.classList.toggle('error', Boolean(isError));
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
      const stored = result ? result[STORAGE_KEY] : null;
      replies = Array.isArray(stored) ? stored : [];
      resolve();
    });
  });
}

function render() {
  const categories = new Set();
  replies.forEach(function (item) {
    if (item.category) categories.add(item.category);
  });
  statsText.textContent =
    replies.length + ' رد، ' + categories.size + ' تصنيف';

  optionsList.innerHTML = '';
  if (replies.length === 0) {
    optionsEmpty.classList.remove('hidden');
    return;
  }
  optionsEmpty.classList.add('hidden');
  replies.forEach(function (item) {
    const li = document.createElement('li');
    li.className = 'options-item';
    const title = document.createElement('span');
    title.className = 'options-title';
    title.textContent = item.title || '';
    const meta = document.createElement('span');
    meta.className = 'options-meta';
    meta.textContent = [item.category || '', item.shortcut || '']
      .filter(Boolean)
      .join(' — ');
    li.appendChild(title);
    li.appendChild(meta);
    optionsList.appendChild(li);
  });
}

function normalizeImported(raw) {
  if (!Array.isArray(raw)) {
    throw new Error('الملف لازم يحتوي مصفوفة JSON من الردود');
  }
  const cleaned = [];
  raw.forEach(function (item) {
    if (!item || typeof item !== 'object') return;
    const title = String(item.title || '').trim();
    const body = String(item.body || '').trim();
    if (!title || !body) return;
    cleaned.push({
      id: typeof item.id === 'string' && item.id ? item.id : generateId(),
      title: title,
      shortcut: normalizeShortcut(item.shortcut),
      category: String(item.category || 'عام').trim() || 'عام',
      body: body
    });
  });
  if (cleaned.length === 0) {
    throw new Error('لم يتم العثور على أي رد صالح في الملف');
  }
  return cleaned;
}

function doImport(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    showStatus('ملف JSON غير صالح، تأكد من صياغته', true);
    return Promise.resolve(false);
  }
  let cleaned;
  try {
    cleaned = normalizeImported(parsed);
  } catch (e) {
    showStatus(e.message, true);
    return Promise.resolve(false);
  }
  const existingShortcuts = new Set(
    replies.map(function (item) { return item.shortcut; }).filter(Boolean)
  );
  const existingIds = new Set(replies.map(function (item) { return item.id; }));
  let added = 0;
  let skipped = 0;
  cleaned.forEach(function (item) {
    if (
      (item.shortcut && existingShortcuts.has(item.shortcut)) ||
      existingIds.has(item.id)
    ) {
      skipped += 1;
      return;
    }
    replies.push(item);
    if (item.shortcut) existingShortcuts.add(item.shortcut);
    existingIds.add(item.id);
    added += 1;
  });
  return saveReplies().then(function () {
    render();
    showStatus(
      'تم استيراد ' + added + ' رد' + (skipped ? '، وتم تخطي ' + skipped + ' رد مكرر' : '')
    );
    return true;
  });
}

exportBtn.addEventListener('click', function () {
  const blob = new Blob([JSON.stringify(replies, null, 2)], {
    type: 'application/json'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rudud-sari3a-export.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  showStatus('تم تصدير ' + replies.length + ' رد في ملف JSON');
});

importBtn.addEventListener('click', function () {
  const text = importText.value.trim();
  if (!text) {
    showStatus('الصق محتوى JSON أولًا أو اختر ملفًا', true);
    return;
  }
  doImport(text);
});

importFile.addEventListener('change', function () {
  const file = importFile.files && importFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function () {
    importText.value = String(reader.result || '');
    doImport(importText.value);
  };
  reader.onerror = function () {
    showStatus('تعذر قراءة الملف', true);
  };
  reader.readAsText(file);
});

resetBtn.addEventListener('click', async function () {
  if (!window.confirm('سيتم استبدال كل الردود الحالية بالردود التجريبية الثمانية. هل تريد المتابعة؟')) return;
  replies = SEED_REPLIES.slice();
  await saveReplies();
  render();
  showStatus('تمت استعادة البيانات التجريبية');
});

clearBtn.addEventListener('click', async function () {
  if (!window.confirm('هل تريد حذف كل الردود نهائيًا؟')) return;
  replies = [];
  await saveReplies();
  render();
  showStatus('تم حذف كل الردود');
});

document.addEventListener('DOMContentLoaded', async function () {
  await loadReplies();
  render();
});
