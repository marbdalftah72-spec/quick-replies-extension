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

chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.get([STORAGE_KEY], function (result) {
    if (chrome.runtime.lastError) return;
    const stored = result ? result[STORAGE_KEY] : null;
    if (Array.isArray(stored)) return;
    chrome.storage.local.set({ [STORAGE_KEY]: SEED_REPLIES });
  });
});

chrome.commands.onCommand.addListener(function (command) {
  if (command !== 'insert-last-reply') return;
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (chrome.runtime.lastError) return;
    const tab = tabs && tabs[0];
    if (!tab || typeof tab.id !== 'number') return;
    chrome.tabs.sendMessage(tab.id, { type: 'INSERT_LAST_REPLY' }, function () {
      void chrome.runtime.lastError;
    });
  });
});
