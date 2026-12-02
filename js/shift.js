/**
 * shift.js - موديول الدرج والمصروفات وتوريد فوري وتقفيل الوردية
 * المرحلة 4 - تغطية المتطلبات: FR-4.1, FR-4.2, FR-4.3 وحالات الاستخدام UC-05, UC-09
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const Shift = {
        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'shift') {
                    this.render();
                }
            });
        },

        // تسجيل حركة توريد فوري (FR-4.1, UC-05)
        handleAddFawryRemittance: function (e) {
            e.preventDefault();
            const appId = document.getElementById('fawryAppSelect')?.value || '';
            const serviceName = document.getElementById('fawryServiceName').value.trim();
            const amount = parseFloat(document.getElementById('fawryAmount').value) || 0;

            if (amount <= 0) {
                window.App.showToast('مبلغ توريد فوري غير صالح', 'error');
                return;
            }

            let clientName = 'عميل فوري';
            if (appId) {
                const app = (window.App.Store.get('applications') || []).find(a => a.id === appId);
                if (app) clientName = app.clientName;
            }

            try {
                window.App.Store.addFawryRemittance({
                    applicationId: appId,
                    clientName: clientName,
                    serviceName: serviceName || 'رسوم حكومية',
                    amount: amount
                });

                document.getElementById('fawryAmount').value = '';
                document.getElementById('fawryServiceName').value = '';
                window.App.showToast(`تم خصم ${amount} ج.م من الدرج لتوريد فوري بنجاح`, 'success');
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // تسجيل مصروف جديد من الدرج (FR-4.2)
        handleAddExpense: function (e) {
            e.preventDefault();
            const category = document.getElementById('expenseCategory').value;
            const title = document.getElementById('expenseTitle').value.trim();
            const amount = parseFloat(document.getElementById('expenseAmount').value) || 0;

            if (amount <= 0 || !title) {
                window.App.showToast('بيانات المصروف غير مكتملة', 'error');
                return;
            }

            try {
                window.App.Store.addExpense({
                    category: category,
                    title: title,
                    amount: amount
                });

                document.getElementById('expenseTitle').value = '';
                document.getElementById('expenseAmount').value = '';
                window.App.showToast(`تم تسجيل مصروف ${amount} ج.م بنجاح`, 'success');
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // حساب المطابقة اللحظي (الجرد الفعلي مقابل المتوقع)
        calculateVariancePreview: function (actualValue) {
            const currentShift = window.App.Store.get('currentShift');
            if (!currentShift) return;

            const expected = currentShift.expectedCash || 0;
            const actual = parseFloat(actualValue) || 0;
            const diff = actual - expected;

            const resultEl = document.getElementById('closingVarianceBadge');
            if (resultEl) {
                if (actualValue === '' || isNaN(actual)) {
                    resultEl.innerHTML = '<span class="text-slate-400">في انتظار إدخال الجرد الفعلي</span>';
                } else if (diff === 0) {
                    resultEl.innerHTML = '<span class="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded"><i class="fa-solid fa-check text-xs ml-1"></i> مطابقة تامة (0.0 ج.م)</span>';
                } else if (diff > 0) {
                    resultEl.innerHTML = `<span class="text-blue-800 font-bold bg-blue-50 border border-blue-200 px-2.5 py-1 rounded">زيادة في الدرج: +${diff.toFixed(1)} ج.م</span>`;
                } else {
                    resultEl.innerHTML = `<span class="text-red-800 font-bold bg-red-50 border border-red-200 px-2.5 py-1 rounded">عجز في الدرج: ${diff.toFixed(1)} ج.م</span>`;
                }
            }
        },

        // تنفيذ تقفيل الوردية نهائياً (FR-4.3, UC-09)
        handleCloseShift: function (e) {
            e.preventDefault();
            const actualCashInput = document.getElementById('closeActualCash').value;
            const nextShiftFloatInput = document.getElementById('closeNextShiftFloat').value;
            const notes = document.getElementById('closeNotes').value.trim();

            if (actualCashInput === '' || isNaN(parseFloat(actualCashInput))) {
                window.App.showToast('يرجى إدخال مبلغ الجرد الفعلي بالدرج', 'error');
                return;
            }

            const currentShift = window.App.Store.get('currentShift');
            const expected = currentShift.expectedCash || 0;
            const actual = parseFloat(actualCashInput);
            const diff = actual - expected;

            const confirmMsg = `تأكيد تقفيل الوردية #${currentShift.id}؟\n` +
                `- الكاش المتوقع: ${expected} ج.م\n` +
                `- الجرد الفعلي: ${actual} ج.م\n` +
                `- المطابقة: ${diff === 0 ? 'مطابقة تامة' : diff > 0 ? `زيادة (+${diff} ج.م)` : `عجز (${diff} ج.م)`}\n` +
                `- عهدة الفكة المرحلة: ${nextShiftFloatInput || 0} ج.م`;

            if (confirm(confirmMsg)) {
                try {
                    const closed = window.App.Store.closeCurrentShift(actual, nextShiftFloatInput, notes);
                    window.App.showToast(`تم إغلاق الوردية #${closed.id} بنجاح`, 'success');
                    this.render();
                } catch (err) {
                    window.App.showToast(err.message, 'error');
                }
            }
        },

        // رسم شاشة الدرج والمصروفات والوردية
        render: function () {
            const container = document.getElementById('view-shift');
            if (!container) return;

            const currentShift = window.App.Store.get('currentShift');
            const shifts = window.App.Store.get('shifts') || [];
            const expenses = window.App.Store.get('expenses') || [];
            const remittances = window.App.Store.get('fawryRemittances') || [];
            const apps = window.App.Store.get('applications') || [];

            // تصفية المصروفات وتوريدات فوري للوردية الحالية
            const shiftExpenses = currentShift ? expenses.filter(e => e.shiftId === currentShift.id) : [];
            const shiftRemittances = currentShift ? remittances.filter(r => r.shiftId === currentShift.id) : [];

            if (!currentShift || currentShift.status !== 'open') {
                container.innerHTML = `
                    <div class="space-y-6">
                        <!-- بطاقة تنبيه الوردية المغلقة -->
                        <div class="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
                            <div class="w-12 h-12 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center text-xl mx-auto mb-3">
                                <i class="fa-solid fa-lock"></i>
                            </div>
                            <h3 class="text-base font-bold text-slate-900 mb-1">الدرج مغلق حالياً</h3>
                            <p class="text-xs text-slate-500 max-w-sm mx-auto mb-5">
                                لا توجد وردية نشطة الآن على هذا الدرج. يمكنك فتح وردية جديدة وتحديد عهدة الفكة للبدء.
                            </p>
                            <button onclick="window.App.Auth.showOpenShiftModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-lg text-xs transition inline-flex items-center gap-2">
                                <i class="fa-solid fa-key"></i>
                                <span>فتح وردية جديدة للدرج</span>
                            </button>
                        </div>

                        <!-- سجل الورديات المغلقة السابقة -->
                        <div class="bg-white border border-slate-200 rounded-xl p-5">
                            <h3 class="text-xs font-bold text-slate-900 mb-3">سجل تقفيل الورديات السابقة (${shifts.length})</h3>
                            ${this.renderShiftsHistoryTable(shifts)}
                        </div>
                    </div>
                `;
                return;
            }

            const startFloat = currentShift.startFloat || 0;
            const cashSales = currentShift.cashSales || 0;
            const appCash = currentShift.applicationsCash || 0;
            const expensesTot = currentShift.expensesTotal || 0;
            const fawryTot = currentShift.fawryRemittanceTotal || 0;
            const expectedCash = currentShift.expectedCash || 0;
            const walletsTot = currentShift.walletsTotal || 0;
            const ledger = Array.isArray(currentShift.ledger) ? currentShift.ledger : [];
            const movementTypeLabels = {
                opening_float: 'عهدة بداية',
                sale: 'بيع كاشير',
                sale_void: 'إلغاء / مرتجع فاتورة',
                application_payment: 'تحصيل تقديم',
                application_stage_payment: 'تحصيل مرحلة تقديم',
                application_payment_confirmed: 'تأكيد تحويل تقديم',
                application_debt_payment: 'تحصيل آجل تقديم',
                client_debt_payment: 'سداد مديونية عميل',
                cv_payment_confirmed: 'تأكيد عربون CV',
                cv_deposit_collected: 'تحصيل عربون CV',
                cv_balance_payment: 'تحصيل باقي CV',
                expense: 'مصروف درج',
                fawry_remittance: 'توريد فوري'
            };
            const ledgerCashTotal = ledger.reduce((sum, movement) => sum + (Number(movement.cashDelta) || 0), 0);
            const ledgerDifference = ledgerCashTotal - (Number(expectedCash) || 0);
            const ledgerMatchesExpected = Math.abs(ledgerDifference) < 0.01;

            container.innerHTML = `
                <div class="space-y-5">

                    <!-- 1. شريط معلومات الوردية المفتوحة حالياً -->
                    <div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2.5">
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                                <h3 class="font-bold text-slate-900 text-sm">الوردية الحالية المفتوحة (#${esc(currentShift.id)})</h3>
                                <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    وردية ${esc(currentShift.shiftType)}
                                </span>
                            </div>
                            <div class="text-xs text-slate-500 mt-1 font-mono">
                                الموظف المسؤول: <strong class="text-slate-800">${esc(currentShift.employeeName)}</strong> • وقت الفتح: ${esc(currentShift.openedAt)}
                            </div>
                        </div>

                        <div class="flex items-center gap-2">
                            <button onclick="document.getElementById('shiftClosingSection').scrollIntoView({ behavior: 'smooth' })"
                                class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg text-xs transition flex items-center gap-1.5 shadow-xs">
                                <i class="fa-solid fa-lock text-xs"></i>
                                <span>الذهاب لتقفيل الوردية والجرد</span>
                            </button>
                        </div>
                    </div>

                    <!-- 2. معادلة الكاش بالدرج والملخص المالي الحي (The Shift Equation - FR-4.3) -->
                    <div class="bg-white border border-slate-200 rounded-xl p-4">
                        <div class="flex flex-wrap gap-2 items-center justify-between pb-3 mb-3 border-b border-slate-100">
                            <div>
                                <h4 class="text-xs font-bold text-slate-900">حركة النقدية الحية بالدرج (معادلة الكاش المتوقع):</h4>
                                <span class="text-[11px] text-slate-400">الكاش = عهدة البداية + مبيعات POS + تحصيل التقديمات - توريدات فوري - المصروفات</span>
                            </div>
                            <div class="text-left">
                                <span class="text-[10px] text-slate-400 block font-semibold">المحافظ الإلكترونية (مفصولة)</span>
                                <span class="text-xs font-bold font-mono text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded inline-block">
                                    ${esc(walletsTot)} ج.م (كاش/إنستا)
                                </span>
                            </div>
                        </div>

                        <!-- الكروت الرياضية للمعادلة -->
                        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-center text-xs">
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                <span class="text-[10px] text-slate-500 block">عهدة البداية (+)</span>
                                <span class="text-sm font-bold font-mono text-slate-800 mt-0.5 block">${esc(startFloat)} ج.م</span>
                            </div>
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                <span class="text-[10px] text-slate-500 block">مبيعات كاش POS (+)</span>
                                <span class="text-sm font-bold font-mono text-slate-800 mt-0.5 block">${esc(cashSales)} ج.م</span>
                            </div>
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                <span class="text-[10px] text-slate-500 block">كاش تقديمات/CV (+)</span>
                                <span class="text-sm font-bold font-mono text-slate-800 mt-0.5 block">${esc(appCash)} ج.م</span>
                            </div>
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                <span class="text-[10px] text-amber-700 block">توريد فوري (-)</span>
                                <span class="text-sm font-bold font-mono text-amber-900 mt-0.5 block">-${esc(fawryTot)} ج.م</span>
                            </div>
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                <span class="text-[10px] text-red-700 block">مصروفات درج (-)</span>
                                <span class="text-sm font-bold font-mono text-red-900 mt-0.5 block">-${esc(expensesTot)} ج.م</span>
                            </div>
                            <!-- الناتج النهائي المتوقع -->
                            <div class="p-2.5 bg-slate-900 text-white rounded-lg border border-slate-800 shadow-xs flex flex-col justify-center">
                                <span class="text-[10px] text-slate-300 block">الكاش المتوقع بالدرج (=)</span>
                                <span class="text-base font-bold font-mono text-white mt-0.5 block">${esc(expectedCash.toFixed(1))} ج.م</span>
                            </div>
                        </div>
                    </div>

                    <!-- كشف تفصيلي يطابق أثر كل حركة مع الكاش المتوقع -->
                    <section class="bg-white border border-slate-200 rounded-xl p-4 space-y-3" aria-label="كشف حركة الدرج التفصيلي">
                        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <h4 class="text-sm font-bold text-slate-900">كشف حركة الدرج التفصيلي (إثبات تطابق الحسابات)</h4>
                                <span class="text-[11px] text-slate-500">${esc(ledger.length)} حركة مسجلة في الوردية</span>
                            </div>
                            ${ledger.length === 0 ? `
                                <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">كشف الحركات غير متاح لهذه الوردية القديمة؛ ستظهر الحركات الجديدة هنا فور تسجيلها.</span>
                            ` : ledgerMatchesExpected ? `
                                <span class="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">متطابق مع الكاش المتوقع</span>
                            ` : `
                                <span class="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-800">فرق الكشف عن الكاش المتوقع: ${esc(ledgerDifference.toFixed(2))} ج.م</span>
                            `}
                        </div>

                        ${ledger.length === 0 ? '' : `
                            <div class="max-h-72 overflow-x-auto overflow-y-auto rounded-lg border border-slate-200">
                                <table class="w-full min-w-[760px] text-right text-xs">
                                    <thead class="sticky top-0 bg-slate-50 text-slate-500">
                                        <tr class="border-b border-slate-200">
                                            <th class="p-2.5 font-semibold">الوقت</th>
                                            <th class="p-2.5 font-semibold">نوع العملية والبيان</th>
                                            <th class="p-2.5 font-semibold">طريقة الدفع</th>
                                            <th class="p-2.5 text-left font-semibold">حركة الكاش بالدرج</th>
                                            <th class="p-2.5 text-left font-semibold">حركة المحافظ</th>
                                            <th class="p-2.5 font-semibold">المستخدم</th>
                                        </tr>
                                    </thead>
                                    <tbody class="divide-y divide-slate-100">
                                        ${ledger.map(movement => {
                                            const cashDelta = Number(movement.cashDelta) || 0;
                                            const walletDelta = Number(movement.walletDelta) || 0;
                                            const signedAmount = value => value > 0 ? `+${value.toFixed(2)}` : value < 0 ? `-${Math.abs(value).toFixed(2)}` : '0.00';
                                            return `
                                                <tr class="hover:bg-slate-50">
                                                    <td class="p-2.5 whitespace-nowrap text-slate-600 font-mono">${esc(movement.timestamp || '')}</td>
                                                    <td class="p-2.5 min-w-[220px]">
                                                        <span class="font-bold text-slate-800">${esc(movementTypeLabels[movement.type] || movement.type || 'حركة')}</span>
                                                        <span class="block mt-0.5 text-slate-600">${esc(movement.label || '')}</span>
                                                        ${movement.refId ? `<span class="block mt-0.5 text-[10px] text-slate-400 font-mono">مرجع: ${esc(movement.refId)}</span>` : ''}
                                                    </td>
                                                    <td class="p-2.5 whitespace-nowrap text-slate-700">${esc(movement.method || '—')}</td>
                                                    <td class="p-2.5 text-left whitespace-nowrap font-mono font-bold ${cashDelta > 0 ? 'text-emerald-700' : cashDelta < 0 ? 'text-rose-700' : 'text-slate-500'}">${esc(signedAmount(cashDelta))} ج.م</td>
                                                    <td class="p-2.5 text-left whitespace-nowrap font-mono font-bold text-blue-700">${esc(signedAmount(walletDelta))} ج.م</td>
                                                    <td class="p-2.5 whitespace-nowrap text-slate-600">${esc(movement.user || '')}</td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                            <div class="flex flex-wrap justify-between gap-2 text-[11px]">
                                <span class="text-slate-500">صافي حركات الكاش في الكشف: <strong class="font-mono text-slate-800">${esc(ledgerCashTotal.toFixed(2))} ج.م</strong></span>
                                <span class="text-slate-500">الكاش المتوقع في الوردية: <strong class="font-mono text-slate-800">${esc(Number(expectedCash).toFixed(2))} ج.م</strong></span>
                            </div>
                        `}
                    </section>

                    <!-- 3. قسمين متجاورين: توريدات فوري + المصروفات اليومية -->
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        
                        <!-- القسم الأول: توريدات رسوم فوري الحكومية (FR-4.1 & UC-05) -->
                        <div class="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                                <div class="flex items-center gap-2">
                                    <div class="w-6 h-6 rounded bg-amber-50 text-amber-800 flex items-center justify-center text-xs">
                                        <i class="fa-solid fa-receipt"></i>
                                    </div>
                                    <h4 class="text-xs font-bold text-slate-900">توريدات فوري الحكومية (تخصم من الدرج)</h4>
                                </div>
                                <span class="text-[11px] font-mono text-slate-500">إجمالي الوردية: ${esc(fawryTot)} ج.م</span>
                            </div>

                            <!-- فورم تسجيل توريد فوري -->
                            <form onsubmit="window.App.Shift.handleAddFawryRemittance(event)" class="space-y-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-700 mb-1">ربط بطلب التقديم (اختياري)</label>
                                    <select id="fawryAppSelect" class="w-full p-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800">
                                        <option value="">-- حركة مستقلة / غير مربوطة بطلب --</option>
                                        ${apps.map(a => `
                                            <option value="${esc(safeId(a.id))}">#${esc(a.id)} - ${esc(a.clientName)} (${esc(a.competitionTitle)})</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block text-[11px] font-semibold text-slate-700 mb-1">بيان الخدمة / الرسوم *</label>
                                        <input type="text" id="fawryServiceName" placeholder="مثال: رسوم سحب ملف معاوني أمن" required
                                            class="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                    <div>
                                        <label class="block text-[11px] font-semibold text-slate-700 mb-1">المبلغ المسدد فوري (ج.م) *</label>
                                        <input type="number" id="fawryAmount" min="1" step="0.5" placeholder="0.0" required
                                            class="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                    </div>
                                </div>
                                <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-1.5 rounded text-xs transition">
                                    سداد وخصم المبلغ من الدرج
                                </button>
                            </form>

                            <!-- جدول حركات فوري للوردية -->
                            <div class="max-h-44 overflow-y-auto overflow-x-auto">
                                ${shiftRemittances.length === 0 ? `
                                    <div class="text-center py-4 text-slate-400 text-xs">لا توجد حركات توريد فوري مسجلة في هذه الوردية.</div>
                                ` : `
                                    <table class="w-full min-w-[600px] text-right text-xs">
                                        <thead>
                                            <tr class="border-b border-slate-200 text-slate-500 text-[11px]">
                                                <th class="pb-1.5">البيان</th>
                                                <th class="pb-1.5">العميل / الطلب</th>
                                                <th class="pb-1.5 text-left">المبلغ</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-slate-100">
                                            ${shiftRemittances.map(r => `
                                                <tr>
                                                    <td class="py-1.5 font-medium text-slate-800">${esc(r.serviceName)}</td>
                                                    <td class="py-1.5 text-slate-500 font-mono text-[11px]">${esc(r.clientName)}</td>
                                                    <td class="py-1.5 text-left font-mono font-bold text-amber-900">-${esc(r.amount)} ج.م</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                `}
                            </div>
                        </div>

                        <!-- القسم الثاني: المصروفات اليومية والنثريات (FR-4.2) -->
                        <div class="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                                <div class="flex items-center gap-2">
                                    <div class="w-6 h-6 rounded bg-red-50 text-red-800 flex items-center justify-center text-xs">
                                        <i class="fa-solid fa-coins"></i>
                                    </div>
                                    <h4 class="text-xs font-bold text-slate-900">المسحوبات والمصروفات اليومية</h4>
                                </div>
                                <span class="text-[11px] font-mono text-slate-500">إجمالي الوردية: ${esc(expensesTot)} ج.م</span>
                            </div>

                            <!-- فورم تسجيل مصروف -->
                            <form onsubmit="window.App.Shift.handleAddExpense(event)" class="space-y-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block text-[11px] font-semibold text-slate-700 mb-1">بند المصروف</label>
                                        <select id="expenseCategory" class="w-full p-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800">
                                            <option value="ورق تصوير">ورق تصوير وطباعة</option>
                                            <option value="حبر وصيانة">حبر ماكينات وصيانة</option>
                                            <option value="إنترنت وكهرباء">إنترنت وكهرباء</option>
                                            <option value="نثريات وضيافة">نثريات وضيافة</option>
                                            <option value="أخرى">أخرى</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block text-[11px] font-semibold text-slate-700 mb-1">المبلغ المسحوب (ج.م) *</label>
                                        <input type="number" id="expenseAmount" min="1" step="0.5" placeholder="0.0" required
                                            class="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                    </div>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-700 mb-1">التفاصيل / البيان *</label>
                                    <input type="text" id="expenseTitle" placeholder="مثال: شراء 2 رزمة ورق تصوير برجا 80 جم" required
                                        class="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                </div>
                                <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-1.5 rounded text-xs transition">
                                    خصم المصروف من عهدة الدرج
                                </button>
                            </form>

                            <!-- جدول مصروفات الوردية -->
                            <div class="max-h-44 overflow-y-auto overflow-x-auto">
                                ${shiftExpenses.length === 0 ? `
                                    <div class="text-center py-4 text-slate-400 text-xs">لا توجد مصروفات مسجلة في هذه الوردية.</div>
                                ` : `
                                    <table class="w-full min-w-[600px] text-right text-xs">
                                        <thead>
                                            <tr class="border-b border-slate-200 text-slate-500 text-[11px]">
                                                <th class="pb-1.5">البند والبيان</th>
                                                <th class="pb-1.5 text-left">المبلغ</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-slate-100">
                                            ${shiftExpenses.map(exp => `
                                                <tr>
                                                    <td class="py-1.5">
                                                        <span class="font-bold text-slate-800 block">${esc(exp.title)}</span>
                                                        <span class="text-[10px] text-slate-400">${esc(exp.category)} • ${esc(exp.user)}</span>
                                                    </td>
                                                    <td class="py-1.5 text-left font-mono font-bold text-red-800">-${esc(exp.amount)} ج.م</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                `}
                            </div>
                        </div>

                    </div>

                    <!-- 4. شاشة تقفيل الوردية والجرد الفعلي للنقود (FR-4.3, UC-09) -->
                    <div id="shiftClosingSection" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                        <div class="flex flex-wrap gap-2 items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h4 class="text-sm font-bold text-slate-900 flex items-center gap-2">
                                    <i class="fa-solid fa-vault text-slate-700"></i>
                                    <span>تقفيل الوردية ومطابقة الجرد الفعلي (حالة الاستخدام UC-09)</span>
                                </h4>
                                <span class="text-xs text-slate-500">عد النقدية الورقية الفعلية الموجودة بالدرج وأدخلها لمطابقتها مع الكاش المتوقع آلياً.</span>
                            </div>
                            <span class="text-xs font-mono font-bold bg-slate-100 px-3 py-1 rounded border border-slate-200">
                                المتوقع آلياً: ${esc(expectedCash.toFixed(1))} ج.م
                            </span>
                        </div>

                        <form onsubmit="window.App.Shift.handleCloseShift(event)" class="space-y-4 text-xs">
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                
                                <!-- خانة النقدية الفعلية -->
                                <div>
                                    <label class="block font-bold text-slate-900 mb-1.5">الجرد الفعلي للنقود بالدرج (ج.م) *</label>
                                    <input type="number" id="closeActualCash" min="0" step="0.5" placeholder="أدخل المبلغ بعد العد اليدوي" required
                                        oninput="window.App.Shift.calculateVariancePreview(this.value)"
                                        class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-slate-800">
                                </div>

                                <!-- شارة المطابقة الفورية (عجز / زيادة) -->
                                <div>
                                    <label class="block font-semibold text-slate-600 mb-1.5">حالة المطابقة والعجز/الزيادة:</label>
                                    <div id="closingVarianceBadge" class="py-2 text-xs">
                                        <span class="text-slate-400">في انتظار إدخال الجرد الفعلي</span>
                                    </div>
                                </div>

                                <!-- عهدة الفكة المرحلة للوردية القادمة -->
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1.5">عهدة الفكة المرحلة للوردية القادمة (ج.م)</label>
                                    <input type="number" id="closeNextShiftFloat" value="${esc(startFloat)}" min="0" step="10"
                                        class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold font-mono text-slate-900">
                                </div>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">ملاحظات تقفيل الوردية (اختياري)</label>
                                <input type="text" id="closeNotes" placeholder="مثال: تم توريد صافي النقدية للإدارة وترك 200 ج.م فكة بالدرج"
                                    class="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                            </div>

                            <div class="pt-2 flex flex-wrap gap-2 items-center justify-between">
                                <span class="text-[11px] text-slate-500">
                                    <i class="fa-solid fa-lightbulb text-amber-500 text-xs ml-1"></i> بعد الضغط على التقفيل، ستُقفل هذه الوردية وتُرحل لتقارير الإدارة ولن يمكن التعديل على معاملاتها.
                                </span>
                                <button type="submit" class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 px-6 rounded-lg text-xs transition shadow-xs flex items-center gap-2">
                                    <i class="fa-solid fa-lock text-xs"></i>
                                    <span>تأكيد إغلاق الوردية نهائياً</span>
                                </button>
                            </div>
                        </form>
                    </div>

                    <!-- 5. جدول سجل الورديات المغلقة السابقة -->
                    <div class="bg-white border border-slate-200 rounded-xl p-5">
                        <h3 class="text-xs font-bold text-slate-900 mb-3">سجل تقفيل الورديات السابقة (${shifts.length})</h3>
                        ${this.renderShiftsHistoryTable(shifts)}
                    </div>

                    <!-- صندوق ملاحظات حالات الاستخدام (UC-05 & UC-09) -->
                    <div class="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                        <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                            <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                            <span>مرجع اختبار حالات الاستخدام للدرج والمصروفات وتقفيل الوردية:</span>
                        </div>
                        <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                            <li><strong>تسجيل توريد فوري (UC-05 & FR-4.1):</strong> عند دفع رسوم حكومية لطلب معين، سجل الحركة هنا؛ ستلاحظ خصمها فوراً من رصيد الكاش بالدرج وفصلها عن صافي أرباح المكتبة.</li>
                            <li><strong>المسحوبات والمصروفات (FR-4.2):</strong> سجل مسحوبات ورق التصوير أو الأحبار أو النثريات لتخصم فوراً من كاش الدرج.</li>
                            <li><strong>تقفيل الوردية ومطابقة الجرد (UC-09 & FR-4.3):</strong> اكتب الجرد الفعلي للنقود بالدرج؛ سيحسب النظام فوراً المطابقة أو العجز أو الزيادة، وعند تأكيد الإغلاق تُقفل الوردية نهائياً وتُرحل للسجل.</li>
                        </ul>
                    </div>

                </div>
            `;
        },

        // رسم جدول سجل الورديات المغلقة
        renderShiftsHistoryTable: function (shifts) {
            if (!shifts || shifts.length === 0) {
                return '<div class="text-center py-6 text-slate-400 text-xs">لا توجد ورديات مغلقة سابقة.</div>';
            }

            return `
                <div class="overflow-x-auto">
                    <table class="w-full min-w-[600px] text-right text-xs">
                        <thead>
                            <tr class="border-b border-slate-200 text-slate-500 font-medium">
                                <th class="pb-2">رقم الوردية</th>
                                <th class="pb-2">الموظف والنوع</th>
                                <th class="pb-2">تاريخ الفتح والإغلاق</th>
                                <th class="pb-2">مبيعات الكاش</th>
                                <th class="pb-2">فوري / مصروفات</th>
                                <th class="pb-2">المتوقع</th>
                                <th class="pb-2">الفعلي</th>
                                <th class="pb-2 text-left">المطابقة / العجز</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100">
                            ${shifts.map(s => {
                                const varVal = s.variance || 0;
                                return `
                                    <tr>
                                        <td class="py-2.5 font-mono font-bold text-slate-800">#${esc(s.id)}</td>
                                        <td class="py-2.5">
                                            <span class="font-bold text-slate-800 block">${esc(s.employeeName)}</span>
                                            <span class="text-[10px] text-slate-500">${esc(s.shiftType)}</span>
                                        </td>
                                        <td class="py-2.5 text-slate-500 text-[11px] font-mono leading-tight">
                                            <div>${esc(s.openedAt)}</div>
                                            <div class="text-slate-400">${esc(s.closedAt || 'مغلقة')}</div>
                                        </td>
                                        <td class="py-2.5 font-mono text-slate-800">${esc((s.cashSales || 0) + (s.applicationsCash || 0))} ج.م</td>
                                        <td class="py-2.5 font-mono text-slate-600 text-[11px]">
                                            فوري: -${esc(s.fawryRemittanceTotal || 0)} | مصاريف: -${esc(s.expensesTotal || 0)}
                                        </td>
                                        <td class="py-2.5 font-mono font-bold text-slate-800">${esc(s.expectedCash || 0)} ج.م</td>
                                        <td class="py-2.5 font-mono font-bold text-slate-900">${esc(s.actualCash !== null ? s.actualCash + ' ج.م' : '-')}</td>
                                        <td class="py-2.5 text-left font-mono">
                                            ${varVal === 0 ? `
                                                <span class="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-bold text-[11px]">مطابقة (0)</span>
                                            ` : varVal > 0 ? `
                                                <span class="text-blue-800 bg-blue-50 px-2 py-0.5 rounded font-bold text-[11px]">زيادة (+${esc(varVal)})</span>
                                            ` : `
                                                <span class="text-red-800 bg-red-50 px-2 py-0.5 rounded font-bold text-[11px]">عجز (${esc(varVal)})</span>
                                            `}
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
    };

    window.App.Shift = Shift;
})();
