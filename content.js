'use strict';

(function () {
  const STORAGE_KEY = 'quickReplies_v1';
  const LAST_REPLY_KEY = 'quickReplies_lastReply_v1';

  let repliesCache = [];
  let lastEditable = null;

  function isTextInput(el) {
    if (!el) return false;
    if (el.tagName === 'TEXTAREA') return !el.disabled && !el.readOnly;
    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return (
        ['text', 'search', 'url', 'tel', 'email', ''].includes(type) &&
        !el.disabled &&
        !el.readOnly
      );
    }
    return false;
  }

  function isContentEditable(el) {
    if (!el) return false;
    return el.isContentEditable === true || el.getAttribute('contenteditable') === 'true' || el.getAttribute('contenteditable') === '';
  }

  function isEditable(el) {
    return isTextInput(el) || isContentEditable(el);
  }

  function rememberEditable(el) {
    try {
      if (isEditable(el)) lastEditable = el;
    } catch (e) {}
  }

  function getTargetEditable() {
    try {
      const active = document.activeElement;
      if (isEditable(active)) return active;
      if (lastEditable && document.contains(lastEditable) && isEditable(lastEditable)) {
        return lastEditable;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function applyVariables(text) {
    try {
      let result = String(text || '');
      result = result.split('{الاسم}').join('');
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
      return result;
    } catch (e) {
      return String(text || '');
    }
  }

  function setNativeValue(el, value) {
    try {
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(el, value);
      } else {
        el.value = value;
      }
    } catch (e) {
      try {
        el.value = value;
      } catch (err) {}
    }
  }

  function dispatchInputEvents(el, data) {
    try {
      let inputEvent;
      try {
        inputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: false,
          inputType: 'insertText',
          data: data || null
        });
      } catch (e) {
        inputEvent = new Event('input', { bubbles: true });
      }
      el.dispatchEvent(inputEvent);
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {}
  }

  function insertIntoInput(el, text) {
    try {
      el.focus();
      const start =
        typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      const end =
        typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      const newValue = before + text + after;
      setNativeValue(el, newValue);
      const caret = start + text.length;
      try {
        el.setSelectionRange(caret, caret);
      } catch (e) {}
      dispatchInputEvents(el, text);
      return true;
    } catch (e) {
      return false;
    }
  }

  function insertIntoContentEditable(el, text) {
    try {
      el.focus();
      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, text);
      } catch (e) {
        inserted = false;
      }
      if (inserted) {
        dispatchInputEvents(el, text);
        return true;
      }

      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return false;
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const textNode = document.createTextNode(text);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      selection.removeAllRanges();
      selection.addRange(range);
      dispatchInputEvents(el, text);
      return true;
    } catch (e) {
      return false;
    }
  }

  function insertText(text) {
    try {
      const target = getTargetEditable();
      if (!target || !text) return false;
      if (isTextInput(target)) return insertIntoInput(target, text);
      if (isContentEditable(target)) return insertIntoContentEditable(target, text);
      return false;
    } catch (e) {
      return false;
    }
  }

  function replaceTokenInInput(el, token, replacement) {
    try {
      const start =
        typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      const end =
        typeof el.selectionEnd === 'number' ? el.selectionEnd : start;
      if (start < token.length) return false;
      const tokenStart = start - token.length;
      if (el.value.slice(tokenStart, start) !== token) return false;
      const newValue =
        el.value.slice(0, tokenStart) + replacement + el.value.slice(end);
      setNativeValue(el, newValue);
      const caret = tokenStart + replacement.length;
      try {
        el.setSelectionRange(caret, caret);
      } catch (e) {}
      dispatchInputEvents(el, replacement);
      return true;
    } catch (e) {
      return false;
    }
  }

  function replaceTokenInContentEditable(el, token, replacement) {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return false;
      const range = selection.getRangeAt(0);
      if (!range.collapsed) return false;
      const node = range.endContainer;
      const offset = range.endOffset;
      if (!node || node.nodeType !== Node.TEXT_NODE) return false;
      if (offset < token.length) return false;
      const textBefore = node.textContent.slice(0, offset);
      if (!textBefore.endsWith(token)) return false;

      const deleteRange = document.createRange();
      deleteRange.setStart(node, offset - token.length);
      deleteRange.setEnd(node, offset);
      deleteRange.deleteContents();

      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, replacement);
      } catch (e) {
        inserted = false;
      }
      if (!inserted) {
        const insertRange = window.getSelection().getRangeAt(0);
        const textNode = document.createTextNode(replacement);
        insertRange.insertNode(textNode);
        insertRange.setStartAfter(textNode);
        insertRange.setEndAfter(textNode);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(insertRange);
      }
      dispatchInputEvents(el, replacement);
      return true;
    } catch (e) {
      return false;
    }
  }

  function findShortcut(token) {
    try {
      if (!token) return null;
      return (
        repliesCache.find(function (item) {
          return item && item.shortcut && item.shortcut === token;
        }) || null
      );
    } catch (e) {
      return null;
    }
  }

  function extractTokenBeforeCaretInInput(el) {
    try {
      const start =
        typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      const before = el.value.slice(0, start);
      const match = before.match(/(\/[^\s\/]+)$/);
      return match ? match[1] : '';
    } catch (e) {
      return '';
    }
  }

  function extractTokenBeforeCaretInContentEditable() {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return '';
      const range = selection.getRangeAt(0);
      if (!range.collapsed) return '';
      const node = range.endContainer;
      if (!node || node.nodeType !== Node.TEXT_NODE) return '';
      const before = node.textContent.slice(0, range.endOffset);
      const match = before.match(/(\/[^\s\/]+)$/);
      return match ? match[1] : '';
    } catch (e) {
      return '';
    }
  }

  function handleShortcutTrigger(event) {
    try {
      const isSpace = event.key === ' ' || event.code === 'Space';
      const isEnter = event.key === 'Enter';
      if (!isSpace && !isEnter) return;

      const target = getTargetEditable();
      if (!target) return;

      let token = '';
      if (isTextInput(target)) {
        if (
          typeof target.selectionStart === 'number' &&
          typeof target.selectionEnd === 'number' &&
          target.selectionStart !== target.selectionEnd
        ) {
          return;
        }
        token = extractTokenBeforeCaretInInput(target);
      } else if (isContentEditable(target)) {
        token = extractTokenBeforeCaretInContentEditable();
      } else {
        return;
      }

      if (!token) return;
      const found = findShortcut(token);
      if (!found) return;

      const suffix = isSpace ? ' ' : '';
      const replacement = applyVariables(found.body) + suffix;
      if (!replacement.trim() && !suffix) return;

      event.preventDefault();
      event.stopPropagation();

      if (isTextInput(target)) {
        replaceTokenInInput(target, token, replacement);
      } else if (isContentEditable(target)) {
        replaceTokenInContentEditable(target, token, replacement);
      }
    } catch (e) {}
  }

  function loadReplies() {
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.local) return;
      chrome.storage.local.get([STORAGE_KEY], function (result) {
        try {
          const stored = result ? result[STORAGE_KEY] : null;
          repliesCache = Array.isArray(stored) ? stored : [];
        } catch (e) {
          repliesCache = [];
        }
      });
    } catch (e) {}
  }

  try {
    document.addEventListener(
      'focusin',
      function (event) {
        rememberEditable(event.target);
      },
      true
    );

    document.addEventListener(
      'click',
      function (event) {
        rememberEditable(event.target);
      },
      true
    );

    document.addEventListener('keydown', handleShortcutTrigger, true);

    if (window.chrome && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(function (changes, areaName) {
        try {
          if (areaName !== 'local') return;
          if (changes && changes[STORAGE_KEY]) {
            const newValue = changes[STORAGE_KEY].newValue;
            repliesCache = Array.isArray(newValue) ? newValue : [];
          }
        } catch (e) {}
      });
    }

    if (window.chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
        try {
          if (!message || (message.type !== 'INSERT_REPLY' && message.type !== 'INSERT_LAST_REPLY')) {
            return false;
          }
          if (message.type === 'INSERT_LAST_REPLY') {
            try {
              chrome.storage.local.get([LAST_REPLY_KEY], function (result) {
                try {
                  const text = result ? result[LAST_REPLY_KEY] : '';
                  const ok = text ? insertText(applyVariables(String(text))) : false;
                  sendResponse({ ok: ok });
                } catch (e) {
                  sendResponse({ ok: false });
                }
              });
            } catch (e) {
              sendResponse({ ok: false });
            }
            return true;
          }
          const ok = insertText(String(message.text || ''));
          sendResponse({ ok: ok });
        } catch (e) {
          try {
            sendResponse({ ok: false });
          } catch (err) {}
        }
        return true;
      });
    }

    loadReplies();
  } catch (e) {}
})();
