/**
 * applications.js - موديول إدارة التقديمات والمسابقات وملف العميل (Mini-CRM)
 * المرحلة 3 - تغطية المتطلبات: FR-2.1, FR-2.2, FR-2.3, FR-2.4, FR-2.5, FR-2.6 وحالات الاستخدام UC-03, UC-04, UC-06
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const Applications = {
        selectedFilter: 'all', // 'all', 'review', 'in_progress', 'appointment', 'completed'
        selectedCompetitionId: 'all',
        searchQuery: '',
        activeAppModalId: null, // رقم الطلب المفتوح في النافذة المنبثقة الشاملة
        newAppStep: 1,
        newAppCompetitionResults: [],

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            document.addEventListener('click', event => {
                const wrapper = document.getElementById('newAppCompetitionSearchWrapper');
                const results = document.getElementById('newAppCompetitionResults');
                if (wrapper && results && !wrapper.contains(event.target)) results.classList.add('hidden');
            });
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'applications') {
                    this.render();
                    if (this.activeAppModalId) {
                        this.renderAppDetailsModalContent(this.activeAppModalId);
                        const modal = document.getElementById('appDetailsModal');
                        if (modal) {
                            modal.classList.remove('hidden');
                            modal.classList.add('flex');
                        }
                    }
                }
            });
        },

        getAppointmentStatus: function (app) {
            if (!app?.nextAppointmentDate || app.status === 'مكتمل') return null;

            const formatLocalDate = date => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };
            const todayDate = new Date();
            const today = formatLocalDate(todayDate);
            const tomorrowDate = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() + 1);
            const tomorrow = formatLocalDate(tomorrowDate);
            const appointmentDate = String(app.nextAppointmentDate);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) return null;

            if (appointmentDate < today) {
                return { kind: 'overdue', label: 'موعد متأخر', badgeClass: 'bg-red-50 text-red-800 border-red-200' };
            }
            if (appointmentDate === today) {
                return { kind: 'today', label: 'موعد اليوم', badgeClass: 'bg-red-50 text-red-800 border-red-200' };
            }
            if (appointmentDate === tomorrow) {
                return { kind: 'tomorrow', label: 'موعد غداً', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' };
            }
            return { kind: 'upcoming', label: 'موعد قادم', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' };
        },

        togglePaper: function (appId, stageId, paperIndex, isReceived) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            const competition = (window.App.Store.get('competitions') || []).find(item => item.id === app?.competitionId);
            const stage = competition?.stages?.find(item => Number(item.id) === Number(stageId));
            const paperName = stage?.papers?.[Number(paperIndex)];
            if (typeof paperName !== 'string') return;

            try {
                window.App.Store.toggleApplicationPaper(appId, stageId, paperName, Boolean(isReceived));
                window.App.showToast(isReceived ? 'تم تسجيل استلام الورقة' : 'تم تحديث قائمة الأوراق', 'success');
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تحديث قائمة الأوراق', 'error');
            }
        },

        fillMissingPapersMessage: function (appId) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            if (!app) return;
            const competition = (window.App.Store.get('competitions') || []).find(item => item.id === app.competitionId);
            const stage = competition?.stages?.find(item => Number(item.id) === Number(app.currentStageId));
            const papers = Array.isArray(stage?.papers) ? stage.papers : [];
            const stageKey = 'stage_' + Number(app.currentStageId);
            const received = app.receivedPapersByStage?.[stageKey] || [];
            const missingPapers = papers.filter(paper => !received.includes(paper));
            if (!missingPapers.length) {
                window.App.showToast('كل أوراق المرحلة مسجلة كمستلمة', 'info');
                return;
            }

            const messageInput = document.getElementById('appCustomMessageInput');
            if (messageInput) {
                messageInput.value = `يرجى إحضار الأوراق الناقصة لاستكمال المرحلة: ${missingPapers.join('، ')}`;
                messageInput.focus();
            }
            window.App.showToast('تمت تعبئة رسالة الأوراق الناقصة، راجعها قبل النشر', 'success');
        },

        saveAppAppointment: function (e, appId) {
            e.preventDefault();
            const appointmentDate = document.getElementById('appAppointmentDateInput')?.value || '';
            const appointmentNote = document.getElementById('appAppointmentNoteInput')?.value || '';
            try {
                window.App.Store.updateApplicationAppointment(appId, appointmentDate, appointmentNote);
                window.App.showToast(appointmentDate ? 'تم حفظ الميعاد القادم للطلب' : 'تم مسح الميعاد القادم للطلب', 'success');
            } catch (error) {
                window.App.showToast(error.message || 'تعذر حفظ الميعاد', 'error');
            }
        },

        clearAppAppointment: function (appId) {
            try {
                window.App.Store.updateApplicationAppointment(appId, '', '');
                window.App.showToast('تم مسح الميعاد القادم للطلب', 'success');
            } catch (error) {
                window.App.showToast(error.message || 'تعذر مسح الميعاد', 'error');
            }
        },

        // فتح نافذة إنشاء تقديم جديد
        showNewAppModal: function () {
            const modal = document.getElementById('newApplicationModal');
            if (modal) {
                this.resetNewAppForm();
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeNewAppModal: function () {
            const modal = document.getElementById('newApplicationModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        resetNewAppForm: function () {
            const comps = window.App.Store.get('competitions') || [];
            const compSelect = document.getElementById('newAppCompSelect');
            if (compSelect && comps.length > 0) {
                compSelect.value = comps[0].id;
                const compSearch = document.getElementById('newAppCompetitionSearch');
                if (compSearch) compSearch.value = comps[0].title || '';
                this.onCompSelectChange(comps[0].id);
            }
            ['newAppClientId', 'newAppClientSearch', 'newAppClientName', 'newAppPhone', 'newAppNationalId', 'newAppGovEmail', 'newAppGovPassword'].forEach(id => {
                const field = document.getElementById(id);
                if (field) field.value = '';
            });
            document.getElementById('newAppClientResults')?.classList.add('hidden');
            const results = document.getElementById('newAppClientResults');
            if (results) results.innerHTML = '';
        },

        onNewAppCompetitionSearch: function (query) {
            const results = document.getElementById('newAppCompetitionResults');
            if (!results) return;
            const competitions = window.App.Store.get('competitions') || [];
            this.newAppCompetitionResults = window.App.Search.filterAndSort(competitions, query, competition => [
                competition.title,
                competition.category,
                ...(competition.stages || []).map(stage => stage.name)
            ]);
            results.innerHTML = this.newAppCompetitionResults.length
                ? this.newAppCompetitionResults.map((competition, index) => {
                    const firstStage = competition.stages?.[0];
                    return `
                        <button type="button" onmousedown="event.preventDefault()" onclick="window.App.Applications.selectNewAppCompetition(${index})" class="w-full text-right p-2.5 border-b border-slate-100 last:border-b-0 hover:bg-blue-50 transition">
                            <span class="block font-semibold text-slate-800">${esc(competition.title)}</span>
                            <span class="block text-[10px] text-slate-500">${esc(competition.category || 'جهة حكومية')}${firstStage ? ` · المرحلة الأولى: ${esc(firstStage.price)} ج.م` : ''} · ${(competition.stages || []).length} مراحل</span>
                        </button>
                    `;
                }).join('')
                : '<div class="px-3 py-2 text-slate-400">لا توجد مسابقات مطابقة</div>';
            results.classList.remove('hidden');
        },

        onNewAppCompetitionInput: function (query) {
            const select = document.getElementById('newAppCompSelect');
            const selected = (window.App.Store.get('competitions') || []).find(item => item.id === select?.value);
            if (select && window.App.Search.normalize(query) !== window.App.Search.normalize(selected?.title || '')) select.value = '';
            this.onNewAppCompetitionSearch(query);
        },

        onNewAppCompetitionKeyDown: function (event) {
            if (event.key !== 'Enter' || !this.newAppCompetitionResults.length) return;
            event.preventDefault();
            this.selectNewAppCompetition(0);
        },

        selectNewAppCompetition: function (index) {
            const competition = this.newAppCompetitionResults[Number(index)];
            if (!competition) return;
            const select = document.getElementById('newAppCompSelect');
            const search = document.getElementById('newAppCompetitionSearch');
            if (select) select.value = competition.id;
            if (search) search.value = competition.title || '';
            document.getElementById('newAppCompetitionResults')?.classList.add('hidden');
            this.onCompSelectChange(competition.id);
        },

        onNewAppClientSearch: function (query) {
            const results = document.getElementById('newAppClientResults');
            if (!results) return;
            const clients = window.App.Store.get('clients') || [];
            const matches = window.App.Search.filterAndSort(clients, query, client => [
                client.name, client.phone, client.email, client.nationalId
            ]).slice(0, 8);

            results.innerHTML = matches.map(client => `
                <button type="button" onclick="window.App.Applications.selectExistingClientForNewApp('${esc(safeId(client.id))}')"
                    class="w-full text-right p-2 border-b border-slate-100 last:border-b-0 hover:bg-blue-50 transition">
                    <span class="block font-semibold text-slate-800">${esc(client.name)}</span>
                    <span class="block text-[10px] text-slate-500">${esc(client.phone || 'بدون تليفون')} ${client.email ? `• ${esc(client.email)}` : ''}</span>
                </button>
            `).join('');
            results.classList.toggle('hidden', matches.length === 0 || !String(query || '').trim());
        },

        selectExistingClientForNewApp: function (clientId) {
            const client = (window.App.Store.get('clients') || []).find(item => safeId(item.id) === safeId(clientId));
            if (!client) return;
            const fields = {
                newAppClientId: client.id,
                newAppClientName: client.name || '',
                newAppPhone: client.phone || '',
                newAppNationalId: client.nationalId || '',
                newAppGovEmail: client.govEmail || client.govUsername || '',
                newAppGovPassword: client.govPassword || client.govPasswordEncrypted || ''
            };
            Object.entries(fields).forEach(([id, value]) => {
                const field = document.getElementById(id);
                if (field) field.value = value;
            });
            document.getElementById('newAppClientResults')?.classList.add('hidden');
            window.App.showToast('تم اختيار ملف العميل المسجل', 'success');
        },

        clearNewAppClientSelection: function () {
            const clientId = document.getElementById('newAppClientId');
            if (clientId) clientId.value = '';
        },

        onCompSelectChange: function (compId) {
            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) return;

            const stage1 = comp.stages && comp.stages[0] ? comp.stages[0] : { name: 'المرحلة الأولى', price: 100, papers: [] };
            
            const stageNameEl = document.getElementById('newAppStageName');
            const stagePriceEl = document.getElementById('newAppStagePrice');
            const papersListEl = document.getElementById('newAppRequiredPapers');
            const paidAmountInput = document.getElementById('newAppPaidAmount');

            if (stageNameEl) stageNameEl.textContent = stage1.name;
            if (stagePriceEl) stagePriceEl.textContent = stage1.price + ' ج.م';
            if (paidAmountInput) paidAmountInput.value = stage1.price;

            if (papersListEl) {
                papersListEl.innerHTML = (stage1.papers || []).map(p => `
                    <span class="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] border border-slate-200">
                        <i class="fa-solid fa-file-circle-check text-slate-500 text-[10px]"></i>
                        <span>${esc(p)}</span>
                    </span>
                `).join('');
            }
        },

        // حفظ طلب التقديم الجديد (UC-03: In-library flow)
        handleCreateApplication: function (e) {
            e.preventDefault();
            const compId = document.getElementById('newAppCompSelect').value;
            const clientName = document.getElementById('newAppClientName').value.trim();
            const phone = document.getElementById('newAppPhone').value.trim();
            const nationalId = document.getElementById('newAppNationalId').value.trim();
            const paidAmount = parseFloat(document.getElementById('newAppPaidAmount').value) || 0;
            const paymentMethod = document.querySelector('input[name="newAppPaymentMethod"]:checked')?.value || 'كاش';
            const govEmail = document.getElementById('newAppGovEmail').value.trim();
            const govPassword = document.getElementById('newAppGovPassword').value.trim();

            if (!clientName) {
                window.App.showToast('اسم العميل مطلوب', 'error');
                return;
            }

            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) {
                window.App.showToast('اختر المسابقة من نتائج البحث قبل إنشاء الطلب', 'error');
                return;
            }

            const stage1 = comp.stages[0] || { id: 1, name: 'المرحلة الأولى', price: 100 };

            try {
                const newApp = window.App.Store.createApplication({
                    competitionId: comp.id,
                    competitionTitle: comp.title,
                    clientName: clientName,
                    phone: phone,
                    nationalId: nationalId,
                    clientId: document.getElementById('newAppClientId')?.value || null,
                    stageId: stage1.id,
                    stageName: stage1.name,
                    stagePrice: stage1.price,
                    paidAmount: paidAmount,
                    paymentMethod: paymentMethod,
                    status: 'جاري التنفيذ',
                    govEmail: govEmail,
                    govPassword: govPassword,
                    attachments: [
                        { name: 'صورة_البطاقة_الشخصية.jpg', url: 'https://placehold.co/400x250/png?text=National+ID', uploadedAt: new Date().toLocaleDateString('ar-EG') }
                    ]
                });

                this.closeNewAppModal();
                window.App.showToast(`تم إنشاء طلب التقديم #${newApp.id} للعميل ${clientName} بنجاح!`, 'success');
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // فتح نافذة تفاصيل التقديم وملف العميل الشامل
        showAppDetailsModal: function (appId) {
            this.activeAppModalId = appId;
            const modal = document.getElementById('appDetailsModal');
            if (modal) {
                this.renderAppDetailsModalContent(appId);
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeAppDetailsModal: function () {
            this.activeAppModalId = null;
            const modal = document.getElementById('appDetailsModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        // رسم محتوى نافذة تفاصيل التقديم
        renderAppDetailsModalContent: function (appId) {
            const container = document.getElementById('appDetailsModalBody');
            if (!container) return;

            const apps = window.App.Store.get('applications') || [];
            const app = apps.find(a => a.id === appId);
            if (!app) {
                container.innerHTML = '<div class="p-6 text-center text-slate-400">الطلب غير موجود</div>';
                return;
            }

            const clients = window.App.Store.get('clients') || [];
            const client = clients.find(c => c.id === app.clientId || (app.nationalId && c.nationalId === app.nationalId)) || {
                name: app.clientName,
                phone: app.phone,
                nationalId: app.nationalId,
                totalDebt: app.remainingDebt || 0,
                hasTrustCard: false,
                trustCardNote: ''
            };

            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === app.competitionId) || { stages: [] };

            // تحديد المرحلة التالية إن وجدت
            const currentStageIndex = comp.stages.findIndex(s => s.id === app.currentStageId);
            const nextStage = comp.stages[currentStageIndex + 1];
            const currentStage = comp.stages.find(stage => Number(stage.id) === Number(app.currentStageId)) || null;
            const currentStagePapers = Array.isArray(currentStage?.papers) ? currentStage.papers : [];
            const currentStageKey = 'stage_' + Number(app.currentStageId);
            const receivedCurrentStagePapers = Array.isArray(app.receivedPapersByStage?.[currentStageKey])
                ? app.receivedPapersByStage[currentStageKey]
                : [];
            const receivedPaperCount = currentStagePapers.filter(paper => receivedCurrentStagePapers.includes(paper)).length;
            const missingCurrentStagePapers = currentStagePapers.filter(paper => !receivedCurrentStagePapers.includes(paper));
            const appointmentStatus = this.getAppointmentStatus(app);

            // كود رسالة الواتساب الجاهزة
            const cleanPhone = (app.phone || '').replace(/[^0-9]/g, '');
            const waNumber = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;
            const encodedMsg = encodeURIComponent(`مرحباً أستاذ ${app.clientName}، بخصوص تقديمك على (${app.competitionTitle}) بمكتبة المتفوقين:\n${app.lastMessage}`);
            const waLink = window.App.Security.safeUrl(waNumber ? `https://wa.me/${waNumber}?text=${encodedMsg}` : '#', '#');

            container.innerHTML = `
                <!-- رأس تفاصيل الطلب -->
                <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
                    <div>
                        <div class="flex items-center gap-2 mb-1">
                            <span class="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">#${esc(app.id)}</span>
                            <span class="font-bold text-slate-900 text-sm">${esc(app.competitionTitle)}</span>
                        </div>
                        <div class="text-xs text-slate-500">
                            تاريخ الإنشاء: ${esc(app.createdAt)} • المرحلة الحالية: <span class="font-bold text-slate-800">${esc(app.currentStageName)}</span>
                        </div>
                    </div>

                    <!-- شارة الحالة الحالية للطلب + قائمة التغيير اليدوي للحالة (FR-2.6) -->
                    <div class="flex items-center gap-2">
                        <select onchange="window.App.Applications.changeStatusManual('${safeId(app.id)}', this.value)"
                            class="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1E40AF]">
                            <option value="قيد مراجعة الدفع" ${app.status === 'قيد مراجعة الدفع' ? 'selected' : ''}>قيد مراجعة الدفع</option>
                            <option value="بانتظار الحضور للدفع بالمكتبة" ${app.status === 'بانتظار الحضور للدفع بالمكتبة' ? 'selected' : ''}>بانتظار الحضور للدفع بالمكتبة</option>
                            <option value="جاري التنفيذ" ${app.status === 'جاري التنفيذ' ? 'selected' : ''}>جاري التنفيذ</option>
                            <option value="تم عمل الحساب - بانتظار القبول" ${app.status === 'تم عمل الحساب - بانتظار القبول' ? 'selected' : ''}>تم عمل الحساب - بانتظار القبول</option>
                            <option value="مطلوب أوراق المرحلة التالية" ${app.status === 'مطلوب أوراق المرحلة التالية' ? 'selected' : ''}>مطلوب أوراق المرحلة التالية</option>
                            <option value="مكتمل" ${app.status === 'مكتمل' ? 'selected' : ''}>مكتمل</option>
                        </select>
                    </div>
                </div>

                <!-- إذا كان الطلب وارد إلكترونياً وبحالة قيد مراجعة الدفع: زر تأكيد التحويل وبدء التنفيذ -->
                ${app.status === 'قيد مراجعة الدفع' ? `
                    <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap gap-2 items-center justify-between text-xs text-amber-900 mb-4 animate-fade-in">
                        <div class="flex items-center gap-2.5">
                            <i class="fa-solid fa-clock-rotate-left text-amber-700 text-sm"></i>
                            <div>
                                <span class="font-bold block">طلب أونلاين بانتظار تأكيد التحويل</span>
                                <span class="text-[11px] text-amber-800">طريقة الدفع: ${esc(app.paymentMethod)} • المبلغ المطلوب اعتماده: ${esc(app.paidAmount)} ج.م</span>
                            </div>
                        </div>
                        <button onclick="window.App.Applications.confirmPayment('${safeId(app.id)}')"
                            class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-1.5 px-3.5 rounded-lg text-xs transition flex items-center gap-1.5 shadow-xs">
                            <i class="fa-solid fa-check text-xs"></i>
                            <span>تأكيد التحويل وبدء التنفيذ</span>
                        </button>
                    </div>
                ` : ''}

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">

                    <!-- العمود الأيمن: شريط المراحل + الحسابات + الإجراءات (7 أعمدة) -->
                    <div class="lg:col-span-7 space-y-4">
                        
                        <!-- 1. شريط تتبع مراحل المسابقة (Stepper - FR-2.2) -->
                        <div class="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                            <h4 class="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                                <i class="fa-solid fa-stairs text-slate-500 text-xs"></i>
                                <span>مراحل المسابقة والتقدم التدريجي:</span>
                            </h4>
                            <div class="space-y-2">
                                ${comp.stages.map((stage, idx) => {
                                    const isCurrent = stage.id === app.currentStageId;
                                    const isDone = stage.id < app.currentStageId || app.status === 'مكتمل';
                                    return `
                                        <div class="p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                                            isCurrent ? 'bg-white border-slate-900 shadow-xs font-bold text-slate-900' :
                                            isDone ? 'bg-slate-100/80 border-slate-200 text-slate-600' :
                                            'bg-slate-50/50 border-slate-200/60 text-slate-400'
                                        }">
                                            <div class="flex items-center gap-2">
                                                <span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                                    isCurrent ? 'bg-slate-900 text-white' :
                                                    isDone ? 'bg-emerald-700 text-white' :
                                                    'bg-slate-200 text-slate-600'
                                                }">
                                                    ${isDone ? '<i class="fa-solid fa-check text-[9px]"></i>' : idx + 1}
                                                </span>
                                                <span>${esc(stage.name)}</span>
                                            </div>
                                            <div class="flex items-center gap-2 font-mono">
                                                <span>${esc(stage.price)} ج.م</span>
                                                ${isCurrent ? '<span class="text-[10px] bg-slate-900 text-white px-1.5 py-0.5 rounded">المرحلة الجارية</span>' : ''}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>

                            <!-- زر ترقية وتفعيل المرحلة التالية إن وجدت (UC-04) -->
                            ${nextStage && app.status !== 'مكتمل' ? `
                                <div class="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                                    <div class="text-[11px] text-slate-600 leading-tight">
                                        المرحلة التالية المتاحة: <span class="font-bold text-slate-800">${esc(nextStage.name)}</span> (${esc(nextStage.price)} ج.م)
                                    </div>
                                    <button onclick="window.App.Applications.showAdvanceStageModal('${safeId(app.id)}', '${safeId(nextStage.id)}')"
                                        class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-1.5 px-3 rounded-lg text-xs transition flex items-center gap-1.5 shadow-xs">
                                        <i class="fa-solid fa-arrow-turn-down text-[10px]"></i>
                                        <span>تفعيل المرحلة التالية</span>
                                    </button>
                                </div>
                            ` : app.status !== 'مكتمل' ? `
                                <div class="mt-3 pt-2 border-t border-slate-200 text-left">
                                    <button onclick="window.App.Applications.markAsCompleted('${safeId(app.id)}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                        <i class="fa-solid fa-check-double ml-1"></i> إغلاق الطلب كمكتمل نهائياً
                                    </button>
                                </div>
                            ` : ''}
                        </div>

                        <!-- قائمة مراجعة أوراق المرحلة الحالية -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-xs">
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                <h4 class="font-bold text-slate-900">مراجعة أوراق المرحلة الحالية (Checklist)</h4>
                                <span class="px-2 py-1 rounded-full border text-[10px] font-bold ${receivedPaperCount === currentStagePapers.length ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}">
                                    مستلم ${receivedPaperCount} من ${currentStagePapers.length}
                                </span>
                            </div>
                            ${currentStagePapers.length ? `
                                <div class="space-y-1.5">
                                    ${currentStagePapers.map((paper, idx) => `
                                        <label class="flex items-start gap-2 p-2 bg-slate-50 border border-slate-100 rounded-lg cursor-pointer">
                                            <input type="checkbox" ${receivedCurrentStagePapers.includes(paper) ? 'checked' : ''}
                                                onchange="window.App.Applications.togglePaper('${safeId(app.id)}', ${Number(currentStage?.id) || 0}, ${idx}, this.checked)"
                                                class="mt-0.5 rounded text-emerald-700 focus:ring-emerald-600">
                                            <span class="text-slate-700 leading-relaxed">${esc(paper)}</span>
                                        </label>
                                    `).join('')}
                                </div>
                                ${missingCurrentStagePapers.length ? `
                                    <button type="button" onclick="window.App.Applications.fillMissingPapersMessage('${safeId(app.id)}')"
                                        class="text-[10px] text-[#1E40AF] hover:underline font-semibold">تعبئة النواقص في رسالة العميل</button>
                                ` : '<div class="text-[10px] text-emerald-700 font-semibold">اكتملت أوراق المرحلة الحالية.</div>'}
                            ` : '<div class="text-[11px] text-slate-500">لا توجد أوراق محددة لهذه المرحلة.</div>'}
                        </div>

                        <!-- تحديد الميعاد القادم للطلب -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-xs">
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                <h4 class="font-bold text-slate-900">الميعاد القادم للطلب</h4>
                                ${appointmentStatus ? `<span class="px-2 py-1 rounded-full border text-[10px] font-bold ${appointmentStatus.badgeClass}">${esc(appointmentStatus.label)}</span>` : ''}
                            </div>
                            <form onsubmit="window.App.Applications.saveAppAppointment(event, '${safeId(app.id)}')" class="space-y-2">
                                <input type="date" id="appAppointmentDateInput" value="${esc(app.nextAppointmentDate || '')}"
                                    class="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1E40AF]">
                                <input type="text" id="appAppointmentNoteInput" value="${esc(app.nextAppointmentNote || '')}" maxlength="160" placeholder="بيان الميعاد (مثال: اختبار الهيئة / سحب الملف)"
                                    class="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1E40AF]">
                                <div class="flex flex-wrap gap-2">
                                    <button type="submit" class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold px-3 py-1.5 rounded-lg text-[11px]">حفظ الميعاد</button>
                                    ${app.nextAppointmentDate ? `<button type="button" onclick="window.App.Applications.clearAppAppointment('${safeId(app.id)}')" class="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-lg text-[11px]">مسح</button>` : ''}
                                </div>
                            </form>
                        </div>

                        <!-- 2. الوضع المالي للمرحلة الحالية (FR-2.3) -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span class="font-bold text-slate-900">الحساب المالي للطلب:</span>
                                <span class="font-mono text-slate-500">طريقة الدفع: ${esc(app.paymentMethod)}</span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
                                <div class="p-2 bg-slate-50 rounded border border-slate-200">
                                    <div class="text-[11px] text-slate-500">تكلفة المرحلة</div>
                                    <div class="font-bold font-mono text-slate-900 text-xs mt-0.5">${esc(app.stagePrice)} ج.م</div>
                                </div>
                                <div class="p-2 bg-slate-50 rounded border border-slate-200">
                                    <div class="text-[11px] text-slate-500">المدفوع نقداً</div>
                                    <div class="font-bold font-mono text-emerald-800 text-xs mt-0.5">${esc(app.paidAmount)} ج.م</div>
                                </div>
                                <div class="p-2 bg-slate-50 rounded border border-slate-200">
                                    <div class="text-[11px] text-slate-500">المتبقي (آجل)</div>
                                    <div class="font-bold font-mono ${app.remainingDebt > 0 ? 'text-amber-800' : 'text-slate-700'} text-xs mt-0.5">
                                        ${esc(app.remainingDebt)} ج.م
                                    </div>
                                </div>
                            </div>

                            ${app.remainingDebt > 0 ? `
                                <div class="p-2 bg-amber-50 rounded border border-amber-200 text-amber-900 text-[11px] flex flex-wrap gap-2 items-center justify-between">
                                    <span><i class="fa-solid fa-triangle-exclamation text-amber-600 text-xs ml-1"></i> متبقي على العميل مبلغ ${esc(app.remainingDebt)} ج.م مسجل كمديونية.</span>
                                    <button onclick="window.App.Applications.settleAppDebt('${safeId(app.id)}')" class="bg-amber-800 hover:bg-amber-900 text-white px-2 py-0.5 rounded text-[10px] font-semibold">
                                        تحصيل المتبقي الآن
                                    </button>
                                </div>
                            ` : ''}
                        </div>

                        <!-- 3. المرفقات المؤقتة وسياسة الاحتفاظ (FR-2.5) -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 text-xs">
                            <div class="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                                <div class="font-bold text-slate-900 flex items-center gap-1.5">
                                    <i class="fa-solid fa-paperclip text-slate-500"></i>
                                    <span>المرفقات والوثائق المؤقتة (${(app.attachments || []).length})</span>
                                </div>
                                <span class="text-[10px] text-slate-400">تحذف تلقائياً بعد 30 يوماً من الاكتمال</span>
                            </div>

                            ${(app.attachments || []).length === 0 ? `
                                <div class="text-center py-4 text-slate-400 text-xs">لا توجد صور أو ملفات مرفقة حالياً.</div>
                            ` : `
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    ${app.attachments.map((att, attIdx) => `
                                        <div class="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2">
                                            <div class="truncate flex items-center gap-1.5">
                                                <i class="fa-regular fa-image text-slate-500"></i>
                                                <a href="${esc(window.App.Security.safeUrl(att.url, '#'))}" target="_blank" rel="noopener noreferrer" class="truncate font-semibold text-slate-800 hover:underline text-[11px]">${esc(att.name)}</a>
                                            </div>
                                            <button onclick="window.App.Applications.deleteAttachment('${safeId(app.id)}', ${attIdx})" title="حذف المرفق حفاظاً على الخصوصية" class="text-slate-400 hover:text-red-700 p-1 shrink-0">
                                                <i class="fa-solid fa-trash-can text-[11px]"></i>
                                            </button>
                                        </div>
                                    `).join('')}
                                </div>
                            `}

                            <!-- زر إضافة مرفق سريع -->
                            <div class="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-end">
                                <button onclick="window.App.Applications.showAddAttachmentModal('${safeId(app.id)}')" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-[11px] font-semibold transition border border-slate-200">
                                    <i class="fa-solid fa-plus text-[10px] ml-1"></i> رفع مستند جديد للطلب
                                </button>
                            </div>
                        </div>

                    </div>

                    <!-- العمود الأيسر: ملف العميل الدائم + حساب الوزارة + التواصل والرسائل (5 أعمدة) -->
                    <div class="lg:col-span-5 space-y-4">
                        
                        <!-- 1. ملف العميل الدائم وحساب الوزارة المشفر (FR-2.4) -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3 text-xs">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                                <div class="flex items-center gap-2">
                                    <div class="w-7 h-7 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center font-bold text-xs">
                                        ${esc((app.clientName || '?').charAt(0))}
                                    </div>
                                    <div class="leading-tight">
                                        <div class="font-bold text-slate-900">${esc(app.clientName)}</div>
                                        <div class="text-[10px] text-slate-500 font-mono">${esc(app.phone || 'بدون تليفون')}</div>
                                    </div>
                                </div>
                                <div class="text-left font-mono">
                                    <span class="text-[10px] text-slate-400 block">إجمالي الآجل</span>
                                    <span class="font-bold ${client.totalDebt > 0 ? 'text-amber-800' : 'text-slate-700'}">${esc(client.totalDebt || 0)} ج.م</span>
                                </div>
                            </div>

                            <!-- الرقم القومي -->
                            <div>
                                <span class="text-[11px] text-slate-500 block mb-0.5">الرقم القومي (14 رقم):</span>
                                <div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded px-2 py-1 font-mono text-slate-800">
                                    <span>${esc(app.nationalId || 'غير مسجل')}</span>
                                    ${app.nationalId ? `
                                        <button onclick="window.App.Applications.copyAppField('${safeId(app.id)}', 'nationalId')" class="text-slate-400 hover:text-slate-700 p-0.5" title="نسخ">
                                            <i class="fa-regular fa-copy text-[11px]"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>

                            <!-- حساب الدخول للموقع الحكومي (مشفر / محمي بضغطة زر للنسخ - FR-2.4) -->
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                                <div class="flex items-center justify-between text-slate-700 font-bold text-[11px]">
                                    <span class="flex items-center gap-1">
                                        <i class="fa-solid fa-lock text-slate-500"></i>
                                        <span>حساب التقديم الحكومي:</span>
                                    </span>
                                    <span class="text-[10px] text-emerald-800 font-medium">محفوظ في ملف العميل</span>
                                </div>
                                <div>
                                    <span class="text-[10px] text-slate-500 block">اسم المستخدم / الإيميل:</span>
                                    <div class="flex items-center justify-between bg-white border border-slate-200 rounded px-2 py-1 font-mono text-slate-900 mt-0.5">
                                        <span class="truncate">${esc(app.govEmail || client.govUsername || 'لم يسجل بعد')}</span>
                                        ${(app.govEmail || client.govUsername) ? `
                                            <button onclick="window.App.Applications.copyAppField('${safeId(app.id)}', 'govEmail')" class="text-slate-400 hover:text-slate-700" title="نسخ">
                                                <i class="fa-regular fa-copy text-[11px]"></i>
                                            </button>
                                        ` : ''}
                                    </div>
                                </div>
                                <div>
                                    <span class="text-[10px] text-slate-500 block">كلمة المرور الحكومية:</span>
                                    <div class="flex items-center justify-between bg-white border border-slate-200 rounded px-2 py-1 font-mono text-slate-900 mt-0.5">
                                        <span id="govPasswordMasked">••••••••••</span>
                                        <div class="flex items-center gap-1.5">
                                            <button onclick="window.App.Applications.togglePasswordVisibility('${safeId(app.id)}')" class="text-slate-400 hover:text-slate-700" title="إظهار / إخفاء">
                                                <i id="govPasswordEyeIcon" class="fa-regular fa-eye text-[11px]"></i>
                                            </button>
                                            ${(app.govPassword || client.govPasswordEncrypted) ? `
                                                <button onclick="window.App.Applications.copyAppField('${safeId(app.id)}', 'govPassword')" class="text-slate-400 hover:text-slate-700" title="نسخ">
                                                    <i class="fa-regular fa-copy text-[11px]"></i>
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                                <button onclick="window.App.Applications.showGovAccountModal('${safeId(app.id)}')" class="text-[11px] text-[#1E40AF] hover:underline font-semibold block text-left">
                                    تعديل بيانات الحساب الحكومي
                                </button>
                            </div>

                            <!-- خانة بطاقة أو ورق أمانة (FR-2.4) -->
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
                                <label class="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" id="trustCardCheckbox" ${client.hasTrustCard ? 'checked' : ''}
                                        onchange="window.App.Applications.updateTrustCard('${safeId(client.id)}', this.checked)"
                                        class="rounded text-slate-900 focus:ring-slate-800">
                                    <span class="font-bold text-slate-800 text-[11px]">تم ترك بطاقة رقم قومي أو ورق أمانة بالمكتبة</span>
                                </label>
                                <input type="text" id="trustCardNoteInput" 
                                    placeholder="ملاحظة الأمانة (مثال: البطاقة الأصلية لحين سداد الباقي)"
                                    value="${esc(client.trustCardNote || '')}"
                                    onchange="window.App.Applications.saveTrustCardNote('${safeId(client.id)}', this.value)"
                                    class="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px] focus:outline-none focus:border-slate-800">
                            </div>
                        </div>

                        <!-- 2. رسائل المتابعة والتواصل (FR-2.6 & UC-06) -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-xs">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span class="font-bold text-slate-900">رسائل المتابعة وتحديث العميل:</span>
                                <span class="text-[10px] text-slate-400">تظهر فوراً في بوابة العميل</span>
                            </div>

                            <!-- قوالب جاهزة سريعة -->
                            <div>
                                <label class="block text-[11px] text-slate-500 mb-1">اختر قالباً جاهزاً أو اكتب نصاً حراً:</label>
                                <select onchange="document.getElementById('appCustomMessageInput').value = this.value" class="w-full p-1.5 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-800 focus:outline-none">
                                    <option value="">-- اختر رسالة نموذجية --</option>
                                    <option value="ميعادك نزل، شرفنا في المكتبة نستعلم ونطبعلك بطاقة التردد والورق">ميعادك نزل، شرفنا في المكتبة نستعلم ونطبعلك الورق</option>
                                    <option value="تم تسجيل الحساب المبدئي بنجاح على موقع الوزارة، وبانتظار موعد سحب الملف">تم تسجيل الحساب بنجاح وبانتظار موعد سحب الملف</option>
                                    <option value="مطلوب إحضار أصل شهادة الميلاد والفيش الجنائي لاستكمال أوراق المرحلة التالية">مطلوب أوراق المرحلة التالية (شهادة ميلاد وفيش جنائي)</option>
                                    <option value="تم القبول المبدئي، يرجى التوجه للمكتبة لتوريد الرسوم وسحب الملف">تم القبول المبدئي، شرفنا لسحب الملف وتوريد الرسوم</option>
                                </select>
                            </div>

                            <textarea id="appCustomMessageInput" rows="3"
                                class="w-full p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                                placeholder="اكتب رسالة التحديث للعميل هنا...">${esc(app.lastMessage || '')}</textarea>

                            <!-- أزرار الإرسال والتواصل -->
                            <div class="flex flex-wrap items-center gap-2 pt-1">
                                <button onclick="window.App.Applications.saveAppMessage('${safeId(app.id)}')"
                                    class="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3 rounded text-xs transition flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-paper-plane text-[10px]"></i>
                                    <span>حفظ ونشر للبوابة</span>
                                </button>

                                <!-- زر واتساب مباشر مجاني بدون API مدفوع -->
                            <a href="${esc(waLink)}" target="_blank" rel="noopener noreferrer"
                                    class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2 px-3 rounded text-xs transition flex items-center gap-1.5 shadow-xs">
                                    <i class="fa-brands fa-whatsapp text-sm"></i>
                                    <span>واتساب سريع</span>
                                </a>

                                ${app.phone ? `
                                    <a href="tel:${(app.phone || '').replace(/[^0-9+]/g, '')}" class="bg-slate-100 hover:bg-slate-200 text-slate-800 p-2 rounded text-xs border border-slate-200" title="اتصال مباشر">
                                        <i class="fa-solid fa-phone text-xs"></i>
                                    </a>
                                ` : ''}
                            </div>
                        </div>

                    </div>

                </div>
            `;
        },

        // إظهار/إخفاء كلمة المرور الحكومية
        togglePasswordVisibility: function (appId) {
            const el = document.getElementById('govPasswordMasked');
            const icon = document.getElementById('govPasswordEyeIcon');
            if (!el || !icon) return;

            if (el.textContent === '••••••••••') {
                const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
                const client = app && (window.App.Store.get('clients') || []).find(item => item.id === app.clientId);
                const pass = app?.govPassword || client?.govPasswordEncrypted || '';
                el.textContent = pass || 'غير محدد';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                el.textContent = '••••••••••';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        },

        // تأكيد استلام تحويل التقديم وبدء التنفيذ (للطلبات الواردة من بوابة العميل)
        confirmPayment: function (appId) {
            try {
                window.App.Store.confirmApplicationPayment(appId);
                window.App.showToast('تم تأكيد التحويل بنجاح، وتحويل حالة الطلب إلى "جاري التنفيذ" وقيده بالوردية', 'success');
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
                this.renderList();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // تغيير حالة الطلب يدوياً
        changeStatusManual: function (appId, newStatus) {
            try {
                window.App.Store.updateApplicationStatus(appId, newStatus);
                window.App.showToast(`تم تحديث حالة الطلب إلى: [${newStatus}]`, 'info');
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
                this.renderList();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // تعديل بيانات الحساب الحكومي بدون prompt (عبر Modal)
        showGovAccountModal: function (appId) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            if (!app) return;
            const client = (window.App.Store.get('clients') || []).find(item => item.id === app.clientId);
            const modal = document.getElementById('govAccountModal');
            if (modal) {
                document.getElementById('govAccountClientId').value = safeId(client?.id || '');
                document.getElementById('govAccountEmail').value = app.govEmail || client?.govUsername || '';
                document.getElementById('govAccountPassword').value = app.govPassword || client?.govPasswordEncrypted || '';
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeGovAccountModal: function () {
            const modal = document.getElementById('govAccountModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        saveGovAccount: function (e) {
            e.preventDefault();
            const clientId = document.getElementById('govAccountClientId').value;
            const email = document.getElementById('govAccountEmail').value.trim();
            const pass = document.getElementById('govAccountPassword').value.trim();

            try {
                window.App.Store.updateClientGovAccount(clientId, email, pass);
                window.App.showToast('تم حفظ بيانات الحساب الحكومي بنجاح', 'success');
                this.closeGovAccountModal();
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // تحديث أمانة البطاقة
        updateTrustCard: function (clientId, checked) {
            const noteInput = document.getElementById('trustCardNoteInput');
            const note = noteInput ? noteInput.value : '';
            window.App.Store.updateClientTrustCard(clientId, checked, note);
            window.App.showToast(checked ? 'تم إثبات استلام بطاقة/ورق أمانة' : 'تم تسليم الأمانة للعميل', 'info');
        },

        saveTrustCardNote: function (clientId, note) {
            const checked = document.getElementById('trustCardCheckbox')?.checked || false;
            window.App.Store.updateClientTrustCard(clientId, checked, note);
            window.App.showToast('تم حفظ ملاحظة الأمانة', 'success');
        },

        // حفظ رسالة الموظف للبوابة (UC-06)
        saveAppMessage: function (appId) {
            const msg = document.getElementById('appCustomMessageInput').value.trim();
            if (!msg) {
                window.App.showToast('الرجاء كتابة نص الرسالة أولاً', 'error');
                return;
            }
            window.App.Store.updateApplicationStatus(appId, undefined, msg);
            window.App.showToast('تم نشر الرسالة وستظهر للعميل في بوابته فوراً!', 'success');
            if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
        },

        copyAppField: function (appId, fieldKey) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            if (!app) return;
            const client = (window.App.Store.get('clients') || []).find(item => item.id === app.clientId);
            const allowedFields = {
                nationalId: app.nationalId || client?.nationalId || '',
                govEmail: app.govEmail || client?.govUsername || '',
                govPassword: app.govPassword || client?.govPasswordEncrypted || ''
            };
            const value = allowedFields[fieldKey];
            if (value == null) return;
            navigator.clipboard.writeText(String(value)).then(() => {
                const labels = { nationalId: 'الرقم القومي', govEmail: 'الإيميل الحكومي', govPassword: 'كلمة المرور' };
                window.App.showToast(`تم نسخ ${labels[fieldKey] || 'البيانات'}`, 'success');
            }).catch(() => window.App.showToast('تعذر نسخ البيانات إلى الحافظة', 'error'));
        },

        // تفعيل المرحلة التالية للطلب بدون prompt (عبر Modal - UC-04)
        showAdvanceStageModal: function (appId, nextStageId) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            const competition = app && (window.App.Store.get('competitions') || []).find(item => item.id === app.competitionId);
            const nextStage = competition && (competition.stages || []).find(stage => String(stage.id) === String(nextStageId));
            if (!app || !nextStage) return;
            const modal = document.getElementById('advanceStageModal');
            if (modal) {
                document.getElementById('advanceStageAppId').value = safeId(appId);
                document.getElementById('advanceStageJson').value = JSON.stringify(nextStage);
                document.getElementById('advanceStageTitle').textContent = nextStage.name;
                document.getElementById('advanceStageCost').textContent = nextStage.price + ' ج.م';
                document.getElementById('advanceStagePaidInput').value = nextStage.price;
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeAdvanceStageModal: function () {
            const modal = document.getElementById('advanceStageModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        saveAdvanceStage: function (e) {
            e.preventDefault();
            const appId = document.getElementById('advanceStageAppId').value;
            const nextStage = JSON.parse(document.getElementById('advanceStageJson').value);
            const paid = parseFloat(document.getElementById('advanceStagePaidInput').value) || 0;
            const method = document.getElementById('advanceStageMethodSelect').value;

            try {
                window.App.Store.advanceApplicationStage(appId, nextStage, paid, method);
                window.App.showToast(`تم تفعيل (${nextStage.name}) بنجاح!`, 'success');
                this.closeAdvanceStageModal();
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
                this.renderList();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // إغلاق الطلب كمكتمل
        markAsCompleted: function (appId) {
            if (confirm('هل تم الانتهاء من كافة مراحل هذا التقديم وإغلاق الطلب كمكتمل نهائياً؟')) {
                window.App.Store.updateApplicationStatus(appId, 'مكتمل', 'تم اكتمال كافة مراحل التقديم بنجاح. شكراً لثقتكم بمكتبة المتفوقين.');
                window.App.showToast('تم إنهاء الطلب وإغلاقه بنجاح', 'success');
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
                this.renderList();
            }
        },

        // تسوية دين الطلب
        settleAppDebt: function (appId) {
            const apps = window.App.Store.get('applications') || [];
            const app = apps.find(a => a.id === appId);
            if (!app || app.remainingDebt <= 0) return;

            if (confirm(`تسوية وتحصيل متبقي الطلب وقدره ${app.remainingDebt} ج.م نقداً في درج الوردية؟`)) {
                const shift = window.App.Store.get('currentShift');
                const debt = app.remainingDebt;
                app.paidAmount += debt;
                app.totalPaidHistory = (app.totalPaidHistory || 0) + debt;
                app.remainingDebt = 0;
                app.stagePayments = app.stagePayments || [];
                app.stagePayments.push({
                    stageId: app.currentStageId,
                    stageName: 'سداد آجل - ' + (app.currentStageName || ''),
                    price: 0,
                    paid: debt,
                    date: new Date().toLocaleDateString('ar-EG'),
                    isoDate: window.App.Store.getLocalIsoDate()
                });

                // خصم من دين العميل
                if (app.clientId) {
                    const client = (window.App.Store.get('clients') || []).find(c => c.id === app.clientId);
                    if (client) client.totalDebt = Math.max(0, (client.totalDebt || 0) - debt);
                }

                if (shift && shift.status === 'open') {
                    shift.applicationsCash = (shift.applicationsCash || 0) + debt;
                    shift.expectedCash = (shift.expectedCash || 0) + debt;
                    window.App.Store.recordShiftMovement({
                        type: 'application_debt_payment',
                        label: `تحصيل مديونية تقديم - ${app.clientName}`,
                        method: 'كاش',
                        cashDelta: debt,
                        refId: app.id
                    });
                }

                window.App.Store.logAudit('تحصيل آجل تقديم', `تم تحصيل باقي طلب #${app.id} بمبلغ ${debt} ج.م نقداً`);
                window.App.Store.save();
                window.App.showToast('تم سداد المتبقي وقيده في نقدية الوردية بنجاح', 'success');
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
                this.renderList();
            }
        },

        // حذف مرفق مؤقت (FR-2.5)
        deleteAttachment: function (appId, index) {
            if (confirm('حذف هذا المستند نهائياً؟ (يُنصح بالحذف بعد انتهاء مرحلة التقديم حفاظاً على الخصوصية والمساحة)')) {
                window.App.Store.deleteApplicationAttachment(appId, index);
                window.App.showToast('تم حذف المرفق بنجاح', 'info');
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
            }
        },

        // رفع مستند جديد بدون prompt (عبر Modal)
        showAddAttachmentModal: function (appId) {
            const modal = document.getElementById('appAttachmentModal');
            if (modal) {
                document.getElementById('attachmentAppId').value = appId;
                document.getElementById('attachmentDocName').value = '';
                document.getElementById('attachmentFileInput').value = '';
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeAddAttachmentModal: function () {
            const modal = document.getElementById('appAttachmentModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        onAttachmentFileSelected: function (input) {
            if (input.files && input.files[0]) {
                const nameInput = document.getElementById('attachmentDocName');
                if (nameInput && !nameInput.value) {
                    nameInput.value = input.files[0].name;
                }
            }
        },

        saveAttachment: async function (e) {
            e.preventDefault();
            const submitButton = e.submitter || e.currentTarget.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;
            try {
                const appId = document.getElementById('attachmentAppId').value;
                const docName = document.getElementById('attachmentDocName').value.trim();
                const fileInput = document.getElementById('attachmentFileInput');
                const file = fileInput.files && fileInput.files[0];
                if (!docName && !file) {
                    window.App.showToast('اكتب اسم المستند أو اختر ملفاً', 'error');
                    return;
                }

                const app = (window.App.Store.get('applications') || []).find(a => a.id === appId);
                if (!app) {
                    window.App.showToast('طلب التقديم غير موجود', 'error');
                    return;
                }

                let fileUrl = 'https://placehold.co/400x250/png?text=' + encodeURIComponent(docName || file.name);
                if (file) {
                    const validation = window.App.Security.validateFile(file);
                    if (!validation.ok) {
                        window.App.showToast(validation.error, 'error');
                        return;
                    }
                    fileUrl = await window.App.Security.fileToStorableUrl(file, fileUrl);
                }

                const attachmentName = docName || file.name;
                app.attachments = app.attachments || [];
                app.attachments.push({
                    name: attachmentName,
                    originalName: file ? file.name : '',
                    url: window.App.Security.safeUrl(fileUrl, 'https://placehold.co/400x250/png'),
                    uploadedAt: new Date().toLocaleDateString('ar-EG')
                });

                window.App.Store.logAudit('رفع مستند', `تمت إضافة مستند (${attachmentName}) لطلب #${app.id}`);
                window.App.Store.save();
                window.App.showToast('تمت إضافة المستند بنجاح', 'success');
                this.closeAddAttachmentModal();
                if (this.activeAppModalId) this.renderAppDetailsModalContent(this.activeAppModalId);
            } catch (error) {
                window.App.showToast(error.message || 'تعذر حفظ المرفق', 'error');
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        },

        // رسم شاشة التقديمات الرئيسية
        render: function () {
            const container = document.getElementById('view-applications');
            if (!container) return;

            const apps = window.App.Store.get('applications') || [];
            const comps = window.App.Store.get('competitions') || [];
            const filter = this.selectedFilter;
            const compFilter = this.selectedCompetitionId;

            // إحصائيات سريعة
            const pendingReviewCount = apps.filter(a => a.status === 'قيد مراجعة الدفع').length;
            const inProgressCount = apps.filter(a => (
                a.status === 'جاري التنفيذ' || 
                a.status === 'تم عمل الحساب - بانتظار القبول' || 
                a.status === 'مطلوب أوراق المرحلة التالية' || 
                a.status === 'بانتظار الحضور للدفع بالمكتبة'
            )).length;
            const completedCount = apps.filter(a => a.status === 'مكتمل').length;
            const appointmentsCount = apps.filter(app => this.getAppointmentStatus(app) !== null).length;
            const urgentAppointmentsCount = apps.filter(app => {
                const appointment = this.getAppointmentStatus(app);
                return appointment && ['overdue', 'today', 'tomorrow'].includes(appointment.kind);
            }).length;

            container.innerHTML = `
                <div class="space-y-4">

                    <!-- شريط الإحصائيات والإجراء الرئيسي -->
                    <div class="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs flex-1">
                            <div>
                                <span class="text-slate-400 block text-[11px]">إجمالي التقديمات</span>
                                <span class="text-base font-bold font-mono text-slate-900">${apps.length}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">قيد المراجعة</span>
                                <span class="text-base font-bold font-mono text-amber-800">${pendingReviewCount}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">جاري التنفيذ والمتابعة</span>
                                <span class="text-base font-bold font-mono text-blue-800">${inProgressCount}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">مكتمل</span>
                                <span class="text-base font-bold font-mono text-emerald-800">${completedCount}</span>
                            </div>
                        </div>

                        <!-- زر إنشاء تقديم جديد للعميل الحاضر بالمكتبة (UC-03) -->
                        <button onclick="window.App.Applications.showNewAppModal()"
                            class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-2.5 px-4 rounded-lg text-xs transition flex items-center gap-2 shadow-xs">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إنشاء طلب تقديم جديد (داخل المكتبة)</span>
                        </button>
                    </div>

                    ${urgentAppointmentsCount > 0 ? `
                        <div class="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                            <span class="font-semibold"><i class="fa-solid fa-calendar-day ml-1 text-amber-700"></i>لديك ${urgentAppointmentsCount} موعداً متأخراً أو اليوم أو غداً.</span>
                            <button type="button" onclick="window.App.Applications.setFilter('appointment')" class="shrink-0 bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100">عرض المواعيد</button>
                        </div>
                    ` : ''}

                    <!-- شريط الفلاتر والبحث -->
                    <div class="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        
                        <!-- التبويبات حسب الحالة -->
                        <div class="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                            <button onclick="window.App.Applications.setFilter('all')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'all' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                الكل (${apps.length})
                            </button>
                            <button onclick="window.App.Applications.setFilter('review')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'review' ? 'bg-amber-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                قيد مراجعة الدفع (${pendingReviewCount})
                            </button>
                            <button onclick="window.App.Applications.setFilter('in_progress')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'in_progress' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                جاري المتابعة (${inProgressCount})
                            </button>
                            <button onclick="window.App.Applications.setFilter('appointment')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'appointment' ? 'bg-amber-800 text-white' : 'bg-amber-50 text-amber-900 hover:bg-amber-100'}">
                                مواعيد قريبة (${appointmentsCount})
                            </button>
                            <button onclick="window.App.Applications.setFilter('completed')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'completed' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                مكتمل (${completedCount})
                            </button>
                        </div>

                        <!-- بحث وفلتر المسابقة -->
                        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                            <!-- اختيار المسابقة -->
                            <select onchange="window.App.Applications.setCompFilter(this.value)" class="w-full sm:w-auto p-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 focus:outline-none">
                                <option value="all">كل المسابقات</option>
                                ${comps.map(c => `
                                    <option value="${esc(safeId(c.id))}" ${compFilter === c.id ? 'selected' : ''}>${esc(c.title)}</option>
                                `).join('')}
                            </select>

                            <!-- خانة البحث مع الحفاظ على الـ Focus -->
                            <div class="relative w-full sm:flex-1 sm:min-w-[220px]">
                                <span class="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 pointer-events-none">
                                    <i class="fa-solid fa-magnifying-glass text-xs"></i>
                                </span>
                                <input type="text" id="appSearchInput" placeholder="بحث بالاسم، الإيميل، التليفون، المسابقة، أو الكود..."
                                    value="${esc(this.searchQuery)}"
                                    oninput="window.App.Applications.onSearchInput(this.value)"
                                    class="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs focus:bg-white focus:outline-none focus:border-[#1E40AF] transition">
                            </div>
                        </div>

                    </div>

                    <!-- حاوية قائمة بطاقات التقديمات المنفصلة -->
                    <div id="appsListContainer" class="space-y-2.5"></div>

                    <!-- نافذة تفاصيل الطلب والعميل الشاملة (Modal) -->
                    <div id="appDetailsModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-4xl w-full p-5 sm:p-6 border border-slate-200 shadow-xl my-6 max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
                                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
                                    <i class="fa-solid fa-address-card text-slate-600"></i>
                                    <span>ملف التقديم الشامل والعميل</span>
                                </h3>
                                <button onclick="window.App.Applications.closeAppDetailsModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <div id="appDetailsModalBody"></div>
                        </div>
                    </div>

                    <!-- نافذة إنشاء تقديم جديد داخل المكتبة (Modal - UC-03) -->
                    <div id="newApplicationModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 border border-slate-200 shadow-xl">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <div class="flex items-center gap-2">
                                    <div class="w-7 h-7 rounded bg-slate-100 text-slate-800 flex items-center justify-center text-xs">
                                        <i class="fa-solid fa-file-circle-plus"></i>
                                    </div>
                                    <h3 class="text-sm font-bold text-slate-900">إنشاء طلب تقديم جديد</h3>
                                </div>
                                <button onclick="window.App.Applications.closeNewAppModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>

                            <form onsubmit="window.App.Applications.handleCreateApplication(event)" class="space-y-3.5 text-xs">
                                <input type="hidden" id="newAppClientId">
                                <div id="newAppCompetitionSearchWrapper" class="relative">
                                    <label for="newAppCompetitionSearch" class="block font-semibold text-slate-700 mb-1">ابحث عن المسابقة أو الجهة *</label>
                                    <input type="search" id="newAppCompetitionSearch" autocomplete="off" onfocus="this.select(); window.App.Applications.onNewAppCompetitionSearch('')" oninput="window.App.Applications.onNewAppCompetitionInput(this.value)" onkeydown="window.App.Applications.onNewAppCompetitionKeyDown(event)" placeholder="مثال: معاوني أمن، حربية، سفر..." class="w-full p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:outline-none focus:border-slate-800 font-semibold">
                                    <div id="newAppCompetitionResults" class="hidden absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"></div>
                                    <select id="newAppCompSelect" class="hidden" aria-hidden="true" tabindex="-1">
                                        ${comps.map(c => `<option value="${esc(safeId(c.id))}">${esc(c.title)}</option>`).join('')}
                                    </select>
                                </div>

                                <!-- بطاقة ملخص المرحلة الأولى والأوراق المطلوبة -->
                                <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                                    <div class="flex items-center justify-between font-bold text-slate-900">
                                        <span id="newAppStageName">سحب الملف وتسجيل الحساب</span>
                                        <span id="newAppStagePrice" class="font-mono text-emerald-800">150 ج.م</span>
                                    </div>
                                    <div class="text-[10px] text-slate-500">الأوراق المطلوبة لهذه المرحلة:</div>
                                    <div id="newAppRequiredPapers" class="flex flex-wrap gap-1"></div>
                                </div>

                                <!-- بيانات العميل -->
                                <div class="relative">
                                    <label for="newAppClientSearch" class="block font-semibold text-slate-600 mb-1">اختيار عميل مسجّل سابقاً (بحث بالاسم أو التليفون)</label>
                                    <input type="search" id="newAppClientSearch" oninput="window.App.Applications.onNewAppClientSearch(this.value)" autocomplete="off" placeholder="اكتب اسم العميل أو رقم التليفون..."
                                        class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-700">
                                    <div id="newAppClientResults" class="hidden absolute inset-x-0 top-full z-20 mt-1 max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg"></div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">اسم العميل ثلاثي/رباعي *</label>
                                        <input type="text" id="newAppClientName" oninput="window.App.Applications.clearNewAppClientSelection()" placeholder="مثال: يوسف أحمد عبد المنعم" required
                                            class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-slate-800">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">رقم التليفون *</label>
                                        <input type="tel" id="newAppPhone" oninput="window.App.Applications.clearNewAppClientSelection()" placeholder="010XXXXXXXX" required
                                            class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-slate-800">
                                    </div>
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">الرقم القومي (14 رقم)</label>
                                    <input type="text" id="newAppNationalId" placeholder="29900000000000" maxlength="14"
                                        class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-slate-800">
                                </div>

                                <!-- التحصيل المالي الأولي للمرحلة 1 -->
                                <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                                    <div class="flex items-center justify-between">
                                        <label class="font-bold text-slate-800 text-[11px]">المبلغ المحصل الآن:</label>
                                        <div class="flex items-center gap-1">
                                            <input type="number" id="newAppPaidAmount" value="150" min="0" step="10"
                                                class="w-20 px-2 py-1 bg-white border border-slate-300 rounded text-center text-xs font-mono font-bold">
                                            <span class="text-[10px] text-slate-500">ج.م</span>
                                        </div>
                                    </div>

                                    <div class="flex items-center gap-3 pt-1 text-[11px]">
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newAppPaymentMethod" value="كاش" checked class="text-slate-900">
                                            <span>كاش بالدرج</span>
                                        </label>
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newAppPaymentMethod" value="فودافون كاش" class="text-slate-900">
                                            <span>فودافون كاش</span>
                                        </label>
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newAppPaymentMethod" value="إنستا باي" class="text-slate-900">
                                            <span>إنستا باي</span>
                                        </label>
                                    </div>
                                </div>

                                <!-- الحساب الحكومي المبدئي (اختياري) -->
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block text-[10px] text-slate-500 mb-0.5">إيميل الحساب الحكومي</label>
                                        <input type="text" id="newAppGovEmail" placeholder="اختياري"
                                            class="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-mono">
                                    </div>
                                    <div>
                                        <label class="block text-[10px] text-slate-500 mb-0.5">كلمة مرور الموقع</label>
                                        <input type="password" id="newAppGovPassword" placeholder="اختياري"
                                            class="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-mono">
                                    </div>
                                </div>

                                <div class="flex items-center gap-2 pt-2">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 px-4 rounded-lg text-xs transition">
                                        تأكيد وإنشاء ملف التقديم
                                    </button>
                                    <button type="button" onclick="window.App.Applications.closeNewAppModal()" class="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- نافذة تعديل بيانات الحساب الحكومي (Modal - بديل prompt) -->
                    <div id="govAccountModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                                <h4 class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <i class="fa-solid fa-lock text-slate-500"></i>
                                    <span>تعديل بيانات الحساب الحكومي</span>
                                </h4>
                                <button type="button" onclick="window.App.Applications.closeGovAccountModal()" class="text-slate-400 hover:text-slate-600">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Applications.saveGovAccount(event)" class="space-y-3 text-xs">
                                <input type="hidden" id="govAccountClientId">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">اسم المستخدم / الإيميل</label>
                                    <input type="text" id="govAccountEmail" required class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-[#1E40AF]">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">كلمة المرور</label>
                                    <input type="text" id="govAccountPassword" required class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-[#1E40AF]">
                                </div>
                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded text-xs transition">
                                        حفظ التغييرات
                                    </button>
                                    <button type="button" onclick="window.App.Applications.closeGovAccountModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-700">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- نافذة تفعيل المرحلة التالية (Modal - بديل prompt - UC-04) -->
                    <div id="advanceStageModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                                <h4 class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <i class="fa-solid fa-arrow-turn-down text-slate-500"></i>
                                    <span>تفعيل المرحلة التالية للطلب</span>
                                </h4>
                                <button type="button" onclick="window.App.Applications.closeAdvanceStageModal()" class="text-slate-400 hover:text-slate-600">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Applications.saveAdvanceStage(event)" class="space-y-3 text-xs">
                                <input type="hidden" id="advanceStageAppId">
                                <input type="hidden" id="advanceStageJson">
                                <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    <div class="text-slate-500 text-[11px]">المرحلة التالية:</div>
                                    <div id="advanceStageTitle" class="font-bold text-slate-900 text-xs mt-0.5"></div>
                                    <div class="text-slate-500 text-[11px] mt-1">التكلفة: <span id="advanceStageCost" class="font-bold font-mono text-slate-900"></span></div>
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">المبلغ المسدد الآن من العميل (ج.م) *</label>
                                    <input type="number" id="advanceStagePaidInput" step="1" min="0" required
                                        class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs focus:outline-none focus:border-[#1E40AF]">
                                    <span class="text-[10px] text-slate-400 mt-0.5 block">أي متبقي سيُسجل كمديونية آجل على حساب العميل</span>
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">طريقة التحصيل والدفع</label>
                                    <select id="advanceStageMethodSelect" class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1E40AF]">
                                        <option value="كاش">كاش (نقدي بالدرج)</option>
                                        <option value="فودافون كاش">فودافون كاش</option>
                                        <option value="إنستا باي">إنستا باي</option>
                                        <option value="آجل">آجل بالكامل</option>
                                    </select>
                                </div>
                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded text-xs transition">
                                        تأكيد التفعيل
                                    </button>
                                    <button type="button" onclick="window.App.Applications.closeAdvanceStageModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-700">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- نافذة رفع مستند للطلب (Modal - بديل prompt - FR-2.5) -->
                    <div id="appAttachmentModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 border border-slate-200 shadow-xl">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
                                <h4 class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <i class="fa-solid fa-paperclip text-slate-500"></i>
                                    <span>رفع مستند أو مرفق للطلب</span>
                                </h4>
                                <button type="button" onclick="window.App.Applications.closeAddAttachmentModal()" class="text-slate-400 hover:text-slate-600">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Applications.saveAttachment(event)" class="space-y-3 text-xs">
                                <input type="hidden" id="attachmentAppId">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">اسم أو وصف المستند *</label>
                                    <input type="text" id="attachmentDocName" placeholder="مثال: شهادة_الميلاد_المميكنة.jpg" required
                                        class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1E40AF]">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">اختيار ملف حقيقي للمعاينة</label>
                                    <input type="file" id="attachmentFileInput" accept="image/*,.pdf" onchange="window.App.Applications.onAttachmentFileSelected(this)"
                                        class="w-full text-xs text-slate-600 file:mr-0 file:ml-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200">
                                </div>
                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded text-xs transition">
                                        إضافة المستند
                                    </button>
                                    <button type="button" onclick="window.App.Applications.closeAddAttachmentModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-700">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                </div>
            `;

            this.renderList();
            if (this.activeAppModalId) {
                this.renderAppDetailsModalContent(this.activeAppModalId);
                const modal = document.getElementById('appDetailsModal');
                if (modal) {
                    modal.classList.remove('hidden');
                    modal.classList.add('flex');
                }
            }
        },

        // البحث الفوري مع تحديث القائمة دون فقدان focus
        onSearchInput: function (val) {
            this.searchQuery = val;
            this.renderList();
        },

        // رسم قائمة بطاقات التقديمات فقط
        renderList: function () {
            const container = document.getElementById('appsListContainer');
            if (!container) return;

            const apps = window.App.Store.get('applications') || [];
            const q = this.searchQuery || '';
            const filter = this.selectedFilter;
            const compFilter = this.selectedCompetitionId;

            const filteredByStatusAndCompetition = apps.filter(a => {
                if (compFilter !== 'all' && a.competitionId !== compFilter) return false;
                if (filter === 'appointment' && !this.getAppointmentStatus(a)) return false;
                if (filter === 'review' && a.status !== 'قيد مراجعة الدفع') return false;
                if (filter === 'in_progress' && (
                    a.status !== 'جاري التنفيذ' && 
                    a.status !== 'تم عمل الحساب - بانتظار القبول' && 
                    a.status !== 'مطلوب أوراق المرحلة التالية' && 
                    a.status !== 'بانتظار الحضور للدفع بالمكتبة'
                )) return false;
                if (filter === 'completed' && a.status !== 'مكتمل') return false;
                return true;
            });
            let filteredApps = window.App.Search.filterAndSort(
                filteredByStatusAndCompetition,
                q,
                a => [a.id, a.clientName, a.phone, a.email, a.nationalId, a.competitionTitle, a.currentStageName, a.status, a.nextAppointmentDate, a.nextAppointmentNote]
            );
            if (filter === 'appointment') {
                filteredApps = filteredApps.slice().sort((a, b) => String(a.nextAppointmentDate || '').localeCompare(String(b.nextAppointmentDate || '')));
            }

            if (filteredApps.length === 0) {
                container.innerHTML = `
                    <div class="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 text-xs">
                        <i class="fa-solid fa-folder-open text-slate-300 text-3xl mb-2 block"></i>
                        لا توجد طلبات تقديم مطابقة للبحث أو الفلتر المختار.
                    </div>
                `;
                return;
            }

            container.innerHTML = filteredApps.map(app => {
                const isPending = app.status === 'قيد مراجعة الدفع';
                const isDone = app.status === 'مكتمل';
                const appointmentStatus = this.getAppointmentStatus(app);
                const competition = (window.App.Store.get('competitions') || []).find(item => item.id === app.competitionId);
                const currentStage = competition?.stages?.find(stage => Number(stage.id) === Number(app.currentStageId));
                const requiredPapers = Array.isArray(currentStage?.papers) ? currentStage.papers : [];
                const stageKey = 'stage_' + Number(app.currentStageId);
                const receivedPapers = Array.isArray(app.receivedPapersByStage?.[stageKey]) ? app.receivedPapersByStage[stageKey] : [];
                const receivedPapersCount = requiredPapers.filter(paper => receivedPapers.includes(paper)).length;
                const cleanPhone = (app.phone || '').replace(/[^0-9]/g, '');
                const waNumber = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;
                const waLink = window.App.Security.safeUrl(waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(`بخصوص تقديمك على (${app.competitionTitle}):\n${app.lastMessage}`)}` : '#', '#');

                return `
                    <div class="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition text-xs space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <div class="flex items-center gap-2.5">
                                <span class="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">#${esc(app.id)}</span>
                                <h3 class="font-bold text-slate-900 text-sm">${esc(app.competitionTitle)}</h3>
                                <span class="text-[11px] px-2 py-0.5 rounded font-semibold border ${
                                    isDone ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                    isPending ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                    'bg-blue-50 text-blue-800 border-blue-200'
                                }">
                                    ${esc(app.status)}
                                </span>
                            </div>

                            <div class="flex items-center gap-2">
                                ${isPending ? `
                                    <button onclick="window.App.Applications.confirmPayment('${safeId(app.id)}')"
                                        class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-1.5 px-3 rounded-lg text-xs transition flex items-center gap-1.5 shadow-xs">
                                        <i class="fa-solid fa-check text-xs"></i>
                                        <span>تأكيد التحويل</span>
                                    </button>
                                ` : ''}
                                <button onclick="window.App.Applications.showAppDetailsModal('${safeId(app.id)}')"
                                    class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition flex items-center gap-1.5 shadow-xs">
                                    <i class="fa-solid fa-eye text-xs"></i>
                                    <span>ملف الطلب والعميل</span>
                                </button>
                            </div>
                        </div>

                        <!-- بيانات سريعة عن الطلب -->
                        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                            <div>
                                <span class="text-slate-400 block">اسم العميل:</span>
                                <span class="font-bold text-slate-900">${esc(app.clientName)}</span>
                            </div>
                            <div>
                                <span class="text-slate-400 block">رقم التليفون:</span>
                                <span class="font-mono text-slate-800">${esc(app.phone || 'بدون تليفون')}</span>
                            </div>
                            <div>
                                <span class="text-slate-400 block">المرحلة الحالية:</span>
                                <span class="font-semibold text-slate-800">${esc(app.currentStageName)}</span>
                            </div>
                            <div>
                                <span class="text-slate-400 block">الماليات:</span>
                                ${app.remainingDebt > 0 ? `
                                    <span class="inline-block text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-bold font-mono mt-0.5">
                                        متبقي آجل: ${esc(app.remainingDebt)} ج.م
                                    </span>
                                ` : `
                                    <span class="text-[10px] text-emerald-700 font-medium">خالص الرسوم</span>
                                `}
                            </div>
                        </div>

                        ${requiredPapers.length || appointmentStatus ? `
                            <div class="flex flex-wrap items-center gap-1.5">
                                ${requiredPapers.length ? `<span class="inline-flex px-2 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 text-[10px] font-semibold">أوراق: ${receivedPapersCount}/${requiredPapers.length}</span>` : ''}
                                ${appointmentStatus ? `
                                    <span class="inline-flex flex-wrap items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-semibold ${appointmentStatus.badgeClass}">
                                        <span>${esc(appointmentStatus.label)}</span>
                                        <span class="font-mono">${esc(app.nextAppointmentDate)}</span>
                                        ${app.nextAppointmentNote ? `<span>• ${esc(app.nextAppointmentNote)}</span>` : ''}
                                    </span>
                                ` : ''}
                            </div>
                        ` : ''}

                        <!-- شريط الرسالة الأخيرة -->
                        <div class="pt-2 border-t border-slate-100 flex flex-wrap gap-2 items-center justify-between text-[11px] text-slate-600">
                            <div class="min-w-0 flex-1 truncate max-w-xl">
                                <span class="font-semibold text-slate-700">آخر إشعار للعميل:</span>
                                <span class="text-slate-500 mr-1">${esc(app.lastMessage || 'لا توجد رسائل مسجلة')}</span>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                ${cleanPhone ? `
                                    <a href="${esc(waLink)}" target="_blank" rel="noopener noreferrer" class="text-emerald-700 hover:text-emerald-800 font-bold ml-2" title="محادثة واتساب">
                                        <i class="fa-brands fa-whatsapp text-sm"></i>
                                    </a>
                                ` : ''}
                                <span class="text-slate-400">${(app.attachments || []).length} مرفقات</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        },

        setFilter: function (filter) {
            const validFilters = ['all', 'review', 'in_progress', 'appointment', 'completed'];
            if (validFilters.indexOf(filter) === -1) return;

            const comp = encodeURIComponent(this.selectedCompetitionId || 'all');
            window.App.router.navigate(`#/admin/applications?filter=${encodeURIComponent(filter)}&comp=${comp}`);
        },

        setCompFilter: function (compId) {
            const validCompIds = (window.App.Store.get('competitions') || []).map(comp => comp.id);
            if (compId !== 'all' && validCompIds.indexOf(compId) === -1) return;

            const filter = encodeURIComponent(this.selectedFilter || 'all');
            window.App.router.navigate(`#/admin/applications?filter=${filter}&comp=${encodeURIComponent(compId)}`);
        }
    };

    window.App.Applications = Applications;
})();
