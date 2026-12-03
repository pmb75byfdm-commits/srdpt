/* =========================================================
   SRDPT® — ORDER FORM
   /order/app.js
   주문서 실시간 미리보기 + 클립보드 복사 + 오픈카톡 이동
   ========================================================= */
(function () {
  'use strict';

  var KAKAO_URL = 'https://open.kakao.com/o/sOlscMZi';
  var DASH = '—';
  var $ = function (id) { return document.getElementById(id); };

  var product = $('product');
  var productCustom = $('productCustom');
  var productCustomWrap = $('productCustomWrap');
  var productErr = $('productErr');
  var size = $('size');
  var sizeCustom = $('sizeCustom');
  var sizeCustomWrap = $('sizeCustomWrap');
  var sizeErr = $('sizeErr');
  var qty = $('qty');
  var qtyErr = $('qtyErr');
  var nameEl = $('name');
  var nameErr = $('nameErr');
  var phone = $('phone');
  var phoneErr = $('phoneErr');
  var address = $('address');
  var addressErr = $('addressErr');
  var memo = $('memo');

  var previewText = $('previewText');
  var copyBtn = $('copyBtn');
  var againBtn = $('againBtn');
  var done = $('done');
  var status = $('formStatus');
  var toast = $('toast');
  var toastTimer = null;

  /* ---------- helpers ---------- */

  function val(el) { return (el.value || '').replace(/\s+/g, ' ').trim(); }
  function raw(el) { return (el.value || '').trim(); }
  function digits(s) { return (s || '').replace(/[^0-9]/g, ''); }

  function fieldOf(el) {
    var node = el;
    while (node && node !== document && !(node.classList && node.classList.contains('o-field'))) {
      node = node.parentNode;
    }
    return node && node.classList ? node : null;
  }

  function setError(el, errEl, message) {
    var field = fieldOf(el);
    if (message) {
      if (field) field.classList.add('is-invalid');
      if (errEl) { errEl.textContent = message; errEl.hidden = false; }
      if (el.setAttribute) el.setAttribute('aria-invalid', 'true');
    } else {
      if (field) field.classList.remove('is-invalid');
      if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
      if (el.removeAttribute) el.removeAttribute('aria-invalid');
    }
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-on');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-on'); }, 2600);
  }

  function today() {
    var d = new Date();
    var mm = String(d.getMonth() + 1);
    var dd = String(d.getDate());
    if (mm.length < 2) mm = '0' + mm;
    if (dd.length < 2) dd = '0' + dd;
    return d.getFullYear() + '.' + mm + '.' + dd;
  }

  function oneLine(s) { return (s || '').replace(/\r?\n+/g, ' / ').replace(/\s+/g, ' ').trim(); }

  /* ---------- values ---------- */

  function productValue() {
    if (product.value === 'custom') return val(productCustom);
    return product.value;
  }
  function sizeValue() {
    if (size.value === 'custom') return val(sizeCustom);
    return size.value;
  }
  function qtyValue() {
    var n = parseInt(qty.value, 10);
    return isNaN(n) ? '' : String(n);
  }

  function buildText() {
    var lines = [];
    var p = productValue();
    var s = sizeValue();
    var q = qtyValue();
    var m = oneLine(raw(memo));

    lines.push('[SRDPT 주문서]');
    lines.push('· 상품 : ' + (p || DASH));
    lines.push('· 사이즈 : ' + (s || DASH));
    lines.push('· 수량 : ' + (q ? q + '개' : DASH));
    lines.push('· 성함(입금자명) : ' + (val(nameEl) || DASH));
    lines.push('· 연락처 : ' + (val(phone) || DASH));
    lines.push('· 배송 주소 : ' + (oneLine(raw(address)) || DASH));
    if (m) lines.push('· 요청사항 : ' + m);
    lines.push('· 작성일 : ' + today());
    return lines.join('\n');
  }

  /* highlight empty values in the preview */
  function renderPreview() {
    var text = buildText();
    var frag = document.createDocumentFragment();
    var parts = text.split(DASH);
    for (var i = 0; i < parts.length; i++) {
      frag.appendChild(document.createTextNode(parts[i]));
      if (i < parts.length - 1) {
        var span = document.createElement('span');
        span.className = 'ph';
        span.textContent = DASH;
        frag.appendChild(span);
      }
    }
    previewText.textContent = '';
    previewText.appendChild(frag);
  }

  /* ---------- validation ---------- */

  function checkProduct() {
    if (!product.value) return '상품을 선택해 주세요.';
    if (product.value === 'custom' && !val(productCustom)) return '상품명 또는 문의 내용을 적어 주세요.';
    return '';
  }
  function checkSize() {
    if (!size.value) return '사이즈를 선택해 주세요.';
    if (size.value === 'custom' && !val(sizeCustom)) return '사이즈를 적어 주세요.';
    return '';
  }
  function checkQty() {
    var n = parseInt(qty.value, 10);
    if (isNaN(n) || n < 1) return '수량은 1개 이상으로 적어 주세요.';
    if (n > 99) return '수량은 99개까지 가능합니다. 최대 수량 문의는 오픈카톡으로 주세요.';
    return '';
  }
  function checkName() {
    if (!val(nameEl)) return '성함(입금자명)을 적어 주세요.';
    return '';
  }
  function checkPhone() {
    var n = digits(phone.value).length;
    if (!val(phone)) return '연락처를 적어 주세요.';
    if (n < 9 || n > 12) return '연락처를 정확히 적어 주세요. (예: 010-0000-0000)';
    return '';
  }
  function checkAddress() {
    if (raw(address).length < 5) return '배송 주소를 적어 주세요. (도로명 또는 지번 주소)';
    return '';
  }

  var checks = [
    { el: product, err: productErr, run: checkProduct, focus: function () { (product.value === 'custom' ? productCustom : product).focus(); } },
    { el: size, err: sizeErr, run: checkSize, focus: function () { (size.value === 'custom' ? sizeCustom : size).focus(); } },
    { el: qty, err: qtyErr, run: checkQty, focus: function () { qty.focus(); } },
    { el: nameEl, err: nameErr, run: checkName, focus: function () { nameEl.focus(); } },
    { el: phone, err: phoneErr, run: checkPhone, focus: function () { phone.focus(); } },
    { el: address, err: addressErr, run: checkAddress, focus: function () { address.focus(); } }
  ];

  function validateAll() {
    var first = null;
    for (var i = 0; i < checks.length; i++) {
      var c = checks[i];
      var msg = c.run();
      setError(c.el, c.err, msg);
      if (msg && !first) first = c;
    }
    return first;
  }

  function clearStatus() {
    status.textContent = '';
  }

  /* ---------- clipboard ---------- */

  function copySync(text) {
    var ok = false;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.style.fontSize = '16px';
    document.body.appendChild(ta);

    var sel = document.getSelection();
    var saved = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;

    try {
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }

    document.body.removeChild(ta);
    if (saved && sel) {
      try { sel.removeAllRanges(); sel.addRange(saved); } catch (e) {}
    }
    return ok;
  }

  function copyAsync(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    }
    return Promise.resolve(false);
  }

  function selectPreview() {
    var range = document.createRange();
    range.selectNodeContents(previewText);
    var sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  /* ---------- result states ---------- */

  function resetDone() {
    done.hidden = true;
    copyBtn.classList.remove('is-done');
    copyBtn.querySelector('.o-copy-main').textContent = '주문서 복사하고 오픈카톡 열기';
  }

  function showDone() {
    done.hidden = false;
    copyBtn.classList.add('is-done');
    copyBtn.querySelector('.o-copy-main').textContent = '주문서 복사 완료';
    clearStatus();
    if (done.scrollIntoView) {
      try { done.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  function openKakao() {
    var win = null;
    try { win = window.open(KAKAO_URL, '_blank', 'noopener'); } catch (e) { win = null; }
    return win;
  }

  /* ---------- main action ---------- */

  function runCopy(openAfter) {
    var first = validateAll();
    if (first) {
      status.textContent = '필수 항목을 확인해 주세요 — 표시된 칸을 채우면 주문서가 완성됩니다.';
      first.focus();
      if (first.el.scrollIntoView) {
        try { first.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      }
      return;
    }

    clearStatus();
    var text = buildText();
    var copied = copySync(text);

    if (copied) {
      if (openAfter) openKakao();
      showDone();
      showToast('주문서를 복사했습니다. 오픈카톡에 붙여넣어 주세요.');
      return;
    }

    copyAsync(text).then(function (ok) {
      if (ok) {
        if (openAfter) openKakao();
        showDone();
        showToast('주문서를 복사했습니다. 오픈카톡에 붙여넣어 주세요.');
      } else {
        status.textContent = '자동 복사가 되지 않았습니다. 아래 미리보기를 길게 눌러 직접 복사해 주세요.';
        selectPreview();
        done.hidden = false;
      }
    });
  }

  copyBtn.addEventListener('click', function () { runCopy(true); });

  againBtn.addEventListener('click', function () {
    var text = buildText();
    var copied = copySync(text);
    if (copied) {
      showToast('주문서를 다시 복사했습니다.');
      return;
    }
    copyAsync(text).then(function (ok) {
      if (ok) showToast('주문서를 다시 복사했습니다.');
      else { selectPreview(); showToast('미리보기를 길게 눌러 직접 복사해 주세요.'); }
    });
  });

  /* ---------- live behaviour ---------- */

  function syncCustom() {
    var isProductCustom = product.value === 'custom';
    productCustomWrap.hidden = !isProductCustom;
    if (isProductCustom) setError(product, productErr, '');

    var isSizeCustom = size.value === 'custom';
    sizeCustomWrap.hidden = !isSizeCustom;
    if (isSizeCustom) setError(size, sizeErr, '');
  }

  product.addEventListener('change', function () {
    setError(product, productErr, '');
    syncCustom();
    if (product.value === 'custom') { try { productCustom.focus(); } catch (e) {} }
    renderPreview();
  });
  size.addEventListener('change', function () {
    setError(size, sizeErr, '');
    syncCustom();
    if (size.value === 'custom') { try { sizeCustom.focus(); } catch (e) {} }
    renderPreview();
  });

  productCustom.addEventListener('input', function () { setError(product, productErr, ''); renderPreview(); });
  sizeCustom.addEventListener('input', function () { setError(size, sizeErr, ''); renderPreview(); });

  var steps = document.querySelectorAll('.o-step');
  for (var i = 0; i < steps.length; i++) {
    steps[i].addEventListener('click', function () {
      var step = parseInt(this.getAttribute('data-step'), 10) || 0;
      var n = parseInt(qty.value, 10);
      if (isNaN(n)) n = 1;
      n = n + step;
      if (n < 1) n = 1;
      if (n > 99) n = 99;
      qty.value = String(n);
      setError(qty, qtyErr, '');
      renderPreview();
    });
  }

  qty.addEventListener('input', function () { setError(qty, qtyErr, ''); renderPreview(); });
  qty.addEventListener('blur', function () {
    var n = parseInt(qty.value, 10);
    if (isNaN(n) || n < 1) { return; }
    if (n > 99) n = 99;
    qty.value = String(n);
    renderPreview();
  });

  nameEl.addEventListener('input', function () { setError(nameEl, nameErr, ''); renderPreview(); });
  phone.addEventListener('input', function () { setError(phone, phoneErr, ''); renderPreview(); });
  address.addEventListener('input', function () { setError(address, addressErr, ''); renderPreview(); });
  memo.addEventListener('input', renderPreview);

  var formEl = document.getElementById('orderForm');
  document.addEventListener('input', function (e) {
    if (e.target && e.target.form === formEl) resetDoneOnChange();
  });

  function resetDoneOnChange() {
    if (!done.hidden) { resetDone(); }
  }

  /* ---------- init ---------- */
  syncCustom();
  renderPreview();
})();
