/**
 * pos.js - موديول الكاشير والتصوير والبيع السريع (POS & Quick Sales)
 * المرحلة 2 - تغطية المتطلبات: FR-1.1, FR-1.2, FR-1.3, FR-1.4 وحالة الاستخدام UC-02
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const POS = {
        cart: [],
        currentCategory: 'all',
        searchQuery: '',
        clientSearchQuery: '',
        selectedPaymentMethod: 'كاش',
        selectedClientId: '',
        paidAmountInput: 0,
        cashTendered: '',
        manualDiscount: 0,
        heldCarts: [],
        quickExpenseCategories: ['ورق تصوير', 'حبر وصيانة', 'إنترنت وكهرباء', 'نثريات وضيافة', 'أخرى'],
        quickExpenseCategoryResults: [],
        quickFawryApplicationResults: [],
        keydownHandlerAttached: false,

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'pos') {
                    this.render();
                }
            });

            // إغلاق قائمة البحث عند النقر بالخارج
            document.addEventListener('click', (e) => {
                const list = document.getElementById('clientSearchResultsList');
                const input = document.getElementById('clientSearchInput');
                if (list && input && !list.contains(e.target) && e.target !== input) {
                    list.classList.add('hidden');
                }
                const expenseCategoryWrapper = document.getElementById('posQuickExpenseCategorySearchWrapper');
                const expenseCategoryResults = document.getElementById('posQuickExpenseCategoryResults');
                if (expenseCategoryWrapper && expenseCategoryResults && !expenseCategoryWrapper.contains(e.target)) expenseCategoryResults.classList.add('hidden');
                const fawryApplicationWrapper = document.getElementById('posQuickFawryApplicationSearchWrapper');
                const fawryApplicationResults = document.getElementById('posQuickFawryApplicationResults');
                if (fawryApplicationWrapper && fawryApplicationResults && !fawryApplicationWrapper.contains(e.target)) fawryApplicationResults.classList.add('hidden');
            });

            if (!this.keydownHandlerAttached) {
                document.addEventListener('keydown', e => {
                    if (!e.ctrlKey || e.key !== 'Enter' || window.App.router?.currentView !== 'pos' || this.cart.length === 0) return;
                    const modalIds = ['posQuickClientModal', 'posQuickExpenseModal', 'posQuickFawryModal', 'openShiftModal'];
                    const modalOpen = modalIds.some(id => {
                        const modal = document.getElementById(id);
                        return modal && !modal.classList.contains('hidden');
                    });
                    if (modalOpen) return;
                    e.preventDefault();
                    this.completeCheckout();
                });
                this.keydownHandlerAttached = true;
            }
        },

        openQuickApplication: function () {
            const router = window.App.router;
            if (!router) return;
            router.navigate('applications');
            let attempts = 0;
            const openModalWhenReady = () => {
                const modal = document.getElementById('newApplicationModal');
                if (router.currentView === 'applications' && modal) {
                    window.App.Applications?.showNewAppModal();
                    return;
                }
                attempts++;
                if (attempts < 40) window.setTimeout(openModalWhenReady, 25);
            };
            window.setTimeout(openModalWhenReady, 0);
        },

        openQuickCv: function () {
            const router = window.App.router;
            if (!router) return;
            router.navigate('cv');
            let attempts = 0;
            const openModalWhenReady = () => {
                const modal = document.getElementById('newCvModal');
                if (router.currentView === 'cv' && modal) {
                    window.App.CV?.showNewCvModal();
                    return;
                }
                attempts++;
                if (attempts < 40) window.setTimeout(openModalWhenReady, 25);
            };
            window.setTimeout(openModalWhenReady, 0);
        },

        // إضافة صنف للسلة
        addToCart: function (productId) {
            const currentShift = window.App.Store.get('currentShift');
            if (!currentShift || currentShift.status !== 'open') {
                window.App.showToast('لا يمكن إجراء بيع والوردية مغلقة. يرجى فتح وردية أولاً.', 'error');
                return;
            }

            const products = window.App.Store.get('products') || [];
            const product = products.find(p => p.id === productId);
            if (!product) return;

            // التحقق من المخزون للأدوات المكتبية (غير الخدمات)
            if (!product.isService && product.stock <= 0) {
                window.App.showToast(`عفواً، لقد نفدت كمية ${product.name} من المخزن!`, 'error');
                return;
            }

            const existingIndex = this.cart.findIndex(item => item.id === productId);
            if (existingIndex > -1) {
                // إذا كان منتج غير خدمة، نتحقق من ألا يتجاوز المخزون
                if (!product.isService && this.cart[existingIndex].qty >= product.stock) {
                    window.App.showToast(`الكمية المتاحة في المخزن فقط هي ${product.stock}`, 'error');
                    return;
                }
                this.cart[existingIndex].qty += 1;
                this.cart[existingIndex].total = this.cart[existingIndex].qty * this.cart[existingIndex].customUnitPrice;
            } else {
                this.cart.push({
                    id: product.id,
                    name: product.name,
                    code: product.code,
                    isService: product.isService,
                    unitPrice: product.sellPrice,
                    customUnitPrice: product.sellPrice,
                    qty: 1,
                    total: product.sellPrice
                });
            }

            this.render();
        },

        // تعديل كمية صنف
        updateQty: function (productId, delta) {
            const item = this.cart.find(i => i.id === productId);
            if (!item) return;

            const products = window.App.Store.get('products') || [];
            const prod = products.find(p => p.id === productId);

            const newQty = item.qty + delta;
            if (newQty <= 0) {
                this.removeFromCart(productId);
                return;
            }

            // فحص المخزون للأدوات المكتبية
            if (prod && !prod.isService && newQty > prod.stock) {
                window.App.showToast(`أقصى كمية متاحة في المخزن هي ${prod.stock}`, 'error');
                return;
            }

            item.qty = newQty;
            item.total = item.qty * item.customUnitPrice;
            this.render();
        },

        onQtyInput: function (productId, rawVal) {
            const item = this.cart.find(entry => entry.id === productId);
            if (!item) return;

            const value = Number(rawVal);
            if (!Number.isInteger(value) || value < 1 || value > 10000) return;

            const product = (window.App.Store.get('products') || []).find(entry => entry.id === productId);
            if (!item.isService && (!product || value > Number(product.stock || 0))) return;

            item.qty = value;
            item.total = item.qty * item.customUnitPrice;
            const lineTotal = document.getElementById(`posLineTotal-${safeId(item.id)}`);
            if (lineTotal) {
                if (lineTotal.tagName === 'INPUT') lineTotal.value = item.total;
                else lineTotal.textContent = `${item.total} ج.م`;
            }
            this.updateTotalsDOM();
        },

        commitQty: function (productId, rawVal) {
            const item = this.cart.find(entry => entry.id === productId);
            if (!item) return;

            const product = (window.App.Store.get('products') || []).find(entry => entry.id === productId);
            const maxAllowed = item.isService
                ? 10000
                : Math.min(10000, Math.max(1, Math.floor(Number(product?.stock) || 0)));
            const requested = Number(rawVal);
            let nextQty = requested;
            if (!Number.isInteger(requested) || requested < 1 || requested > 10000) {
                nextQty = Number.isFinite(requested) ? Math.min(maxAllowed, Math.max(1, Math.trunc(requested))) : item.qty;
                window.App.showToast('أدخل كمية صحيحة بين 1 والحد المتاح', 'error');
            } else if (!item.isService && requested > Number(product?.stock || 0)) {
                nextQty = maxAllowed;
                window.App.showToast(`المخزون المتاح لهذا الصنف هو ${maxAllowed} فقط`, 'error');
            }

            item.qty = nextQty;
            item.total = item.qty * item.customUnitPrice;
            this.render();
        },

        // تعديل السعر يدوياً لخدمات التصوير والطباعة (FR-1.2)
        updateServiceTotal: function (productId, newTotal) {
            const item = this.cart.find(i => i.id === productId);
            if (!item) return;

            const val = parseFloat(newTotal);
            if (isNaN(val) || val < 0) return;

            item.total = val;
            item.customUnitPrice = item.qty > 0 ? (val / item.qty) : val;
            this.render();
        },

        // حذف صنف من السلة
        removeFromCart: function (productId) {
            this.cart = this.cart.filter(i => i.id !== productId);
            this.render();
        },

        // تفريغ السلة
        clearCart: function () {
            this.cart = [];
            this.manualDiscount = 0;
            this.selectedPaymentMethod = 'كاش';
            this.selectedClientId = '';
            this.clientSearchQuery = '';
            this.paidAmountInput = 0;
            this.cashTendered = '';
            this.render();
        },

        holdCurrentCart: function () {
            if (!this.cart.length) return;
            const now = new Date();
            this.heldCarts.unshift({
                id: safeId(`hold_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`),
                cart: JSON.parse(JSON.stringify(this.cart)),
                manualDiscount: this.manualDiscount,
                selectedPaymentMethod: this.selectedPaymentMethod,
                selectedClientId: this.selectedClientId,
                paidAmountInput: this.paidAmountInput,
                cashTendered: this.cashTendered,
                heldAt: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
                total: this.getCartSummary().total
            });
            this.cart = [];
            this.manualDiscount = 0;
            this.selectedPaymentMethod = 'كاش';
            this.selectedClientId = '';
            this.clientSearchQuery = '';
            this.paidAmountInput = 0;
            this.cashTendered = '';
            this.render();
            window.App.showToast('تم تعليق الفاتورة مؤقتاً، يمكنك خدمة العميل التالي', 'success');
        },

        restoreHeldCart: function (holdId) {
            const heldCart = this.heldCarts.find(entry => entry.id === holdId);
            if (!heldCart) return;
            if (this.cart.length && !confirm('استرجاع هذه الفاتورة سيستبدل السلة الحالية. هل تريد المتابعة؟')) return;

            this.cart = JSON.parse(JSON.stringify(heldCart.cart));
            this.manualDiscount = heldCart.manualDiscount;
            this.selectedPaymentMethod = heldCart.selectedPaymentMethod;
            this.selectedClientId = heldCart.selectedClientId;
            this.paidAmountInput = heldCart.paidAmountInput;
            this.cashTendered = heldCart.cashTendered || '';
            this.clientSearchQuery = '';
            this.heldCarts = this.heldCarts.filter(entry => entry.id !== holdId);
            this.render();
        },

        deleteHeldCart: function (holdId) {
            this.heldCarts = this.heldCarts.filter(entry => entry.id !== holdId);
            this.render();
        },

        // تطبيق خصم يدوي فوري دون إعادة رسم الشاشة للحفاظ على الـ Focus
        applyDiscount: function (amount) {
            this.manualDiscount = Math.max(0, parseFloat(amount) || 0);
            this.updateTotalsDOM();
        },

        // إدخال المبلغ المسدد نقداً دون إعادة رسم الشاشة للحفاظ على الـ Focus
        onPaidAmountInput: function (val) {
            this.paidAmountInput = parseFloat(val) || 0;
            this.updateTotalsDOM();
        },

        onCashTenderedInput: function (rawVal) {
            this.cashTendered = rawVal == null ? '' : String(rawVal);
            this.updateTotalsDOM();
        },

        setCashTendered: function (amount) {
            this.cashTendered = String(amount);
            const input = document.getElementById('posCashTenderedInput');
            if (input) input.value = this.cashTendered;
            this.updateTotalsDOM();
            input?.focus();
        },

        setCashTenderedToTotal: function () {
            this.setCashTendered(this.getCartSummary().total.toFixed(1));
        },

        getCashChangeSummary: function (total) {
            const hasCashTendered = String(this.cashTendered).trim() !== '';
            const tendered = hasCashTendered ? Number(this.cashTendered) : 0;
            if (!hasCashTendered || !Number.isFinite(tendered) || tendered <= 0) {
                return { text: 'أدخل المبلغ المدفوع لحساب الباقي فوراً', className: 'text-[10px] text-slate-500' };
            }
            if (tendered >= total) {
                return { text: `الباقي للعميل: ${(tendered - total).toFixed(1)} ج.م`, className: 'text-[11px] font-bold text-emerald-700' };
            }
            return { text: `ناقص من العميل: ${(total - tendered).toFixed(1)} ج.م`, className: 'text-[11px] font-bold text-red-700' };
        },

        // تحديث إجماليات السلة في الـ DOM مباشرة
        updateTotalsDOM: function () {
            const summary = this.getCartSummary();
            const subtotalEl = document.getElementById('posSubtotalDisplay');
            const totalEl = document.getElementById('posTotalDisplay');
            const checkoutBtnSpan = document.getElementById('posCheckoutBtnText');
            const remainingDebtEl = document.getElementById('posRemainingDebtDisplay');
            const paidInputEl = document.getElementById('posPaidAmountInput');
            const changeDueEl = document.getElementById('posChangeDueDisplay');

            if (subtotalEl) subtotalEl.textContent = summary.subtotal.toFixed(1) + ' ج.م';
            if (totalEl) totalEl.textContent = summary.total.toFixed(1) + ' ج.م';
            if (checkoutBtnSpan) checkoutBtnSpan.textContent = `إتمام عملية البيع (${summary.total.toFixed(1)} ج.م)`;

            if (remainingDebtEl) {
                const paid = paidInputEl ? (parseFloat(paidInputEl.value) || 0) : (this.paidAmountInput || 0);
                const debt = Math.max(0, summary.total - paid);
                remainingDebtEl.textContent = debt.toFixed(1) + ' ج.م';
            }

            if (changeDueEl) {
                const changeSummary = this.getCashChangeSummary(summary.total);
                changeDueEl.textContent = changeSummary.text;
                changeDueEl.className = changeSummary.className;
            }
        },

        // الحسابات المالية للسلة
        getCartSummary: function () {
            const subtotal = this.cart.reduce((sum, item) => sum + item.total, 0);
            const discount = Math.min(this.manualDiscount, subtotal);
            const total = Math.max(0, subtotal - discount);
            return { subtotal, discount, total };
        },

        // معالجة البحث الفوري الذكي (FR-1.1: باركود + كود مختصر + اسم)
        handleSearch: function (query) {
            this.searchQuery = query || '';
            this.renderProductsList();
        },

        // إضافة صنف بالباركود أو الكود عند الضغط على Enter في حقل البحث
        handleSearchEnter: function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const q = window.App.Search.normalize(this.searchQuery);
                if (!q) return;

                const products = window.App.Store.get('products') || [];
                const normalizedCode = value => window.App.Search.normalize(value);
                const categoryProducts = products.filter(p =>
                    (this.currentCategory !== 'print' || p.isService) &&
                    (this.currentCategory !== 'stationery' || !p.isService)
                );
                const exactMatch = categoryProducts.find(p =>
                    (p.code && normalizedCode(p.code) === q) ||
                    (p.barcode && normalizedCode(p.barcode) === q)
                );
                const matches = window.App.Search.filterAndSort(categoryProducts, q, p => [p.code, p.barcode, p.name, p.category]);
                const match = exactMatch || matches[0];

                if (match) {
                    this.searchQuery = '';
                    const searchInput = document.getElementById('posSearchInput');
                    if (searchInput) searchInput.value = '';
                    this.addToCart(match.id);
                    document.getElementById('posSearchInput')?.focus();
                    window.App.showToast(`تمت إضافة: ${match.name}`, 'success');
                } else {
                    window.App.showToast('لم يتم العثور على صنف يطابق هذا الكود أو الاسم', 'error');
                }
            }
        },

        // معالجة البحث السريع والحي عن العميل
        onClientSearchInput: function (val) {
            this.clientSearchQuery = val;
            this.renderClientSearchDropdown();
        },

        onClientSearchKeyDown: function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const q = window.App.Search.normalize(this.clientSearchQuery);
                if (!q) return;

                const clients = window.App.Store.get('clients') || [];
                const normalizedFields = c => [c.name, c.phone, c.email, c.nationalId];
                const match = window.App.Search.filterAndSort(clients, q, normalizedFields)[0];

                if (match) {
                    this.selectClient(match.id);
                } else {
                    this.quickCreateClientInline();
                }
            }
        },

        selectClient: function (clientId) {
            this.selectedClientId = clientId;
            this.clientSearchQuery = '';
            this.render();
        },

        clearSelectedClient: function () {
            this.selectedClientId = '';
            this.clientSearchQuery = '';
            this.render();
        },

        // إضافة تلقائية وسريعة لعميل جديد بمجرد كتابة اسمه
        quickCreateClientInline: function () {
            const trimmed = (this.clientSearchQuery || '').trim();
            if (!trimmed) return;

            let clientName = trimmed;
            let clientPhone = '';
            if (/^[0-9+]{8,15}$/.test(trimmed)) {
                clientPhone = trimmed;
                clientName = 'عميل ' + trimmed;
            }

            const newClient = window.App.Store.createQuickClient(clientName, clientPhone);
            this.selectedClientId = newClient.id;
            this.clientSearchQuery = '';
            window.App.showToast(`تمت إضافة العميل الجديد "${newClient.name}" تلقائياً وحفظه بالسيستم`, 'success');
            this.render();
        },

        renderClientSearchDropdown: function () {
            const container = document.getElementById('clientSearchResultsList');
            if (!container) return;

            const clients = window.App.Store.get('clients') || [];
            const q = window.App.Search.normalize(this.clientSearchQuery);
            const matches = window.App.Search.filterAndSort(clients, q, c => [c.name, c.phone, c.email, c.nationalId]);

            let html = '';

            if (q) {
                const exactMatch = clients.find(c => [c.name, c.phone, c.email, c.nationalId]
                    .some(value => value && window.App.Search.normalize(value).replace(/\s/g, '') === q.replace(/\s/g, '')));
                if (!exactMatch) {
                    html += `
                        <div onclick="window.App.POS.quickCreateClientInline()"
                            class="p-2.5 bg-emerald-50 hover:bg-emerald-100 border-b border-emerald-200 text-emerald-900 cursor-pointer flex items-center justify-between transition group font-medium text-xs">
                            <div class="flex items-center gap-1.5">
                                <i class="fa-solid fa-user-plus text-emerald-700 text-xs"></i>
                                <span>إضافة <strong>"${esc(this.clientSearchQuery)}"</strong> كعميل جديد تلقائياً</span>
                            </div>
                            <span class="text-[10px] bg-emerald-200 text-emerald-900 px-1.5 py-0.5 rounded font-bold">إضافة وحفظ</span>
                        </div>
                    `;
                }
            }

            if (matches.length > 0) {
                html += matches.map(c => `
                    <div onclick="window.App.POS.selectClient('${safeId(c.id)}')"
                        class="p-2 hover:bg-slate-100 cursor-pointer border-b border-slate-100 flex items-center justify-between text-xs transition">
                        <div>
                            <div class="font-bold text-slate-800">${esc(c.name)}</div>
                            <div class="text-[10px] text-slate-500 font-mono">${esc(c.phone || 'بدون هاتف')}</div>
                        </div>
                        <div class="text-left font-mono text-[11px] ${c.totalDebt > 0 ? 'text-amber-800 font-bold' : 'text-slate-400'}">
                            ${c.totalDebt > 0 ? `عليه: ${esc(c.totalDebt)} ج.م` : 'خالص'}
                        </div>
                    </div>
                `).join('');
            } else if (!q) {
                html += `<div class="p-3 text-center text-slate-400 text-xs">ابحث بالاسم أو رقم التليفون، أو اكتب اسماً جديداً...</div>`;
            }

            container.innerHTML = html;
            container.classList.remove('hidden');
        },

        showQuickExpenseModal: function () {
            const modal = document.getElementById('posQuickExpenseModal');
            if (modal) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                document.getElementById('posQuickExpenseCategorySearch')?.focus();
            }
        },

        showQuickFawryModal: function () {
            const modal = document.getElementById('posQuickFawryModal');
            if (modal) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                document.getElementById('posQuickFawryApplicationSearch')?.focus();
            }
        },

        closeQuickExpenseModal: function () {
            const modal = document.getElementById('posQuickExpenseModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        closeQuickFawryModal: function () {
            const modal = document.getElementById('posQuickFawryModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        onQuickFawryAppChange: function (appId) {
            const app = (window.App.Store.get('applications') || []).find(entry => entry.id === appId);
            if (!app) return;
            const clientInput = document.getElementById('posQuickFawryClient');
            const serviceInput = document.getElementById('posQuickFawryService');
            if (clientInput) clientInput.value = app.clientName || '';
            if (serviceInput && !serviceInput.value.trim()) serviceInput.value = app.competitionTitle || '';
        },

        onQuickExpenseCategorySearch: function (query) {
            const results = document.getElementById('posQuickExpenseCategoryResults');
            if (!results) return;
            this.quickExpenseCategoryResults = window.App.Search.filterAndSort(
                this.quickExpenseCategories,
                query,
                category => [category]
            );
            results.innerHTML = this.quickExpenseCategoryResults.length
                ? this.quickExpenseCategoryResults.map((category, index) => `
                    <button type="button" onmousedown="event.preventDefault()" onclick="window.App.POS.selectQuickExpenseCategory(${index})" class="w-full text-right px-3 py-2 hover:bg-blue-50 border-b border-slate-100 last:border-b-0">${esc(category)}</button>
                `).join('')
                : '<div class="px-3 py-2 text-slate-400">لا توجد بنود مطابقة</div>';
            results.classList.remove('hidden');
        },

        onQuickExpenseCategoryInput: function (query) {
            const select = document.getElementById('posQuickExpenseCategory');
            if (select && query !== select.value) select.value = '';
            this.onQuickExpenseCategorySearch(query);
        },

        onQuickExpenseCategoryKeyDown: function (event) {
            if (event.key !== 'Enter' || !this.quickExpenseCategoryResults.length) return;
            event.preventDefault();
            this.selectQuickExpenseCategory(0);
        },

        selectQuickExpenseCategory: function (index) {
            const category = this.quickExpenseCategoryResults[Number(index)];
            if (!category) return;
            const select = document.getElementById('posQuickExpenseCategory');
            const search = document.getElementById('posQuickExpenseCategorySearch');
            if (select) select.value = category;
            if (search) search.value = category;
            document.getElementById('posQuickExpenseCategoryResults')?.classList.add('hidden');
        },

        onQuickFawryApplicationSearch: function (query) {
            const results = document.getElementById('posQuickFawryApplicationResults');
            if (!results) return;
            const applications = window.App.Store.get('applications') || [];
            this.quickFawryApplicationResults = window.App.Search.filterAndSort(applications, query, app => [
                app.id, app.clientName, app.phone, app.email, app.competitionTitle, app.currentStageName, app.status
            ]);
            const normalizedQuery = window.App.Search.normalize(query);
            const showUnlinked = !normalizedQuery || window.App.Search.scoreMatch(normalizedQuery, ['بدون ربط بطلب']) > 0;
            results.innerHTML = `${showUnlinked ? '<button type="button" onmousedown="event.preventDefault()" onclick="window.App.POS.selectQuickFawryApplication(-1)" class="w-full text-right px-3 py-2 hover:bg-blue-50 border-b border-slate-100 font-medium">بدون ربط بطلب</button>' : ''}${this.quickFawryApplicationResults.length
                ? this.quickFawryApplicationResults.map((app, index) => `
                    <button type="button" onmousedown="event.preventDefault()" onclick="window.App.POS.selectQuickFawryApplication(${index})" class="w-full text-right px-3 py-2 hover:bg-blue-50 border-b border-slate-100 last:border-b-0">
                        <span class="block font-semibold text-slate-800">#${esc(app.id)} — ${esc(app.clientName || 'بدون اسم')}</span>
                        <span class="block text-[10px] text-slate-500">${esc(app.competitionTitle || 'طلب تقديم')}${app.phone ? ` · ${esc(app.phone)}` : ''}</span>
                    </button>
                `).join('')
                : (!showUnlinked ? '<div class="px-3 py-2 text-slate-400">لا توجد طلبات مطابقة</div>' : '')}`;
            results.classList.remove('hidden');
        },

        onQuickFawryApplicationInput: function (query) {
            const select = document.getElementById('posQuickFawryApplication');
            const selectedApp = (window.App.Store.get('applications') || []).find(app => app.id === select?.value);
            const expectedText = selectedApp ? `#${selectedApp.id} — ${selectedApp.clientName || ''}` : (select?.value ? 'بدون ربط بطلب' : '');
            if (select && query !== expectedText) select.value = '';
            this.onQuickFawryApplicationSearch(query);
        },

        onQuickFawryApplicationKeyDown: function (event) {
            if (event.key !== 'Enter') return;
            const query = window.App.Search.normalize(document.getElementById('posQuickFawryApplicationSearch')?.value || '');
            if (query.startsWith(window.App.Search.normalize('بدون ربط'))) {
                event.preventDefault();
                this.selectQuickFawryApplication(-1);
                return;
            }
            if (!this.quickFawryApplicationResults.length) return;
            event.preventDefault();
            this.selectQuickFawryApplication(0);
        },

        selectQuickFawryApplication: function (index) {
            const app = Number(index) < 0 ? null : this.quickFawryApplicationResults[Number(index)];
            if (Number(index) >= 0 && !app) return;
            const select = document.getElementById('posQuickFawryApplication');
            const search = document.getElementById('posQuickFawryApplicationSearch');
            if (select) select.value = app ? app.id : '';
            if (search) search.value = app ? `#${app.id} — ${app.clientName || ''}` : 'بدون ربط بطلب';
            document.getElementById('posQuickFawryApplicationResults')?.classList.add('hidden');
            this.onQuickFawryAppChange(app ? app.id : '');
        },

        handleQuickExpense: function (e) {
            e.preventDefault();
            const form = e.currentTarget;
            const submitButton = e.submitter || form.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;
            try {
                const category = document.getElementById('posQuickExpenseCategory').value;
                if (!category) throw new Error('اختر بند المصروف من نتائج البحث');
                window.App.Store.addExpense({
                    category,
                    title: document.getElementById('posQuickExpenseTitle').value.trim(),
                    amount: document.getElementById('posQuickExpenseAmount').value
                });
                this.closeQuickExpenseModal();
                window.App.showToast('تم تسجيل المصروف وتحديث الدرج', 'success');
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تسجيل المصروف', 'error');
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        },

        handleQuickFawry: function (e) {
            e.preventDefault();
            const form = e.currentTarget;
            const submitButton = e.submitter || form.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;
            try {
                const appId = document.getElementById('posQuickFawryApplication').value;
                const app = (window.App.Store.get('applications') || []).find(entry => entry.id === appId);
                const clientName = document.getElementById('posQuickFawryClient').value.trim();
                const serviceName = document.getElementById('posQuickFawryService').value.trim();
                window.App.Store.addFawryRemittance({
                    applicationId: app ? app.id : '',
                    clientName: clientName || app?.clientName || 'عميل فوري',
                    serviceName: serviceName || app?.competitionTitle || 'رسوم جهات حكومية',
                    amount: document.getElementById('posQuickFawryAmount').value
                });
                this.closeQuickFawryModal();
                window.App.showToast('تم تسجيل توريد فوري وتحديث الدرج', 'success');
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تسجيل توريد فوري', 'error');
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        },

        renderQuickFinanceModals: function () {
            const applications = window.App.Store.get('applications') || [];
            return `
                <div id="posQuickExpenseModal" class="fixed inset-0 bg-slate-900/40 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                    <div class="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                        <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                            <h4 class="text-sm font-bold text-slate-900">مصروف سريع من الدرج</h4>
                            <button type="button" onclick="window.App.POS.closeQuickExpenseModal()" class="text-slate-400 hover:text-slate-600" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
                        </div>
                        <form onsubmit="window.App.POS.handleQuickExpense(event)" class="space-y-3 text-xs">
                            <div id="posQuickExpenseCategorySearchWrapper" class="relative">
                <label for="posQuickExpenseCategorySearch" class="block font-semibold text-slate-700 mb-1">البند</label>
                                <input id="posQuickExpenseCategorySearch" type="search" autocomplete="off" value="${esc(this.quickExpenseCategories[0])}" onfocus="this.select(); window.App.POS.onQuickExpenseCategorySearch('')" oninput="window.App.POS.onQuickExpenseCategoryInput(this.value)" onkeydown="window.App.POS.onQuickExpenseCategoryKeyDown(event)" placeholder="ابحث عن بند المصروف..." class="w-full p-2 bg-slate-50 border border-slate-300 rounded">
                                <div id="posQuickExpenseCategoryResults" class="hidden absolute inset-x-0 top-full z-20 mt-1 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"></div>
                                <select id="posQuickExpenseCategory" class="hidden" aria-hidden="true" tabindex="-1">${this.quickExpenseCategories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('')}</select>
                            </div>
                            <div>
                                <label for="posQuickExpenseTitle" class="block font-semibold text-slate-700 mb-1">البيان</label>
                                <input id="posQuickExpenseTitle" type="text" required maxlength="160" class="w-full p-2 bg-slate-50 border border-slate-300 rounded" placeholder="اكتب تفاصيل المصروف">
                            </div>
                            <div>
                                <label for="posQuickExpenseAmount" class="block font-semibold text-slate-700 mb-1">المبلغ (ج.م)</label>
                                <input id="posQuickExpenseAmount" type="number" min="0.5" max="1000000" step="0.5" required class="w-full p-2 bg-slate-50 border border-slate-300 rounded font-mono">
                            </div>
                            <div class="flex gap-2 pt-1">
                                <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded">تسجيل المصروف</button>
                                <button type="button" onclick="window.App.POS.closeQuickExpenseModal()" class="px-4 py-2 border border-slate-300 rounded text-slate-600">إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div id="posQuickFawryModal" class="fixed inset-0 bg-slate-900/40 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                    <div class="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                        <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                            <h4 class="text-sm font-bold text-slate-900">توريد فوري سريع</h4>
                            <button type="button" onclick="window.App.POS.closeQuickFawryModal()" class="text-slate-400 hover:text-slate-600" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
                        </div>
                        <form onsubmit="window.App.POS.handleQuickFawry(event)" class="space-y-3 text-xs">
                            <div id="posQuickFawryApplicationSearchWrapper" class="relative">
                                <label for="posQuickFawryApplicationSearch" class="block font-semibold text-slate-700 mb-1">ربط بطلب تقديم (اختياري)</label>
                                <input id="posQuickFawryApplicationSearch" type="search" autocomplete="off" onfocus="window.App.POS.onQuickFawryApplicationSearch(this.value)" oninput="window.App.POS.onQuickFawryApplicationInput(this.value)" onkeydown="window.App.POS.onQuickFawryApplicationKeyDown(event)" placeholder="ابحث بكود الطلب أو اسم العميل أو المسابقة..." class="w-full p-2 bg-slate-50 border border-slate-300 rounded">
                                <div id="posQuickFawryApplicationResults" class="hidden absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"></div>
                                <select id="posQuickFawryApplication" class="hidden" aria-hidden="true" tabindex="-1"><option value="">بدون ربط بطلب</option>${applications.map(app => `<option value="${esc(safeId(app.id))}">#${esc(app.id)} — ${esc(app.clientName)} (${esc(app.competitionTitle)})</option>`).join('')}</select>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div><label for="posQuickFawryClient" class="block font-semibold text-slate-700 mb-1">اسم العميل</label><input id="posQuickFawryClient" type="text" maxlength="120" class="w-full p-2 bg-slate-50 border border-slate-300 rounded"></div>
                                <div><label for="posQuickFawryService" class="block font-semibold text-slate-700 mb-1">بيان الرسوم</label><input id="posQuickFawryService" type="text" required maxlength="160" class="w-full p-2 bg-slate-50 border border-slate-300 rounded"></div>
                            </div>
                            <div>
                                <label for="posQuickFawryAmount" class="block font-semibold text-slate-700 mb-1">المبلغ (ج.م)</label>
                                <input id="posQuickFawryAmount" type="number" min="0.5" max="1000000" step="0.5" required class="w-full p-2 bg-slate-50 border border-slate-300 rounded font-mono">
                            </div>
                            <div class="flex gap-2 pt-1">
                                <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded">تسجيل التوريد</button>
                                <button type="button" onclick="window.App.POS.closeQuickFawryModal()" class="px-4 py-2 border border-slate-300 rounded text-slate-600">إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>
            `;
        },

        voidSale: function (saleId) {
            const sale = (window.App.Store.get('sales') || []).find(item => item.id === saleId);
            if (!sale) {
                window.App.showToast('الفاتورة غير موجودة', 'error');
                return;
            }
            if (!confirm(`إلغاء الفاتورة #${sale.id} وإرجاع الأصناف إلى المخزن؟ لا يمكن التراجع عن هذا الإجراء.`)) return;
            try {
                window.App.Store.voidSale(saleId);
                window.App.showToast(`تم إلغاء الفاتورة #${sale.id} وعكس أثرها المالي والمخزني`, 'success');
                this.render();
            } catch (error) {
                window.App.showToast(error.message || 'تعذر إلغاء الفاتورة', 'error');
            }
        },

        // إتمام عملية البيع (FR-1.3, FR-1.4, UC-02)
        completeCheckout: function () {
            if (this.cart.length === 0) {
                window.App.showToast('السلة فارغة! أضف أصنافاً أولاً', 'error');
                return;
            }

            const currentShift = window.App.Store.get('currentShift');
            if (!currentShift || currentShift.status !== 'open') {
                window.App.showToast('لا توجد وردية مفتوحة للدرج!', 'error');
                return;
            }

            const { subtotal, discount, total } = this.getCartSummary();
            const method = this.selectedPaymentMethod;

            let paidAmount = total;
            let remainingDebt = 0;
            let clientName = null;

            // في حالة الآجل أو الدفع الجزئي
            if (method === 'آجل' || method === 'دفع جزئي') {
                // إذا لم يكن العميل محدداً، لكن الموظف كتب اسماً في خانة البحث ولم يضغط "إضافة"
                if (!this.selectedClientId && this.clientSearchQuery.trim()) {
                    const autoClient = window.App.Store.createQuickClient(this.clientSearchQuery.trim());
                    this.selectedClientId = autoClient.id;
                    clientName = autoClient.name;
                    window.App.showToast(`تم تسجيل العميل "${clientName}" تلقائياً في النظام`, 'info');
                }

                if (!this.selectedClientId) {
                    window.App.showToast('يجب اختيار أو كتابة اسم العميل لتسجيل المديونية (الآجل) على حسابه', 'error');
                    return;
                }
                const clients = window.App.Store.get('clients') || [];
                const client = clients.find(c => c.id === this.selectedClientId);
                if (!client) {
                    window.App.showToast('العميل المحدد غير موجود', 'error');
                    return;
                }
                clientName = client.name;
                paidAmount = Math.max(0, parseFloat(this.paidAmountInput) || 0);
                remainingDebt = Math.max(0, total - paidAmount);
            }

            try {
                const sale = window.App.Store.recordSale({
                    items: JSON.parse(JSON.stringify(this.cart)),
                    subtotal,
                    discount,
                    total,
                    paymentMethod: method,
                    paidAmount,
                    remainingDebt,
                    clientId: this.selectedClientId || null,
                    clientName: clientName
                });

                window.App.showToast(
                    `تم تسجيل الفاتورة #${sale.id} بنجاح بمبلغ ${total} ج.م (${method})`,
                    'success'
                );

                this.clearCart();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // فتح نافذة منبثقة سريعة لإضافة عميل جديد
        showQuickClientModal: function () {
            const modal = document.getElementById('posQuickClientModal');
            if (modal) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeQuickClientModal: function () {
            const modal = document.getElementById('posQuickClientModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        saveQuickClient: function (e) {
            e.preventDefault();
            const name = document.getElementById('quickClientName').value.trim();
            const phone = document.getElementById('quickClientPhone').value.trim();
            const natId = document.getElementById('quickClientNationalId').value.trim();

            if (!name) {
                window.App.showToast('اسم العميل مطلوب', 'error');
                return;
            }

            const newClient = window.App.Store.createQuickClient(name, phone, natId);
            this.selectedClientId = newClient.id;
            this.closeQuickClientModal();
            window.App.showToast(`تم إنشاء ملف العميل: ${newClient.name}`, 'success');
            this.render();
        },

        // رسم شاشة الـ POS بالكامل
        render: function () {
            const container = document.getElementById('view-pos');
            if (!container) return;

            const currentShift = window.App.Store.get('currentShift');
            const currentUser = window.App.Store.get('currentUser');

            // إذا لم يكن هناك وردية مفتوحة
            if (!currentShift || currentShift.status !== 'open') {
                container.innerHTML = `
                    <div class="max-w-xl mx-auto my-12 bg-white rounded-xl border border-slate-200 p-8 text-center">
                        <div class="w-12 h-12 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center text-xl mx-auto mb-3">
                            <i class="fa-solid fa-lock"></i>
                        </div>
                        <h3 class="text-base font-bold text-slate-900 mb-1">الوردية مغلقة حالياً</h3>
                        <p class="text-xs text-slate-500 max-w-sm mx-auto mb-5">
                            لا يمكن استخدام شاشة الكاشير والبيع السريع إلا بعد فتح وردية وتحديد عهدة الفكة بالدرج لضبط الحسابات.
                        </p>
                        ${currentUser ? `
                            <button onclick="window.App.Auth.showOpenShiftModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-lg text-xs transition inline-flex items-center gap-2">
                                <i class="fa-solid fa-key"></i>
                                <span>فتح وردية جديدة للدرج</span>
                            </button>
                        ` : `
                            <button onclick="window.App.router.navigate('auth')" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-lg text-xs transition inline-flex items-center gap-2">
                                <span>تسجيل الدخول أولاً</span>
                            </button>
                        `}
                    </div>
                `;
                return;
            }

            const { subtotal, discount, total } = this.getCartSummary();
            const clients = window.App.Store.get('clients') || [];
            const sales = window.App.Store.get('sales') || [];
            const currentShiftSales = sales.filter(s => s.shiftId === currentShift.id);

            container.innerHTML = `
                <!-- شاشة الكاشير الرئيسية: تقسيم احترافي مريح (يمين كتالوج وبحث - يسار سلة وتحصيل) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

                    <!-- العمود الأيمن: البحث السريع + أزرار الخدمات الشائعة + قائمة المنتجات (8 أعمدة) -->
                    <div class="lg:col-span-7 xl:col-span-8 space-y-4">
                        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                            <button type="button" onclick="window.App.POS.showQuickExpenseModal()" class="w-full sm:w-auto bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 px-3 py-2 rounded-lg text-xs font-bold transition">+ مصروف سريع</button>
                            <button type="button" onclick="window.App.POS.showQuickFawryModal()" class="w-full sm:w-auto bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 px-3 py-2 rounded-lg text-xs font-bold transition">+ توريد فوري سريع</button>
                            <button type="button" onclick="window.App.POS.openQuickApplication()" class="w-full sm:w-auto bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 px-3 py-2 rounded-lg text-xs font-bold transition">+ تقديم جديد</button>
                            <button type="button" onclick="window.App.POS.openQuickCv()" class="w-full sm:w-auto bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-800 px-3 py-2 rounded-lg text-xs font-bold transition">+ طلب CV</button>
                        </div>
                        
                        <!-- 1. شريط البحث الموحد (FR-1.1: باركود + كود + اسم) -->
                        <div class="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
                            <div class="relative flex-1 min-w-[220px]">
                                <span class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                                    <i class="fa-solid fa-barcode text-sm"></i>
                                </span>
                                <input type="text" id="posSearchInput" 
                                    placeholder="بحث فوري: امسح الباركود، الكود (101)، أو اسم الصنف... [Enter للإضافة]"
                                    value="${esc(this.searchQuery)}"
                                    oninput="window.App.POS.handleSearch(this.value)"
                                    onkeydown="window.App.POS.handleSearchEnter(event)"
                                    class="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800 transition">
                            </div>

                            <!-- تصنيفات سريعة -->
                            <div class="flex items-center gap-1">
                                <button onclick="window.App.POS.setCategory('all')" class="px-2.5 py-1.5 rounded text-[11px] font-semibold transition ${this.currentCategory === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    الكل
                                </button>
                                <button onclick="window.App.POS.setCategory('print')" class="px-2.5 py-1.5 rounded text-[11px] font-semibold transition ${this.currentCategory === 'print' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    تصوير وطباعة
                                </button>
                                <button onclick="window.App.POS.setCategory('stationery')" class="px-2.5 py-1.5 rounded text-[11px] font-semibold transition ${this.currentCategory === 'stationery' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                    أدوات مكتبية
                                </button>
                            </div>
                        </div>

                        <!-- 2. أزرار البيع السريع (Quick Actions - الأكثر طلباً في المكتبة) -->
                        <div class="bg-white border border-slate-200 rounded-xl p-3.5">
                            <div class="flex items-center justify-between mb-2">
                                <span class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <i class="fa-solid fa-bolt text-slate-500 text-xs"></i>
                                    <span>أزرار البيع السريع (ضغطة واحدة)</span>
                                </span>
                                <span class="text-[11px] text-slate-400">الخدمات الأكثر تكراراً</span>
                            </div>
                            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                ${(() => {
                                    const allProds = window.App.Store.get('products') || [];
                                    const quickIds = ['p1', 'p2', 'p3', 'p5'];
                                    const quickItems = quickIds.map(id => allProds.find(p => p.id === id)).filter(Boolean);
                                    return quickItems.map(item => `
                                                <button onclick="window.App.POS.addToCart('${safeId(item.id)}')" class="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-right transition flex flex-col justify-between h-16 group">
                                            <div class="flex items-center justify-between w-full">
                                                <span class="text-[10px] font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-500">${esc(item.code || 'SVC')}</span>
                                                <span class="text-sm font-bold text-slate-900 font-mono">${esc(item.sellPrice)} ج.م</span>
                                            </div>
                                            <div class="text-[13px] font-semibold text-slate-800 truncate">${esc(item.name)}</div>
                                        </button>
                                    `).join('');
                                })()}
                            </div>
                        </div>

                        <!-- 3. شبكة المنتجات والخدمات المتاحة -->
                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <div class="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                                <h3 class="text-xs font-bold text-slate-900">قائمة الأصناف والخدمات</h3>
                                <span class="text-[11px] text-slate-400">انقر على أي صنف لإضافته مباشرة للسلة</span>
                            </div>

                            <div id="posProductsContainer" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                                <!-- سيتم تعبئتها بواسطة renderProductsList -->
                            </div>
                        </div>

                        <!-- 4. جدول آخر فواتير الوردية الحالية -->
                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <div class="flex items-center justify-between mb-3">
                                <h4 class="text-xs font-bold text-slate-900">آخر فواتير الوردية الحالية (${currentShiftSales.length})</h4>
                                <span class="text-[11px] text-slate-500 font-mono">إجمالي المبيعات: ${esc(currentShift.cashSales || 0)} ج.م كاش</span>
                            </div>
                            ${currentShiftSales.length === 0 ? `
                                <div class="text-center py-6 text-slate-400 text-xs">لا توجد عمليات بيع مسجلة في هذه الوردية بعد.</div>
                            ` : `
                                <div class="overflow-x-auto">
                                    <table class="w-full min-w-[600px] text-right text-xs">
                                        <thead>
                                            <tr class="border-b border-slate-200 text-slate-500 font-medium">
                                                <th class="pb-2">رقم الفاتورة</th>
                                                <th class="pb-2">الوقت</th>
                                                <th class="pb-2">طريقة الدفع</th>
                                                <th class="pb-2">الأصناف</th>
                                                <th class="pb-2 text-left">الإجمالي</th>
                                                <th class="pb-2 text-center">إجراء</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-slate-100">
                                            ${currentShiftSales.slice(0, 5).map(sale => `
                                                <tr class="${sale.voided ? 'opacity-50 bg-slate-50' : ''}">
                                                    <td class="py-2 font-mono font-bold text-slate-800">#${esc(sale.id)}</td>
                                                    <td class="py-2 text-slate-500 text-[11px]">${esc((sale.timestamp || '').split(' ')[1] || sale.timestamp)}</td>
                                                    <td class="py-2">
                                                        <span class="inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                                                            sale.paymentMethod === 'كاش' ? 'bg-slate-100 text-slate-700' :
                                                            sale.paymentMethod === 'آجل' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                                                            'bg-blue-50 text-blue-800'
                                                        }">
                                                            ${esc(sale.paymentMethod)}
                                                            ${sale.clientName ? `(${esc(sale.clientName)})` : ''}
                                                        </span>
                                                    </td>
                                                    <td class="py-2 text-slate-600 truncate max-w-[150px]">
                                                        ${sale.items.map(i => `${esc(i.name)} (${esc(i.qty)})`).join('، ')}
                                                    </td>
                                                    <td class="py-2 text-left font-bold font-mono text-slate-900">${esc(sale.total)} ج.م</td>
                                                    <td class="py-2 text-center">${sale.voided ? '<span class="inline-block rounded-full bg-slate-100 text-slate-500 px-2 py-1 text-[10px] font-bold">ملغاة</span>' : `<button type="button" onclick="window.App.POS.voidSale('${esc(safeId(sale.id))}')" class="rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-100 px-2 py-1 text-[10px] font-semibold">إلغاء</button>`}</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            `}
                        </div>

                    </div>

                    <!-- العمود الأيسر: السلة الحالية + التسعير المرن + خيارات الدفع والآجل (4 أعمدة) -->
                    <div class="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 lg:sticky lg:top-20 space-y-4">
                        
                        <!-- هيدر السلة -->
                        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div class="flex items-center gap-2">
                                <div class="w-7 h-7 rounded bg-slate-100 text-slate-800 flex items-center justify-center text-xs">
                                    <i class="fa-solid fa-receipt"></i>
                                </div>
                                <h3 class="text-xs font-bold text-slate-900">الفاتورة الحالية</h3>
                            </div>
                            ${this.cart.length > 0 ? `
                                <div class="flex items-center gap-3">
                                    <button type="button" onclick="window.App.POS.holdCurrentCart()" class="text-[11px] text-[#1E40AF] hover:text-blue-900 font-semibold">تعليق</button>
                                    <button type="button" onclick="window.App.POS.clearCart()" class="text-[11px] text-red-600 hover:text-red-700 font-medium">تفريغ السلة</button>
                                </div>
                            ` : ''}
                        </div>

                        ${this.heldCarts.length > 0 ? `
                            <section class="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 space-y-2" aria-label="الفواتير المعلقة">
                                <h4 class="text-xs font-bold text-blue-950">فواتير معلّقة (${esc(this.heldCarts.length)})</h4>
                                <div class="space-y-1.5">
                                    ${this.heldCarts.map(held => `
                                        <div class="flex flex-wrap items-center gap-2 rounded-md border border-blue-100 bg-white px-2.5 py-2 text-[11px]">
                                            <span class="font-semibold text-slate-800">${esc(held.cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0))} صنف</span>
                                            <span class="font-mono text-slate-700">${esc(held.total)} ج.م</span>
                                            <span class="text-slate-500">${esc(held.heldAt)}</span>
                                            <div class="mr-auto flex items-center gap-2">
                                                <button type="button" onclick="window.App.POS.restoreHeldCart('${safeId(held.id)}')" class="rounded bg-blue-700 px-2.5 py-1 text-white font-semibold hover:bg-blue-800">استرجاع</button>
                                                <button type="button" onclick="window.App.POS.deleteHeldCart('${safeId(held.id)}')" class="rounded border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-100">حذف</button>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </section>
                        ` : ''}

                        <!-- قائمة عناصر السلة -->
                        <div class="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                            ${this.cart.length === 0 ? `
                                <div class="text-center py-8 text-slate-400 text-xs">
                                    <i class="fa-solid fa-cart-shopping text-slate-300 text-2xl mb-2 block"></i>
                                    السلة فارغة حالياً. اختر أصنافاً من اليمين لبدء الفاتورة.
                                </div>
                            ` : this.cart.map(item => `
                                <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
                                    <div class="flex items-start justify-between gap-2">
                                        <div class="flex-1">
                                            <div class="font-bold text-slate-900 leading-snug">${esc(item.name)}</div>
                                            <span class="text-[10px] text-slate-500 font-mono">${esc(item.unitPrice)} ج.م / للوحدة</span>
                                        </div>
                                        <button onclick="window.App.POS.removeFromCart('${safeId(item.id)}')" class="text-slate-400 hover:text-red-600 p-1">
                                            <i class="fa-solid fa-xmark text-xs"></i>
                                        </button>
                                    </div>

                                    <!-- أزرار التحكم بالكمية وتعديل السعر -->
                                    <div class="flex items-center justify-between pt-1 border-t border-slate-200/60">
                                        <div class="flex items-center gap-1.5">
                                            <button onclick="window.App.POS.updateQty('${safeId(item.id)}', -1)" class="w-7 h-7 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-100 text-xs font-bold transition">
                                                -
                                            </button>
                                            <input type="number" min="1" max="10000" step="1" value="${esc(item.qty)}"
                                                oninput="window.App.POS.onQtyInput('${safeId(item.id)}', this.value)"
                                                onchange="window.App.POS.commitQty('${safeId(item.id)}', this.value)"
                                                aria-label="الكمية: ${esc(item.name)}"
                                                class="w-14 h-7 text-center font-bold font-mono text-slate-900 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:border-blue-600">
                                            <button onclick="window.App.POS.updateQty('${safeId(item.id)}', 1)" class="w-7 h-7 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-100 text-xs font-bold transition">
                                                +
                                            </button>
                                        </div>

                                        <!-- إذا كانت خدمة تصوير/طباعة: خانة تعديل الإجمالي يدوياً (FR-1.2) -->
                                        ${item.isService ? `
                                            <div class="flex items-center gap-1">
                                                <span class="text-[10px] text-slate-400">الإجمالي:</span>
                                                <input type="number" id="posLineTotal-${safeId(item.id)}" step="0.5" min="0" value="${esc(item.total)}"
                                                    onchange="window.App.POS.updateServiceTotal('${safeId(item.id)}', this.value)"
                                                    title="مرونة تسعير التصوير: يمكنك تعديل الإجمالي يدوياً للعميل دون قيود"
                                                    class="w-16 px-1.5 py-0.5 bg-white border border-slate-300 rounded text-center text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-slate-800">
                                                <span class="text-[10px] text-slate-500">ج.م</span>
                                            </div>
                                        ` : `
                                            <span id="posLineTotal-${safeId(item.id)}" class="font-bold font-mono text-slate-900 text-sm">${esc(item.total)} ج.م</span>
                                        `}
                                    </div>
                                </div>
                            `).join('')}
                        </div>

                        <!-- الحسابات المالية (الإجمالي، الخصم، الصافي) -->
                        <div class="pt-3 border-t border-slate-200 space-y-2 text-xs">
                            <div class="flex items-center justify-between text-slate-600">
                                <span>المجموع الفرعي:</span>
                                <span id="posSubtotalDisplay" class="font-bold font-mono text-sm">${subtotal.toFixed(1)} ج.م</span>
                            </div>

                            <!-- خصم يدوي فوري -->
                            <div class="flex items-center justify-between text-slate-600">
                                <span class="flex items-center gap-1">
                                    <span>خصم فوري:</span>
                                </span>
                                <div class="flex items-center gap-1">
                                    <input type="number" min="0" step="1" value="${esc(this.manualDiscount || '')}" placeholder="0"
                                        oninput="window.App.POS.applyDiscount(this.value)"
                                        class="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-center text-xs font-mono focus:bg-white focus:outline-none focus:border-slate-800">
                                    <span class="text-[10px] text-slate-400">ج.م</span>
                                </div>
                            </div>

                            <div class="flex items-center justify-between pt-2 border-t border-slate-200 font-bold text-slate-900 text-sm">
                                <span>المبلغ المطلوب:</span>
                                <span id="posTotalDisplay" class="font-mono text-lg text-slate-900">${total.toFixed(1)} ج.م</span>
                            </div>
                        </div>

                        <!-- طرق الدفع والآجل (FR-1.4) -->
                        <div class="pt-2 border-t border-slate-200 space-y-2">
                            <label class="block text-[11px] font-semibold text-slate-700">طريقة التحصيل والدفع:</label>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                <label class="p-2 border rounded-lg cursor-pointer flex items-center gap-2 transition ${this.selectedPaymentMethod === 'كاش' ? 'bg-slate-900 text-white border-slate-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}">
                                    <input type="radio" name="paymentMethod" value="كاش" ${this.selectedPaymentMethod === 'كاش' ? 'checked' : ''} onchange="window.App.POS.setPaymentMethod('كاش')" class="hidden">
                                    <i class="fa-solid fa-money-bill-wave text-xs"></i>
                                    <span>كاش (نقدي)</span>
                                </label>

                                <label class="p-2 border rounded-lg cursor-pointer flex items-center gap-2 transition ${this.selectedPaymentMethod === 'فودافون كاش' ? 'bg-slate-900 text-white border-slate-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}">
                                    <input type="radio" name="paymentMethod" value="فودافون كاش" ${this.selectedPaymentMethod === 'فودافون كاش' ? 'checked' : ''} onchange="window.App.POS.setPaymentMethod('فودافون كاش')" class="hidden">
                                    <i class="fa-solid fa-mobile-retro text-xs"></i>
                                    <span>فودافون كاش</span>
                                </label>

                                <label class="p-2 border rounded-lg cursor-pointer flex items-center gap-2 transition ${this.selectedPaymentMethod === 'إنستا باي' ? 'bg-slate-900 text-white border-slate-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}">
                                    <input type="radio" name="paymentMethod" value="إنستا باي" ${this.selectedPaymentMethod === 'إنستا باي' ? 'checked' : ''} onchange="window.App.POS.setPaymentMethod('إنستا باي')" class="hidden">
                                    <i class="fa-solid fa-building-columns text-xs"></i>
                                    <span>إنستا باي</span>
                                </label>

                                <label class="p-2 border rounded-lg cursor-pointer flex items-center gap-2 transition ${this.selectedPaymentMethod === 'آجل' ? 'bg-amber-800 text-white border-amber-800 font-bold' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}">
                                    <input type="radio" name="paymentMethod" value="آجل" ${this.selectedPaymentMethod === 'آجل' ? 'checked' : ''} onchange="window.App.POS.setPaymentMethod('آجل')" class="hidden">
                                    <i class="fa-solid fa-user-clock text-xs"></i>
                                    <span>آجل / جزئي</span>
                                </label>
                            </div>

                            ${this.selectedPaymentMethod === 'كاش' && this.cart.length > 0 ? (() => {
                                const changeSummary = this.getCashChangeSummary(total);
                                return `
                                    <div class="p-2.5 bg-emerald-50/60 border border-emerald-100 rounded-lg space-y-2">
                                        <label for="posCashTenderedInput" class="block text-[11px] font-semibold text-slate-700">حاسبة الباقي (اختياري)</label>
                                        <div class="flex flex-col sm:flex-row gap-2">
                                            <input type="number" id="posCashTenderedInput" min="0" step="1" value="${esc(this.cashTendered)}" placeholder="المبلغ المستلم من العميل"
                                                oninput="window.App.POS.onCashTenderedInput(this.value)"
                                                class="min-w-0 flex-1 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-emerald-600">
                                            <div class="flex flex-wrap gap-1.5">
                                                <button type="button" onclick="window.App.POS.setCashTendered(50)" class="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[10px] font-semibold hover:bg-slate-50">50</button>
                                                <button type="button" onclick="window.App.POS.setCashTendered(100)" class="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[10px] font-semibold hover:bg-slate-50">100</button>
                                                <button type="button" onclick="window.App.POS.setCashTendered(200)" class="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[10px] font-semibold hover:bg-slate-50">200</button>
                                                <button type="button" onclick="window.App.POS.setCashTenderedToTotal()" class="px-2.5 py-1.5 bg-emerald-100 border border-emerald-200 text-emerald-800 rounded text-[10px] font-semibold hover:bg-emerald-200">مطابق</button>
                                            </div>
                                        </div>
                                        <div id="posChangeDueDisplay" class="${changeSummary.className}">${esc(changeSummary.text)}</div>
                                    </div>
                                `;
                            })() : ''}

                            <!-- في حالة اختيار البيع الآجل أو الدفع الجزئي -->
                            ${(this.selectedPaymentMethod === 'آجل' || this.selectedPaymentMethod === 'دفع جزئي') ? `
                                <div class="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs space-y-2 mt-2 animate-fade-in">
                                    <div class="flex items-center justify-between">
                                        <label class="font-bold text-amber-900 text-[11px] flex items-center gap-1">
                                            <i class="fa-solid fa-user-tag text-xs text-amber-700"></i>
                                            <span>ربط بحساب العميل:</span>
                                        </label>
                                        <button type="button" onclick="window.App.POS.showQuickClientModal()" class="text-[11px] text-amber-800 hover:underline font-semibold flex items-center gap-1">
                                            <i class="fa-solid fa-plus text-[10px]"></i> بيانات مفصلة
                                        </button>
                                    </div>

                                    ${(() => {
                                        const selectedClient = clients.find(c => c.id === this.selectedClientId);
                                        if (selectedClient) {
                                            return `
                                                <div class="bg-white border border-amber-300 rounded-lg p-2.5 flex items-center justify-between shadow-xs">
                                                    <div class="flex items-center gap-2">
                                                        <div class="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0">
                                                            <i class="fa-solid fa-user"></i>
                                                        </div>
                                                        <div class="leading-tight">
                                                            <div class="font-bold text-slate-900 text-xs">${esc(selectedClient.name)}</div>
                                                            <div class="text-[10px] text-slate-500 font-mono">
                                                                ${esc(selectedClient.phone || 'بدون هاتف')}
                                                                ${selectedClient.totalDebt > 0 ? `• مديونية سابقة: <span class="text-amber-800 font-bold">${esc(selectedClient.totalDebt)} ج.م</span>` : '• لا توجد ديون سابقة'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <button onclick="window.App.POS.clearSelectedClient()" class="text-slate-400 hover:text-red-700 text-xs p-1" title="تغيير العميل">
                                                        <i class="fa-solid fa-rotate-left ml-1"></i> تغيير
                                                    </button>
                                                </div>
                                            `;
                                        } else {
                                            return `
                                                <div class="relative">
                                                    <div class="relative">
                                                        <span class="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 pointer-events-none">
                                                            <i class="fa-solid fa-magnifying-glass text-xs"></i>
                                                        </span>
                                                        <input type="text" id="clientSearchInput"
                                                            placeholder="ابحث بالاسم أو التليفون، أو اكتب اسماً جديداً..."
                                                            value="${esc(this.clientSearchQuery)}"
                                                            onfocus="window.App.POS.onClientSearchInput(this.value)"
                                                            oninput="window.App.POS.onClientSearchInput(this.value)"
                                                            onkeydown="window.App.POS.onClientSearchKeyDown(event)"
                                                            class="w-full pr-8 pl-8 py-2 bg-white border border-amber-300 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600 transition">
                                                        ${this.clientSearchQuery ? `
                                                            <button onclick="window.App.POS.clientSearchQuery = ''; window.App.POS.renderClientSearchDropdown();" class="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400 hover:text-slate-600">
                                                                <i class="fa-solid fa-xmark text-xs"></i>
                                                            </button>
                                                        ` : ''}
                                                    </div>

                                                    <!-- قائمة نتائج البحث والاقتراح التلقائي للإضافة -->
                                                    <div id="clientSearchResultsList" class="hidden absolute top-full right-0 left-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto z-50 divide-y divide-slate-100">
                                                    </div>
                                                </div>
                                                <span class="text-[10px] text-slate-500 block leading-tight">
                                                    <i class="fa-solid fa-lightbulb text-amber-500 text-xs ml-1"></i>
                                                    اكتب اسم أي عميل؛ إن كان مسجلاً سيظهر لك، وإن كان اسماً جديداً اضغط Enter أو انقر لإضافته تلقائياً للسيستم.
                                                </span>
                                            `;
                                        }
                                    })()}

                                    <!-- المبلغ المدفوع الآن -->
                                    <div class="flex items-center justify-between pt-1">
                                        <span class="text-[11px] text-amber-900">المدفوع الآن نقداً:</span>
                                        <div class="flex items-center gap-1">
                                            <input type="number" id="posPaidAmountInput" min="0" max="${esc(total)}" step="1"
                                                value="${esc(this.paidAmountInput)}"
                                                oninput="window.App.POS.onPaidAmountInput(this.value)"
                                                class="w-20 px-2 py-1 bg-white border border-amber-300 rounded text-center text-xs font-mono font-bold">
                                            <span class="text-[10px] text-amber-900">ج.م</span>
                                        </div>
                                    </div>

                                    <div class="flex items-center justify-between pt-1 border-t border-amber-200/80 font-bold text-amber-950">
                                        <span>المتبقي (مديونية آجل):</span>
                                        <span id="posRemainingDebtDisplay" class="font-mono text-sm">${Math.max(0, total - (parseFloat(this.paidAmountInput) || 0)).toFixed(1)} ج.م</span>
                                    </div>
                                </div>
                            ` : ''}
                        </div>

                        <!-- زر إتمام البيع -->
                        <button onclick="window.App.POS.completeCheckout()" ${this.cart.length === 0 ? 'disabled' : ''}
                            class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg text-sm transition flex items-center justify-center gap-2 shadow-xs">
                            <i class="fa-solid fa-check"></i>
                            <span id="posCheckoutBtnText">إتمام عملية البيع (${total.toFixed(1)} ج.م)</span>
                        </button>
                    </div>

                </div>

                <!-- نافذة منبثقة سريعة لإضافة عميل جديد للبيع الآجل -->
                <div id="posQuickClientModal" class="fixed inset-0 bg-slate-900/40 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                    <div class="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                        <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                            <h4 class="text-xs font-bold text-slate-900">إضافة عميل سريع (للبيع الآجل)</h4>
                            <button onclick="window.App.POS.closeQuickClientModal()" class="text-slate-400 hover:text-slate-600">
                                <i class="fa-solid fa-xmark text-sm"></i>
                            </button>
                        </div>
                        <form onsubmit="window.App.POS.saveQuickClient(event)" class="space-y-3">
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-700 mb-1">اسم العميل *</label>
                                <input type="text" id="quickClientName" placeholder="مثال: أحمد عبد الله" required
                                    class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-slate-800">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-700 mb-1">رقم التليفون</label>
                                <input type="tel" id="quickClientPhone" placeholder="01012345678"
                                    class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-slate-800">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-700 mb-1">الرقم القومي (اختياري)</label>
                                <input type="text" id="quickClientNationalId" placeholder="14 رقم" maxlength="14"
                                    class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-slate-800">
                            </div>
                            <div class="flex items-center gap-2 pt-2">
                                <button type="submit" class="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded text-xs">
                                    حفظ واختيار العميل
                                </button>
                                <button type="button" onclick="window.App.POS.closeQuickClientModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-600">
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                ${this.renderQuickFinanceModals()}

            `;

            this.renderProductsList();
        },

        // رسم كروت المنتجات بناءً على التصنيف والبحث
        renderProductsList: function () {
            const container = document.getElementById('posProductsContainer');
            if (!container) return;

            const products = window.App.Store.get('products') || [];
            const q = this.searchQuery;
            const cat = this.currentCategory;

            const categoryProducts = products.filter(p => {
                // فلتر التصنيف
                if (cat === 'print' && !p.isService) return false;
                if (cat === 'stationery' && p.isService) return false;
                return true;
            });
            const filtered = window.App.Search.filterAndSort(categoryProducts, q, p => [p.code, p.barcode, p.name, p.category]);

            if (filtered.length === 0) {
                container.innerHTML = `
                    <div class="col-span-full py-8 text-center text-slate-400 text-xs">
                        لا توجد أصناف مطابقة لكلمة البحث "${esc(q)}"
                    </div>
                `;
                return;
            }

            container.innerHTML = filtered.map(p => {
                const isOutOfStock = !p.isService && p.stock <= 0;
                const isLowStock = !p.isService && p.stock <= (p.minStock || 15);

                return `
                    <div onclick="${isOutOfStock ? '' : `window.App.POS.addToCart('${safeId(p.id)}')`}"
                        class="p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition cursor-pointer flex flex-col justify-between h-24 ${isOutOfStock ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''}">
                        <div>
                            <div class="flex items-center justify-between gap-1 mb-1">
                                <span class="font-mono text-[10px] bg-slate-100 text-slate-600 px-1 py-0.5 rounded border border-slate-200">
                                    #${esc(p.code || 'SVC')}
                                </span>
                                ${p.isService ? `
                                    <span class="text-[10px] text-slate-500 font-medium">خدمة مرنة</span>
                                ` : `
                                    <span class="text-[10px] font-mono ${isOutOfStock ? 'text-red-600 font-bold' : isLowStock ? 'text-amber-700 font-bold' : 'text-slate-500'}">
                                        المخزون: ${esc(p.stock)}
                                    </span>
                                `}
                            </div>
                            <h4 class="text-xs font-semibold text-slate-900 leading-tight line-clamp-2">${esc(p.name)}</h4>
                        </div>
                        <div class="flex items-center justify-between pt-1 border-t border-slate-100">
                            <span class="text-xs font-bold font-mono text-slate-900">${esc(p.sellPrice)} ج.م</span>
                            <span class="text-[10px] text-slate-400 hover:text-slate-900">
                                <i class="fa-solid fa-plus"></i> إضافة
                            </span>
                        </div>
                    </div>
                `;
            }).join('');
        },

        setCategory: function (cat) {
            const validCategories = ['all', 'print', 'stationery'];
            if (validCategories.indexOf(cat) === -1) return;

            window.App.router.navigate(`#/admin/pos?cat=${encodeURIComponent(cat)}`);
        },

        setPaymentMethod: function (method) {
            this.selectedPaymentMethod = method;
            this.render();
        }
    };

    window.App.POS = POS;
})();
