/**
 * admin.js - لوحة تحكم صاحب المكتبة والأدمن
 * المرحلة 5 - تغطية المتطلبات: FR-2.1, FR-6.1, FR-6.2, FR-6.3 وحالة الاستخدام UC-10
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const Admin = {
        activeTab: 'overview', // 'overview', 'competitions', 'inventory', 'debt', 'audit', 'settings'
        editingCompId: null,
        editingProdId: null,
        selectedDebtClientId: null,
        selectedRestockProductId: null,
        analyticsRange: 'all',
        analyticsFrom: '',
        analyticsTo: '',
        editingUserId: null,

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'admin') {
                    this.render();
                }
            });
        },

        setTab: function (tab) {
            const validTabs = ['overview', 'competitions', 'inventory', 'debt', 'audit', 'settings'];
            if (validTabs.indexOf(tab) === -1) return;

            window.App.router.navigate(`#/admin/dashboard/${tab}`);
        },

        getAnalyticsDateFilter: function () {
            const Store = window.App.Store;
            const today = Store.getLocalIsoDate();
            if (this.analyticsRange === 'today') return { fromDate: today, toDate: today };
            if (this.analyticsRange === 'week') {
                const start = new Date();
                start.setDate(start.getDate() - 6);
                return { fromDate: Store.getLocalIsoDate(start), toDate: today };
            }
            if (this.analyticsRange === 'month') {
                const start = new Date();
                start.setDate(1);
                return { fromDate: Store.getLocalIsoDate(start), toDate: today };
            }
            if (this.analyticsRange === 'custom') return { fromDate: this.analyticsFrom, toDate: this.analyticsTo };
            return { fromDate: '', toDate: '' };
        },

        setAnalyticsRange: function (range) {
            if (!['all', 'today', 'week', 'month', 'custom'].includes(range)) return;
            this.analyticsRange = range;
            if (range !== 'custom') {
                this.analyticsFrom = '';
                this.analyticsTo = '';
            }
            this.render();
        },

        applyCustomAnalyticsRange: function (event) {
            event.preventDefault();
            const fromDate = document.getElementById('analyticsFromDate')?.value || '';
            const toDate = document.getElementById('analyticsToDate')?.value || '';
            if (fromDate && toDate && fromDate > toDate) {
                window.App.showToast('تاريخ البداية يجب أن يسبق تاريخ النهاية أو يساويه', 'error');
                return;
            }
            this.analyticsFrom = fromDate;
            this.analyticsTo = toDate;
            this.analyticsRange = 'custom';
            this.render();
        },

        // ==================== منشئ المسابقات (FR-2.1, UC-10) ====================
        showNewCompModal: function () {
            this.editingCompId = null;
            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                document.getElementById('compModalTitle').textContent = 'إضافة مسابقة جديدة';
                document.getElementById('compNameInput').value = '';
                document.getElementById('compCategoryInput').value = 'وزارة الداخلية';
                
                // مرحلتين افتراضيتين
                this.renderStagesBuilderInputs([
                    { id: 1, name: 'سحب الملف وتسجيل الحساب المبدئي', price: 150, papers: 'صورة البطاقة الشخصية، شهادة ميلاد مميكنة' },
                    { id: 2, name: 'تقديم الأوراق الأساسية وتوريد الرسوم', price: 300, papers: 'أصل شهادة الميلاد، فيش جنائي موجه، بيان درجات' }
                ]);

                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        editComp: function (compId) {
            this.editingCompId = compId;
            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) return;

            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                document.getElementById('compModalTitle').textContent = 'تعديل مسابقة: ' + comp.title;
                document.getElementById('compNameInput').value = comp.title;
                document.getElementById('compCategoryInput').value = comp.category;

                const stagesFormatted = (comp.stages || []).map(s => ({
                    id: s.id,
                    name: s.name,
                    price: s.price,
                    papers: Array.isArray(s.papers) ? s.papers.join('، ') : s.papers
                }));

                this.renderStagesBuilderInputs(stagesFormatted);
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeCompModal: function () {
            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        renderStagesBuilderInputs: function (stages) {
            const container = document.getElementById('compStagesListContainer');
            if (!container) return;

            container.innerHTML = stages.map((st, idx) => `
                <div class="stage-builder-row p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-slate-800">المرحلة رقم ${idx + 1}</span>
                        ${stages.length > 1 ? `
                            <button type="button" onclick="this.closest('.stage-builder-row').remove(); window.App.Admin.reindexStages();" class="text-slate-400 hover:text-red-700 text-xs">
                                <i class="fa-solid fa-trash-can"></i> حذف المرحلة
                            </button>
                        ` : ''}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div class="sm:col-span-2">
                            <label class="block text-[10px] text-slate-500 mb-0.5">اسم المرحلة *</label>
                            <input type="text" value="${esc(st.name)}" required class="stage-name-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                        </div>
                        <div>
                            <label class="block text-[10px] text-slate-500 mb-0.5">التكلفة (ج.م) *</label>
                            <input type="number" value="${esc(st.price)}" min="0" required class="stage-price-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] text-slate-500 mb-0.5">الأوراق المطلوبة (افصل بينها بفاصلة)</label>
                        <input type="text" value="${esc(Array.isArray(st.papers) ? st.papers.join('، ') : st.papers || '')}" placeholder="مثال: صورة البطاقة، شهادة الميلاد، فيش جنائي" class="stage-papers-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                    </div>
                </div>
            `).join('');
        },

        addStageRow: function () {
            const container = document.getElementById('compStagesListContainer');
            if (!container) return;
            const currentRows = container.querySelectorAll('.stage-builder-row').length;

            const div = document.createElement('div');
            div.className = 'stage-builder-row p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs';
            div.innerHTML = `
                <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800">المرحلة رقم ${currentRows + 1}</span>
                    <button type="button" onclick="this.closest('.stage-builder-row').remove(); window.App.Admin.reindexStages();" class="text-slate-400 hover:text-red-700 text-xs">
                        <i class="fa-solid fa-trash-can"></i> حذف المرحلة
                    </button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div class="sm:col-span-2">
                        <label class="block text-[10px] text-slate-500 mb-0.5">اسم المرحلة *</label>
                        <input type="text" placeholder="اسم المرحلة..." required class="stage-name-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                    </div>
                    <div>
                        <label class="block text-[10px] text-slate-500 mb-0.5">التكلفة (ج.م) *</label>
                        <input type="number" value="100" min="0" required class="stage-price-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                    </div>
                </div>
                <div>
                    <label class="block text-[10px] text-slate-500 mb-0.5">الأوراق المطلوبة (افصل بينها بفاصلة)</label>
                    <input type="text" placeholder="مثال: أصل شهادة المؤهل، القيد العائلي" class="stage-papers-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                </div>
            `;
            container.appendChild(div);
        },

        reindexStages: function () {
            const rows = document.querySelectorAll('.stage-builder-row');
            rows.forEach((r, idx) => {
                const title = r.querySelector('span.font-bold');
                if (title) title.textContent = `المرحلة رقم ${idx + 1}`;
            });
        },

        handleSaveCompetition: function (e) {
            e.preventDefault();
            const title = document.getElementById('compNameInput').value.trim();
            const category = document.getElementById('compCategoryInput').value.trim();

            const rows = document.querySelectorAll('.stage-builder-row');
            const stages = [];
            rows.forEach((r, idx) => {
                const name = r.querySelector('.stage-name-input').value.trim();
                const price = parseFloat(r.querySelector('.stage-price-input').value) || 0;
                const papersRaw = r.querySelector('.stage-papers-input').value.trim();
                const papers = papersRaw ? papersRaw.split(/[,،]/).map(p => p.trim()).filter(Boolean) : [];
                if (name) {
                    stages.push({
                        id: idx + 1,
                        name: name,
                        price: price,
                        papers: papers
                    });
                }
            });

            if (!title || stages.length === 0) {
                window.App.showToast('اسم المسابقة ومرحلة واحدة على الأقل مطلوبان', 'error');
                return;
            }

            try {
                if (this.editingCompId) {
                    window.App.Store.updateCompetition(this.editingCompId, { title, category, stages });
                    window.App.showToast('تم تحديث المسابقة بنجاح', 'success');
                } else {
                    window.App.Store.createCompetition({ title, category, stages });
                    window.App.showToast('تم إنشاء المسابقة وأصبحت متاحة فورياً لكافة الشاشات', 'success');
                }
                this.closeCompModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        toggleCompActive: function (compId, currentStatus) {
            window.App.Store.updateCompetition(compId, { active: !currentStatus });
            window.App.showToast(`تم ${!currentStatus ? 'تفعيل' : 'إيقاف'} المسابقة بنجاح`, 'info');
            this.render();
        },

        deleteComp: function (compId) {
            if (confirm('هل أنت متأكد من حذف هذه المسابقة؟')) {
                window.App.Store.deleteCompetition(compId);
                window.App.showToast('تم حذف المسابقة بنجاح', 'info');
                this.render();
            }
        },

        // ==================== إدارة المخزن (FR-6.1) ====================
        showNewProductModal: function () {
            this.editingProdId = null;
            const modal = document.getElementById('productModal');
            if (modal) {
                document.getElementById('prodModalTitle').textContent = 'إضافة صنف جديد للمخزن';
                document.getElementById('prodNameInput').value = '';
                document.getElementById('prodCodeInput').value = '';
                document.getElementById('prodBarcodeInput').value = '';
                document.getElementById('prodBuyPriceInput').value = '5';
                document.getElementById('prodSellPriceInput').value = '10';
                document.getElementById('prodStockInput').value = '50';
                document.getElementById('prodMinStockInput').value = '15';
                document.getElementById('prodCategoryInput').value = 'stationery';
                document.getElementById('prodIsServiceInput').checked = false;
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        editProduct: function (pId) {
            this.editingProdId = pId;
            const prods = window.App.Store.get('products') || [];
            const p = prods.find(item => item.id === pId);
            if (!p) return;

            const modal = document.getElementById('productModal');
            if (modal) {
                document.getElementById('prodModalTitle').textContent = 'تعديل بيانات الصنف: ' + p.name;
                document.getElementById('prodNameInput').value = p.name;
                document.getElementById('prodCodeInput').value = p.code || '';
                document.getElementById('prodBarcodeInput').value = p.barcode || '';
                document.getElementById('prodBuyPriceInput').value = p.buyPrice || 0;
                document.getElementById('prodSellPriceInput').value = p.sellPrice || 0;
                document.getElementById('prodStockInput').value = p.stock || 0;
                document.getElementById('prodMinStockInput').value = p.minStock || 10;
                document.getElementById('prodCategoryInput').value = p.category || 'stationery';
                document.getElementById('prodIsServiceInput').checked = !!p.isService;
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeProductModal: function () {
            const modal = document.getElementById('productModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        handleSaveProduct: function (e) {
            e.preventDefault();
            const name = document.getElementById('prodNameInput').value.trim();
            const code = document.getElementById('prodCodeInput').value.trim();
            const barcode = document.getElementById('prodBarcodeInput').value.trim();
            const buyPrice = parseFloat(document.getElementById('prodBuyPriceInput').value) || 0;
            const sellPrice = parseFloat(document.getElementById('prodSellPriceInput').value) || 0;
            const stock = parseInt(document.getElementById('prodStockInput').value) || 0;
            const minStock = parseInt(document.getElementById('prodMinStockInput').value) || 10;
            const category = document.getElementById('prodCategoryInput').value;
            const isService = document.getElementById('prodIsServiceInput').checked;

            if (!name) {
                window.App.showToast('اسم الصنف مطلوب', 'error');
                return;
            }

            try {
                if (this.editingProdId) {
                    window.App.Store.updateProduct(this.editingProdId, { name, code, barcode, buyPrice, sellPrice, stock, minStock, isService });
                    window.App.showToast('تم تحديث الصنف بالمخزن بنجاح', 'success');
                } else {
                    window.App.Store.createProduct({ name, code, barcode, buyPrice, sellPrice, stock, minStock, category, isService });
                    window.App.showToast('تمت إضافة الصنف للمخزن', 'success');
                }
                this.closeProductModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        deleteProduct: function (pId) {
            if (confirm('هل أنت متأكد من حذف هذا الصنف من المخزن؟')) {
                window.App.Store.deleteProduct(pId);
                window.App.showToast('تم حذف الصنف من المخزن', 'info');
                this.render();
            }
        },

        // ==================== الإعدادات وتفريغ المرفقات (FR-6.2) ====================
        handleSaveSettings: function (e) {
            e.preventDefault();
            const cvPrice = parseFloat(document.getElementById('settingCvPrice').value) || 80;
            const cvDepositPercent = parseFloat(document.getElementById('settingCvDeposit').value) || 50;
            const vodafoneCashNumber = document.getElementById('settingVodafoneCash').value.trim();
            const instaPayAddress = document.getElementById('settingInstaPay').value.trim();
            const retentionDays = parseInt(document.getElementById('settingRetentionDays').value) || 30;

            window.App.Store.updateSettings({
                cvPrice,
                cvDepositPercent,
                vodafoneCashNumber,
                instaPayAddress,
                retentionDays
            });

            window.App.showToast('تم حفظ وتحديث الإعدادات العامة للمكتبة بنجاح', 'success');
            this.render();
        },

        purgeAttachments: function () {
            if (confirm('تطهير ومسح كافة المرفقات والملفات الخاصة بالطلبات المكتملة لتوفير المساحة وضمان الخصوصية؟')) {
                const count = window.App.Store.purgeOldAttachments();
                window.App.showToast(`تم حذف وتطهير ${count} مرفق قديم بنجاح`, 'info');
                this.render();
            }
        },

        // ==================== رسم اللوحة الرئيسية (Render) ====================
        render: function () {
            const container = document.getElementById('view-admin');
            if (!container) return;

            const currentUser = window.App.Store.get('currentUser');

            // التحقق من صلاحية الأدمن (صاحب المكتبة)
            if (!currentUser || currentUser.role !== 'admin') {
                container.innerHTML = `
                    <div class="max-w-xl mx-auto my-12 bg-white rounded-xl border border-slate-200 p-8 text-center">
                        <div class="w-12 h-12 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center text-xl mx-auto mb-3">
                            <i class="fa-solid fa-user-shield"></i>
                        </div>
                        <h3 class="text-base font-bold text-slate-900 mb-1">صلاحية أدمن مطلوبة</h3>
                        <p class="text-xs text-slate-500 max-w-sm mx-auto mb-5">
                            لوحة صاحب المكتبة مخصصة للإدارة فقط لمتابعة صافي الأرباح، أسعار الشراء، والمخزون، وسجل الرقابة.
                        </p>
                        <button onclick="window.App.Auth.quickLogin('u1')" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-lg text-xs transition inline-flex items-center gap-2">
                            <i class="fa-solid fa-key"></i>
                            <span>التبديل فوراً لحساب صاحب المكتبة (أ. أحمد)</span>
                        </button>
                    </div>
                `;
                return;
            }

            const analytics = window.App.Store.getFinancialAnalytics(this.getAnalyticsDateFilter());
            const comps = window.App.Store.get('competitions') || [];
            const products = window.App.Store.get('products') || [];
            const clients = window.App.Store.get('clients') || [];
            const auditLogs = window.App.Store.get('auditLogs') || [];
            const settings = window.App.Store.get('settings') || {};
            const tab = this.activeTab;

            // العملاء المدينين
            const debtors = clients.filter(c => (c.totalDebt || 0) > 0);

            container.innerHTML = `
                <div class="space-y-5">

                    <!-- شريط العنوان والتبويبات الرئيسية -->
                    <div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
                                <h3 class="font-bold text-slate-900 text-sm">لوحة تحكم صاحب المكتبة (Admin Dashboard)</h3>
                            </div>
                            <span class="text-xs text-slate-500">إدارة الأرباح الصافية، المخزن بأسعار الشراء، منشئ المسابقات، وسجل الرقابة.</span>
                        </div>

                        <!-- التبويبات -->
                        <div class="flex items-center gap-1 overflow-x-auto text-xs font-semibold">
                            <button onclick="window.App.Admin.setTab('overview')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'overview' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-chart-line ml-1"></i> الأرباح والتقارير
                            </button>
                            <button onclick="window.App.Admin.setTab('competitions')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'competitions' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-layer-group ml-1"></i> منشئ المسابقات (${comps.length})
                            </button>
                            <button onclick="window.App.Admin.setTab('inventory')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'inventory' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-boxes-stacked ml-1"></i> المخزن والأسعار
                            </button>
                            <button onclick="window.App.Admin.setTab('debt')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'debt' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-users ml-1"></i> قائمة الآجل (${debtors.length})
                            </button>
                            <button onclick="window.App.Admin.setTab('audit')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'audit' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-shield-halved ml-1"></i> سجل الرقابة
                            </button>
                            <button onclick="window.App.Admin.setTab('settings')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'settings' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-gear ml-1"></i> الإعدادات
                            </button>
                        </div>
                    </div>

                    <!-- محتوى التبويب المختار -->
                    ${tab === 'overview' ? this.renderOverviewTab(analytics) : ''}
                    ${tab === 'competitions' ? this.renderCompetitionsTab(comps) : ''}
                    ${tab === 'inventory' ? this.renderInventoryTab(products) : ''}
                    ${tab === 'debt' ? this.renderDebtTab(debtors) : ''}
                    ${tab === 'audit' ? this.renderAuditTab(auditLogs) : ''}
                    ${tab === 'settings' ? this.renderSettingsTab(settings) : ''}

                    <!-- نافذة منشئ المسابقات المنبثقة (Modal) -->
                    <div id="compBuilderModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-2xl w-full p-5 sm:p-6 border border-slate-200 shadow-xl my-6 max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <h3 id="compModalTitle" class="text-sm font-bold text-slate-900">منشئ المسابقات</h3>
                                <button onclick="window.App.Admin.closeCompModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Admin.handleSaveCompetition(event)" class="space-y-4 text-xs">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">اسم المسابقة / المعهد *</label>
                                        <input type="text" id="compNameInput" placeholder="مثال: كلية الشرطة (ضباط متخصصين)" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الجهة الحكومية *</label>
                                        <input type="text" id="compCategoryInput" placeholder="مثال: وزارة الداخلية / وزارة الدفاع" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                </div>

                                <div>
                                    <div class="flex items-center justify-between mb-2">
                                        <label class="font-bold text-slate-900">قائمة المراحل بالترتيب (FR-2.1):</label>
                                        <button type="button" onclick="window.App.Admin.addStageRow()" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-200 transition">
                                            <i class="fa-solid fa-plus text-[10px] ml-1"></i> إضافة مرحلة تالية
                                        </button>
                                    </div>
                                    <div id="compStagesListContainer" class="space-y-2.5 max-h-64 overflow-y-auto pr-1"></div>
                                </div>

                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 px-4 rounded-lg text-xs transition">
                                        حفظ ونشر المسابقة فورياً
                                    </button>
                                    <button type="button" onclick="window.App.Admin.closeCompModal()" class="px-4 py-2.5 border border-slate-300 rounded text-xs text-slate-600">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- نافذة إضافة/تعديل صنف بالمخزن (Modal) -->
                    <div id="productModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <h3 id="prodModalTitle" class="text-sm font-bold text-slate-900">بيانات الصنف بالمخزن</h3>
                                <button onclick="window.App.Admin.closeProductModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Admin.handleSaveProduct(event)" class="space-y-3 text-xs">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">اسم الصنف أو الخدمة *</label>
                                    <input type="text" id="prodNameInput" placeholder="مثال: قلم جاف بريما أزرق" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الكود المختصر</label>
                                        <input type="text" id="prodCodeInput" placeholder="مثال: 205" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الباركود (Scanner)</label>
                                        <input type="text" id="prodBarcodeInput" placeholder="مثال: 6221005" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                </div>

                                <!-- أسعار الشراء والبيع (Admin Only) -->
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    <div>
                                        <label class="block font-bold text-slate-900 mb-1">سعر الشراء (التكلفة) *</label>
                                        <input type="number" id="prodBuyPriceInput" step="0.5" min="0" required class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                        <span class="text-[10px] text-slate-400">سري للأدمن فقط</span>
                                    </div>
                                    <div>
                                        <label class="block font-bold text-slate-900 mb-1">سعر البيع للجمهور *</label>
                                        <input type="number" id="prodSellPriceInput" step="0.5" min="0" required class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الكمية بالمخزن</label>
                                        <input type="number" id="prodStockInput" min="0" value="50" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">حد تنبيه النقصان</label>
                                        <input type="number" id="prodMinStockInput" min="1" value="15" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">التصنيف</label>
                                    <select id="prodCategoryInput" class="w-full p-1.5 bg-white border border-slate-300 rounded text-xs">
                                        <option value="stationery">أدوات مكتبية (تُخصم من المخزن)</option>
                                        <option value="binding">تكعيب وتغليف</option>
                                        <option value="print">خدمات تصوير وطباعة</option>
                                    </select>
                                </div>

                                <div class="pt-1">
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="checkbox" id="prodIsServiceInput" class="rounded text-slate-900">
                                        <span class="text-slate-700 font-medium">خدمة مرنة (لا تُخصم من كميات المخزن)</span>
                                    </label>
                                </div>

                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 px-4 rounded text-xs transition">
                                        حفظ الصنف
                                    </button>
                                    <button type="button" onclick="window.App.Admin.closeProductModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-600">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div id="clientDebtPaymentModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div id="clientDebtPaymentModalContent" class="bg-white rounded-xl max-w-2xl w-full p-4 sm:p-5 border border-slate-200 shadow-xl my-4 max-h-[90vh] overflow-y-auto"></div>
                    </div>
                    <div id="restockProductModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div id="restockProductModalContent" class="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 border border-slate-200 shadow-xl my-4 max-h-[90vh] overflow-y-auto"></div>
                    </div>
                    <div id="staffUserModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div id="staffUserModalContent" class="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 border border-slate-200 shadow-xl my-4 max-h-[90vh] overflow-y-auto"></div>
                    </div>

                    <!-- صندوق ملاحظات حالات الاستخدام (UC-10) كمرجع للاختبار -->
                    <div class="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                        <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                            <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                            <span>مرجع اختبار حالة الاستخدام (UC-10: منشئ المسابقات وإدارة المخزن وصافي الأرباح):</span>
                        </div>
                        <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                            <li><strong>منشئ المسابقات الديناميكي:</strong> اضغط على "إضافة مسابقة جديدة"، أضف مراحلها وأسعارها واحفظ؛ ستصبح المسابقة فورياً متاحة في شاشة الموظفين (التقديمات) وفي بوابة العميل بدون أي كود برمجي.</li>
                            <li><strong>المخزن بأسعار الشراء والبيع (FR-6.1):</strong> راجع قائمة الأصناف؛ تظهر لك أسعار التكلفة وهامش الربح المحسوب لكل صنف، وحدود التنبيه عند وصول المخزون لمستوى منخفض.</li>
                            <li><strong>تقرير صافي الأرباح الدقيق (FR-6.3):</strong> يحسب النظام صافي أرباح المكتبة بعد خصم أسعار الشراء للأدوات، وخصم توريدات فوري الحكومية، وخصم المصروفات اليومية.</li>
                            <li><strong>سجل الرقابة (Audit Trail):</strong> يسجل كل العمليات الحساسة (أسعار، مبيعات، حذف، وتعديل) باسم الموظف والوقت.</li>
                        </ul>
                    </div>

                </div>
            `;
        },

        // 1. تبويب نظرة عامة وصافي الربح
        renderOverviewTab: function (an) {
            const signedAmount = value => {
                const amount = Number(value) || 0;
                return `${amount < 0 ? '−' : '+'}${Math.abs(amount).toFixed(1)}`;
            };
            const signedTerm = value => {
                const amount = Number(value) || 0;
                return `${amount < 0 ? '−' : '+'} ${Math.abs(amount).toFixed(1)}`;
            };
            const equationFirstValue = value => {
                const amount = Number(value) || 0;
                return amount < 0 ? `−${Math.abs(amount).toFixed(1)}` : amount.toFixed(1);
            };
            const netSalesAndPrintProfit = Number(an.netSalesAndPrintProfit) || 0;
            const netAppsProfit = Number(an.netAppsProfit) || 0;
            const totalCvRevenue = Number(an.totalCvRevenue) || 0;
            const totalExpenses = Number(an.totalExpenses) || 0;
            const netProfitFormula = [
                equationFirstValue(netSalesAndPrintProfit),
                signedTerm(netAppsProfit),
                signedTerm(totalCvRevenue),
                signedTerm(-totalExpenses)
            ].join(' ');
            const rangeLabels = { all: 'كل الفترات', today: 'اليوم', week: 'آخر 7 أيام', month: 'هذا الشهر', custom: 'فترة مخصصة' };
            const rangeDescription = this.analyticsRange === 'all'
                ? 'كل البيانات المسجلة'
                : `${an.fromDate || 'بلا بداية'} إلى ${an.toDate || 'بلا نهاية'}`;

            return `
                <div class="space-y-4 animate-fade-in">
                    <section class="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div><h4 class="text-xs font-bold text-slate-900">فترة تقرير الأرباح</h4><p class="text-[11px] text-slate-500 mt-0.5">المعروض: ${esc(rangeDescription)}</p></div>
                            <span class="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-full px-2.5 py-1">${esc(rangeLabels[this.analyticsRange] || rangeLabels.all)}</span>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            ${[['all', 'الكل'], ['today', 'اليوم'], ['week', 'آخر 7 أيام'], ['month', 'هذا الشهر'], ['custom', 'فترة مخصصة']].map(([key, label]) => `<button type="button" onclick="window.App.Admin.setAnalyticsRange('${key}')" class="px-3 py-1.5 rounded-lg border text-xs font-semibold ${this.analyticsRange === key ? 'bg-[#1E40AF] text-white border-[#1E40AF]' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">${label}</button>`).join('')}
                        </div>
                        ${this.analyticsRange === 'custom' ? `
                            <form onsubmit="window.App.Admin.applyCustomAnalyticsRange(event)" class="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
                                <label class="text-[11px] text-slate-600">من<input id="analyticsFromDate" type="date" value="${esc(this.analyticsFrom)}" class="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"></label>
                                <label class="text-[11px] text-slate-600">إلى<input id="analyticsToDate" type="date" value="${esc(this.analyticsTo)}" class="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"></label>
                                <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">تطبيق</button>
                            </form>
                        ` : ''}
                    </section>

                    <!-- كروت الأرباح وصافي الربح الحقيقي -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">أرباح الأدوات المكتبية (بيع - شراء)</span>
                            <span class="text-xl font-bold font-mono text-slate-900 mt-1 block">${esc(an.stationeryProfit.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">هامش ربح صافي</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">صافي أتعاب التقديمات (بعد فوري)</span>
                            <span class="text-xl font-bold font-mono text-blue-900 mt-1 block">${esc(an.netAppsProfit.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">المحصل: ${esc(an.totalAppsCollected)} ج.م | فوري: -${esc(an.totalFawryRemitted)} ج.م</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">إيرادات التصوير والـ CV</span>
                            <span class="text-xl font-bold font-mono text-slate-900 mt-1 block">${esc((an.printServicesRevenue + an.totalCvRevenue).toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">تصوير: ${esc(an.printServicesRevenue)} ج.م | CV: ${esc(an.totalCvRevenue)} ج.م</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-red-700 block">إجمالي المصروفات المسحوبة (-)</span>
                            <span class="text-xl font-bold font-mono text-red-800 mt-1 block">-${esc(an.totalExpenses.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">ورق، أحبار، ونثريات</span>
                        </div>
                    </div>

                    <!-- بطاقة صافي الربح الحقيقي الكلي + ديون السوق -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="md:col-span-2 bg-slate-900 text-white rounded-xl p-5 border border-slate-800 flex flex-col justify-between">
                            <div>
                                <span class="text-xs text-slate-400 block mb-1">صافي أرباح المكتبة الفعلي (Net Total Profit):</span>
                                <div class="text-3xl font-bold font-mono text-white mb-2">
                                    ${esc(an.netTotalProfit.toFixed(1))} ج.م
                                </div>
                                <p class="text-xs text-slate-300 leading-relaxed max-w-xl">
                                    محسوبة بعد خصم سعر شراء الأدوات المكتبية، خصم رسوم فوري المسددة للجهات الحكومية، وتصفية كافة المصروفات اليومية المسحوبة من الدرج.
                                </p>
                            </div>
                            <div class="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono mt-3">
                                <span>تقرير معتمد من النظام</span>
                                <span>نظام إدارة المكتبة v1.0</span>
                            </div>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                            <div>
                                <span class="text-xs text-slate-500 block mb-1">إجمالي ديون السوق (الآجل):</span>
                                <div class="text-2xl font-bold font-mono text-amber-800 mb-2">
                                    ${esc(an.totalMarketDebt.toFixed(1))} ج.م
                                </div>
                                <p class="text-xs text-slate-500 leading-relaxed">
                                    مبالغ متبقية على العملاء من عمليات البيع بالآجل أو مراحل التقديمات غير المسددة بالكامل.
                                </p>
                            </div>
                            <button onclick="window.App.Admin.setTab('debt')" class="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 rounded text-xs transition border border-slate-200">
                                استعراض قائمة العملاء المدينين
                            </button>
                        </div>
                    </div>

                    <section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                        <div>
                            <h4 class="text-sm font-bold text-slate-900">تفصيل حساب صافي الربح خطوة بخطوة</h4>
                            <p class="text-[11px] text-slate-500 mt-1">كل بند يوضح مصدر المبلغ وأثره على صافي الربح النهائي.</p>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div class="text-xs font-bold text-slate-800">1. صافي ربح المبيعات والتصوير</div>
                                <div class="mt-1 text-[11px] text-slate-600">(أرباح الأدوات: ${esc(an.stationeryProfit.toFixed(1))} + التصوير: ${esc(an.printServicesRevenue.toFixed(1))} − الخصومات: ${esc(an.totalSalesDiscounts.toFixed(1))})</div>
                                <div class="mt-1 font-mono font-bold ${netSalesAndPrintProfit < 0 ? 'text-rose-800' : 'text-emerald-800'}">← ${esc(signedAmount(netSalesAndPrintProfit))} ج.م</div>
                            </div>
                            <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div class="text-xs font-bold text-slate-800">2. صافي أتعاب التقديمات</div>
                                <div class="mt-1 text-[11px] text-slate-600">(المحصل التراكمي: ${esc(an.totalAppsCollected.toFixed(1))} − توريدات فوري الحكومية: ${esc(an.totalFawryRemitted.toFixed(1))})</div>
                                <div class="mt-1 font-mono font-bold ${netAppsProfit < 0 ? 'text-rose-800' : 'text-emerald-800'}">← ${esc(signedAmount(netAppsProfit))} ج.م</div>
                            </div>
                            <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div class="text-xs font-bold text-slate-800">3. إيرادات طلبات الـ CV المعتمدة</div>
                                <div class="mt-1 text-[11px] text-slate-600">إجمالي المقبوض من طلبات CV التي تم اعتمادها، مع استبعاد الطلبات قيد المراجعة.</div>
                                <div class="mt-1 font-mono font-bold text-emerald-800">← +${esc(an.totalCvRevenue.toFixed(1))} ج.م</div>
                            </div>
                            <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div class="text-xs font-bold text-slate-800">4. المصروفات اليومية</div>
                                <div class="mt-1 text-[11px] text-slate-600">إجمالي المصروفات المسجلة والمسحوبة من الدرج.</div>
                                <div class="mt-1 font-mono font-bold text-rose-800">← −${esc(an.totalExpenses.toFixed(1))} ج.م</div>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-3 text-white">
                            <span class="text-xs font-semibold">صافي الربح = صافي المبيعات والتصوير + صافي التقديمات + إيرادات CV − المصروفات</span>
                            <span class="font-mono text-sm font-bold">${esc(netProfitFormula)} = ${esc(Number(an.netTotalProfit).toFixed(1))} ج.م</span>
                        </div>
                    </section>

                </div>
            `;
        },

        // 2. تبويب منشئ المسابقات (Dynamic Competition Builder)
        renderCompetitionsTab: function (comps) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex flex-wrap gap-2 items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">المسابقات المنشورة في النظام</h4>
                            <span class="text-[11px] text-slate-500">إضافة أو تعديل أي مسابقة يسمع فورياً في شاشة الموظفين وبوابة العميل.</span>
                        </div>
                        <button onclick="window.App.Admin.showNewCompModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3.5 rounded text-xs transition flex items-center gap-1.5">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إضافة مسابقة جديدة</span>
                        </button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${comps.map(comp => `
                            <div class="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition text-xs space-y-3 flex flex-col justify-between">
                                <div>
                                    <div class="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
                                        <div>
                                            <span class="text-[10px] text-slate-400 block">${esc(comp.category)}</span>
                                            <h4 class="font-bold text-slate-900 text-sm mt-0.5">${esc(comp.title)}</h4>
                                        </div>
                                        <button onclick="window.App.Admin.toggleCompActive('${safeId(comp.id)}', ${!!comp.active})"
                                            class="px-2 py-0.5 rounded text-[10px] font-bold border transition ${comp.active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}">
                                            ${comp.active ? 'نشطة ومفتوحة' : 'مغلقة مؤقتاً'}
                                        </button>
                                    </div>

                                    <!-- قائمة المراحل -->
                                    <div class="space-y-1.5">
                                        <span class="text-[10px] text-slate-400 block font-semibold">مراحل المسابقة (${(comp.stages || []).length}):</span>
                                        ${(comp.stages || []).map((s, idx) => `
                                            <div class="p-1.5 bg-slate-50 rounded border border-slate-200/80 flex items-center justify-between text-[11px]">
                                                <span class="truncate max-w-[170px]"><span class="font-mono text-slate-400">${idx + 1}.</span> ${esc(s.name)}</span>
                                                <span class="font-mono font-bold text-slate-800">${esc(s.price)} ج.م</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>

                                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                    <button onclick="window.App.Admin.editComp('${safeId(comp.id)}')" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-200 transition">
                                        <i class="fa-solid fa-pen-to-square text-[10px] ml-1"></i> تعديل المراحل
                                    </button>
                                    <button onclick="window.App.Admin.deleteComp('${safeId(comp.id)}')" class="text-slate-400 hover:text-red-700 text-xs p-1" title="حذف">
                                        <i class="fa-solid fa-trash-can"></i>
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        },

        // 3. تبويب المخزن بأسعار الشراء والبيع (FR-6.1)
        renderInventoryTab: function (products) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex flex-wrap gap-2 items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">المخزون وأسعار الشراء والبيع (خاص بالأدمن فقط)</h4>
                            <span class="text-[11px] text-slate-500">حساب هوامش الربح الصافية وتنبيهات إعادة الطلب.</span>
                        </div>
                        <button onclick="window.App.Admin.showNewProductModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3.5 rounded text-xs transition flex items-center gap-1.5">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إضافة صنف جديد للمخزن</span>
                        </button>
                    </div>

                    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div class="overflow-x-auto">
                            <table class="w-full min-w-[600px] text-right text-xs">
                                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                    <tr>
                                        <th class="p-3">الكود</th>
                                        <th class="p-3">اسم الصنف / الخدمة</th>
                                        <th class="p-3">النوع والتصنيف</th>
                                        <th class="p-3">سعر الشراء (التكلفة)</th>
                                        <th class="p-3">سعر البيع</th>
                                        <th class="p-3">هامش الربح</th>
                                        <th class="p-3">الرصيد بالمخزن</th>
                                        <th class="p-3 text-left">إجراءات</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${products.map(p => {
                                        const margin = (p.sellPrice || 0) - (p.buyPrice || 0);
                                        const isLow = !p.isService && p.stock <= (p.minStock || 15);
                                        const isOut = !p.isService && p.stock <= 0;

                                        return `
                                            <tr class="hover:bg-slate-50/70 transition">
                                                <td class="p-3 font-mono font-bold text-slate-700">#${esc(p.code || '-')}</td>
                                                <td class="p-3">
                                                    <span class="font-bold text-slate-900 block">${esc(p.name)}</span>
                                                    ${p.barcode ? `<span class="text-[10px] text-slate-400 font-mono">باركود: ${esc(p.barcode)}</span>` : ''}
                                                </td>
                                                <td class="p-3">
                                                    <span class="px-2 py-0.5 rounded text-[10px] font-medium ${p.isService ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-800'}">
                                                        ${p.isService ? 'خدمة مرنة' : 'أدوات مكتبية'}
                                                    </span>
                                                </td>
                                                <td class="p-3 font-mono text-slate-600 font-bold">${esc(p.buyPrice)} ج.م</td>
                                                <td class="p-3 font-mono text-slate-900 font-bold">${esc(p.sellPrice)} ج.م</td>
                                                <td class="p-3 font-mono font-bold ${margin > 0 ? 'text-emerald-800' : 'text-slate-500'}">
                                                    +${margin.toFixed(1)} ج.م
                                                </td>
                                                <td class="p-3 font-mono">
                                                    ${p.isService ? `
                                                        <span class="text-slate-400">-</span>
                                                    ` : `
                                                        <span class="font-bold ${isOut ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-slate-800'}">
                                                            ${esc(p.stock)} قطعة
                                                        </span>
                                                        ${isLow ? '<span class="text-[10px] text-amber-700 block font-normal"><i class="fa-solid fa-triangle-exclamation text-amber-600 text-[10px] ml-1"></i> قارب على النفاد</span>' : ''}
                                                    `}
                                                </td>
                                                <td class="p-3 text-left">
                                                    ${!p.isService ? `<button onclick="window.App.Admin.showRestockModal('${safeId(p.id)}')" class="text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded text-[10px] font-bold ml-1" title="توريد للمخزن">+ توريد</button>` : ''}
                                                    <button onclick="window.App.Admin.editProduct('${safeId(p.id)}')" class="text-slate-600 hover:text-slate-900 p-1 ml-1" title="تعديل">
                                                        <i class="fa-solid fa-pen-to-square"></i>
                                                    </button>
                                                    <button onclick="window.App.Admin.deleteProduct('${safeId(p.id)}')" class="text-slate-400 hover:text-red-700 p-1" title="حذف">
                                                        <i class="fa-solid fa-trash-can"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        },

        // 4. تبويب قائمة الآجل (Debtors Report)
        renderDebtTab: function (debtors) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">سجل العملاء المدينين (قائمة الآجل)</h4>
                            <span class="text-[11px] text-slate-500">متابعة المديونيات الناتجة عن تقديمات أو بيع آجل والتواصل المباشر.</span>
                        </div>
                    </div>

                    ${debtors.length === 0 ? `
                        <div class="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 text-xs">
                            <i class="fa-solid fa-circle-check text-emerald-600 text-3xl mb-2 block"></i>
                            لا توجد أي مديونيات معلقة على العملاء حالياً. الحسابات خالصة بالكامل!
                        </div>
                    ` : `
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            ${debtors.map(client => {
                                const matchesClient = item =>
                                    (item.clientId && item.clientId === client.id) ||
                                    (client.email && item.email && String(item.email).toLowerCase().trim() === String(client.email).toLowerCase().trim()) ||
                                    (client.phone && item.phone === client.phone) ||
                                    (client.nationalId && item.nationalId === client.nationalId);
                                const openApps = (window.App.Store.get('applications') || []).filter(app => matchesClient(app) && (Number(app.remainingDebt) || 0) > 0);
                                const openAppDebt = openApps.reduce((sum, app) => sum + (Number(app.remainingDebt) || 0), 0);
                                const openSales = (window.App.Store.get('sales') || []).filter(sale => !sale.voided && sale.clientId === client.id && (Number(sale.remainingDebt) || 0) > 0);
                                return `
                                <div class="bg-white border border-slate-200 rounded-xl p-4 text-xs space-y-3">
                                    <div class="flex items-start justify-between pb-2 border-b border-slate-100">
                                        <div>
                                            <h4 class="font-bold text-slate-900 text-sm">${esc(client.name)}</h4>
                                            <span class="text-[11px] text-slate-500 font-mono">${esc(client.phone || 'بدون تليفون')}</span>
                                        </div>
                                        <span class="bg-amber-50 text-amber-900 font-bold font-mono text-xs px-2 py-0.5 rounded border border-amber-200">
                                            عليه: ${esc(client.totalDebt)} ج.م
                                        </span>
                                    </div>

                                    <div class="space-y-1 text-slate-600 text-[11px]">
                                        <div class="rounded-md bg-slate-50 border border-slate-100 p-2 leading-relaxed">
                                            <div>مصدر الدين: ${esc(openApps.length)} طلب تقديم غير مسدد (${esc(openAppDebt.toFixed(1))} ج.م)</div>
                                            <div>${esc(openSales.length)} فاتورة كاشير عليها باقي</div>
                                        </div>
                                        <div class="flex items-center justify-between">
                                            <span class="text-slate-400">الرقم القومي:</span>
                                            <span class="font-mono">${esc(client.nationalId || 'غير مسجل')}</span>
                                        </div>
                                        ${client.hasTrustCard ? `
                                            <div class="p-1.5 bg-amber-50 rounded text-amber-900 text-[10px]">
                                                <i class="fa-solid fa-triangle-exclamation text-amber-600 text-xs ml-1"></i> يوجد بطاقة/ورق أمانة بالمكتبة: ${esc(client.trustCardNote || 'البطاقة الأصلية')}
                                            </div>
                                        ` : ''}
                                    </div>

                                    <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                        ${client.phone ? `
                                            <a href="${esc(window.App.Security.safeUrl(`https://wa.me/2${(client.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً أستاذ ${client.name}، نود تذكيركم بوجود متبقي حساب بمكتبة المتفوقين وقدره ${client.totalDebt} ج.م. شكراً لتعاونكم.`)}`, '#'))}"
                                                target="_blank" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-[11px] transition flex items-center gap-1">
                                                <i class="fa-brands fa-whatsapp text-xs"></i>
                                                <span>تذكير بالواتساب</span>
                                            </a>
                                        ` : ''}
                                        <button onclick="window.App.Admin.showDebtPaymentModal('${safeId(client.id)}')" class="text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded text-[11px] font-semibold transition border border-blue-200">
                                            تحصيل جزئي / كشف الدين
                                        </button>
                                        <button onclick="window.App.Admin.settleClientFullDebt('${safeId(client.id)}')" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded text-[11px] font-semibold transition border border-slate-200 mr-auto">
                                            سداد كامل الدين
                                        </button>
                                    </div>
                                </div>
                            `;
                            }).join('')}
                        </div>
                    `}
                </div>
            `;
        },

        settleClientFullDebt: function (clientId) {
            const clients = window.App.Store.get('clients') || [];
            const client = clients.find(c => c.id === clientId);
            if (!client || client.totalDebt <= 0) return;

            if (confirm(`تحصيل وسداد كامل مديونية العميل ${client.name} وقدرها ${client.totalDebt} ج.م؟`)) {
                try {
                    window.App.Store.recordClientDebtPayment(clientId, client.totalDebt, 'كاش', 'سداد كامل المديونية');
                window.App.showToast(`تم سداد دين العميل ${client.name} وتحديث كافة طلباته بنجاح`, 'success');
                this.render();
                } catch (error) {
                    window.App.showToast(error.message || 'تعذر تسجيل التحصيل', 'error');
                }
            }
        },

        showDebtPaymentModal: function (clientId) {
            const client = (window.App.Store.get('clients') || []).find(item => item.id === clientId);
            const modal = document.getElementById('clientDebtPaymentModal');
            const content = document.getElementById('clientDebtPaymentModalContent');
            if (!client || !modal || !content) return;
            this.selectedDebtClientId = client.id;
            const matchesClient = item =>
                (item.clientId && item.clientId === client.id) ||
                (client.email && item.email && String(item.email).toLowerCase().trim() === String(client.email).toLowerCase().trim()) ||
                (client.phone && item.phone === client.phone) ||
                (client.nationalId && item.nationalId === client.nationalId);
            const apps = (window.App.Store.get('applications') || []).filter(app => matchesClient(app) && (Number(app.remainingDebt) || 0) > 0);
            const sales = (window.App.Store.get('sales') || []).filter(sale => !sale.voided && sale.clientId === client.id && (Number(sale.remainingDebt) || 0) > 0);
            const history = (client.debtPayments || []).slice(0, 8);
            content.innerHTML = `
                <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
                    <div><h3 class="text-sm font-bold text-slate-900">كشف الدين والتحصيل الجزئي</h3><p class="text-xs text-slate-500 mt-1">${esc(client.name)} · إجمالي المديونية: <strong class="text-amber-800">${esc(Number(client.totalDebt || 0).toFixed(2))} ج.م</strong></p></div>
                    <button type="button" onclick="window.App.Admin.closeDebtPaymentModal()" class="text-slate-400 hover:text-slate-700 p-1" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="space-y-3 text-xs">
                    <section class="rounded-lg border border-slate-200 overflow-hidden">
                        <h4 class="bg-slate-50 px-3 py-2 font-bold text-slate-800">طلبات التقديم المفتوحة</h4>
                        ${apps.length ? `<div class="divide-y divide-slate-100">${apps.map(app => `<div class="px-3 py-2 flex flex-wrap justify-between gap-2"><span>${esc(app.id)} · ${esc(app.competitionTitle || app.clientName || 'طلب تقديم')}</span><span class="font-mono text-amber-800">متبقي ${esc(Number(app.remainingDebt).toFixed(2))} ج.م</span></div>`).join('')}</div>` : '<p class="p-3 text-slate-400">لا توجد طلبات تقديم مفتوحة.</p>'}
                    </section>
                    <section class="rounded-lg border border-slate-200 overflow-hidden">
                        <h4 class="bg-slate-50 px-3 py-2 font-bold text-slate-800">فواتير الكاشير الآجلة</h4>
                        ${sales.length ? `<div class="divide-y divide-slate-100">${sales.map(sale => `<div class="px-3 py-2 flex flex-wrap justify-between gap-2"><span>${esc(sale.id)} · فاتورة كاشير</span><span class="font-mono text-amber-800">متبقي ${esc(Number(sale.remainingDebt).toFixed(2))} ج.م</span></div>`).join('')}</div>` : '<p class="p-3 text-slate-400">لا توجد فواتير مفتوحة.</p>'}
                    </section>
                    <section class="rounded-lg border border-slate-200 overflow-hidden">
                        <h4 class="bg-slate-50 px-3 py-2 font-bold text-slate-800">آخر دفعات السداد</h4>
                        ${history.length ? `<div class="divide-y divide-slate-100">${history.map(payment => `<div class="px-3 py-2 flex flex-wrap justify-between gap-2"><span>${esc(payment.timestamp || '')} · ${esc(payment.method || '')}${payment.note ? ` · ${esc(payment.note)}` : ''}</span><span class="font-mono text-emerald-800">${esc(Number(payment.amount || 0).toFixed(2))} ج.م</span></div>`).join('')}</div>` : '<p class="p-3 text-slate-400">لا توجد دفعات سابقة مسجلة.</p>'}
                    </section>
                    <form onsubmit="window.App.Admin.handleSubmitDebtPayment(event)" class="space-y-3 border-t border-slate-100 pt-3">
                        <div><label for="debtPayAmountInput" class="block font-semibold text-slate-700 mb-1">مبلغ التحصيل</label><div class="flex flex-wrap gap-2"><input id="debtPayAmountInput" type="number" min="0.5" step="0.01" max="${esc(client.totalDebt)}" required class="min-w-0 flex-1 px-3 py-2 border border-slate-300 rounded-lg" placeholder="المبلغ بالجنيه"><button type="button" onclick="window.App.Admin.setDebtPaymentAmount('half')" class="px-3 py-2 rounded border border-slate-200 bg-slate-50">نصف المبلغ</button><button type="button" onclick="window.App.Admin.setDebtPaymentAmount('full')" class="px-3 py-2 rounded border border-slate-200 bg-slate-50">كامل الدين</button></div></div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><div><label for="debtPayMethodSelect" class="block font-semibold text-slate-700 mb-1">طريقة التحصيل</label><select id="debtPayMethodSelect" class="w-full px-3 py-2 border border-slate-300 rounded-lg"><option>كاش</option><option>فودافون كاش</option><option>إنستا باي</option></select></div><div><label for="debtPayNoteInput" class="block font-semibold text-slate-700 mb-1">ملاحظة (اختيارية)</label><input id="debtPayNoteInput" type="text" maxlength="140" class="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="بيان التحصيل"></div></div>
                        <button type="submit" class="w-full rounded-lg bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5">تأكيد التحصيل</button>
                    </form>
                </div>`;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        },

        closeDebtPaymentModal: function () {
            const modal = document.getElementById('clientDebtPaymentModal');
            if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
            this.selectedDebtClientId = null;
        },

        setDebtPaymentAmount: function (kind) {
            const client = (window.App.Store.get('clients') || []).find(item => item.id === this.selectedDebtClientId);
            const input = document.getElementById('debtPayAmountInput');
            if (!client || !input) return;
            input.value = kind === 'half' ? (Number(client.totalDebt || 0) / 2).toFixed(2) : Number(client.totalDebt || 0).toFixed(2);
        },

        handleSubmitDebtPayment: function (event) {
            event.preventDefault();
            const clientId = this.selectedDebtClientId;
            try {
                const result = window.App.Store.recordClientDebtPayment(
                    clientId,
                    document.getElementById('debtPayAmountInput')?.value,
                    document.getElementById('debtPayMethodSelect')?.value,
                    document.getElementById('debtPayNoteInput')?.value || ''
                );
                this.closeDebtPaymentModal();
                window.App.showToast(`تم تحصيل ${result.paid.toFixed(2)} ج.م، والمتبقي ${result.remainingDebt.toFixed(2)} ج.م`, 'success');
                this.render();
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تسجيل التحصيل', 'error');
            }
        },

        showRestockModal: function (prodId) {
            const product = (window.App.Store.get('products') || []).find(item => item.id === prodId);
            const modal = document.getElementById('restockProductModal');
            const content = document.getElementById('restockProductModalContent');
            if (!product || product.isService || !modal || !content) return;
            this.selectedRestockProductId = product.id;
            content.innerHTML = `
                <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-4"><div><h3 class="text-sm font-bold text-slate-900">توريد كمية للمخزن</h3><p class="text-xs text-slate-500 mt-1">${esc(product.name)} · الرصيد الحالي ${esc(product.stock)} قطعة</p></div><button type="button" onclick="window.App.Admin.closeRestockModal()" class="text-slate-400 p-1" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button></div>
                <form onsubmit="window.App.Admin.handleRestockProduct(event)" class="space-y-4 text-xs">
                    <div><label for="restockQtyInput" class="block font-semibold text-slate-700 mb-1">الكمية الموردة</label><input id="restockQtyInput" type="number" min="1" step="1" required class="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="أدخل الكمية"><div class="flex flex-wrap gap-2 mt-2">${[10,25,50,100].map(qty => `<button type="button" onclick="window.App.Admin.adjustRestockQuantity(${qty})" class="px-3 py-1.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold">+${qty}</button>`).join('')}</div></div>
                    <div><label for="restockBuyPriceInput" class="block font-semibold text-slate-700 mb-1">سعر الشراء الجديد (اختياري)</label><input id="restockBuyPriceInput" type="number" min="0" max="1000000" step="0.01" value="${esc(product.buyPrice)}" class="w-full px-3 py-2 border border-slate-300 rounded-lg"><span class="text-[10px] text-slate-400">اتركه فارغاً للإبقاء على السعر الحالي.</span></div>
                    <div><label for="restockNoteInput" class="block font-semibold text-slate-700 mb-1">ملاحظة (اختيارية)</label><input id="restockNoteInput" type="text" maxlength="140" class="w-full px-3 py-2 border border-slate-300 rounded-lg" placeholder="اسم المورد أو رقم الفاتورة"></div>
                    <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100"><button type="submit" class="flex-1 min-w-32 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5">حفظ التوريد</button><button type="button" onclick="window.App.Admin.closeRestockModal()" class="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-600">إلغاء</button></div>
                </form>`;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        },

        closeRestockModal: function () {
            const modal = document.getElementById('restockProductModal');
            if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
            this.selectedRestockProductId = null;
        },

        adjustRestockQuantity: function (increment) {
            const input = document.getElementById('restockQtyInput');
            if (input) input.value = (Number(input.value) || 0) + Number(increment);
        },

        handleRestockProduct: function (event) {
            event.preventDefault();
            try {
                const product = window.App.Store.restockProduct(
                    this.selectedRestockProductId,
                    document.getElementById('restockQtyInput')?.value,
                    document.getElementById('restockBuyPriceInput')?.value,
                    document.getElementById('restockNoteInput')?.value || ''
                );
                this.closeRestockModal();
                window.App.showToast(`تم توريد الكمية بنجاح للصنف ${product.name}`, 'success');
                this.render();
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تسجيل التوريد', 'error');
            }
        },

        // 5. تبويب سجل الرقابة وحركات الموظفين (Audit Trail)
        renderAuditTab: function (logs) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">سجل الرقابة وتتبع الحركات (Audit Trail)</h4>
                            <span class="text-[11px] text-slate-500">تسجيل وتوثيق كافة العمليات الحساسة مع اسم المستخدم والوقت.</span>
                        </div>
                    </div>

                    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div class="overflow-x-auto max-h-[500px]">
                            <table class="w-full min-w-[600px] text-right text-xs">
                                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0 z-10">
                                    <tr>
                                        <th class="p-3">الوقت والتاريخ</th>
                                        <th class="p-3">المستخدم المسؤول</th>
                                        <th class="p-3">نوع الحركة</th>
                                        <th class="p-3">التفاصيل الكاملة</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${logs.map(log => `
                                        <tr class="hover:bg-slate-50/70 transition">
                                            <td class="p-3 font-mono text-[11px] text-slate-500">${esc(log.timestamp)}</td>
                                            <td class="p-3 font-bold text-slate-800">${esc(log.user)}</td>
                                            <td class="p-3">
                                                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                    ${esc(log.action)}
                                                </span>
                                            </td>
                                            <td class="p-3 text-slate-700 leading-relaxed">${esc(log.details)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        },

        showUserModal: function (userId = null) {
            const user = userId ? (window.App.Store.get('users') || []).find(item => item.id === userId) : null;
            if (userId && !user) return;
            this.editingUserId = user ? user.id : null;
            const modal = document.getElementById('staffUserModal');
            const content = document.getElementById('staffUserModalContent');
            if (!modal || !content) return;
            content.innerHTML = `
                <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-4"><div><h3 class="text-sm font-bold text-slate-900">${user ? 'تعديل حساب موظف أو رقم PIN' : 'إضافة موظف جديد'}</h3><p class="text-[11px] text-slate-500 mt-1">لا يتم حفظ رقم PIN في سجل الرقابة.</p></div><button type="button" onclick="window.App.Admin.closeUserModal()" class="p-1 text-slate-400" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button></div>
                <form onsubmit="window.App.Admin.handleSaveUser(event)" class="space-y-3 text-xs">
                    <div><label for="staffUserName" class="block font-semibold text-slate-700 mb-1">الاسم الكامل</label><input id="staffUserName" type="text" value="${esc(user?.name || '')}" required class="w-full px-3 py-2 border border-slate-300 rounded-lg"></div>
                    <div><label for="staffUsername" class="block font-semibold text-slate-700 mb-1">اسم المستخدم</label><input id="staffUsername" type="text" value="${esc(user?.username || '')}" ${user ? 'disabled' : 'required'} pattern="[a-z0-9_.]{3,24}" maxlength="24" autocomplete="username" class="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono ${user ? 'bg-slate-100 text-slate-500' : ''}"><span class="mt-1 block text-[10px] text-slate-400">3 إلى 24 حرفاً إنجليزياً صغيراً أو رقماً أو _ أو .</span></div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><div><label for="staffUserPhone" class="block font-semibold text-slate-700 mb-1">رقم التليفون</label><input id="staffUserPhone" type="tel" value="${esc(user?.phone || '')}" class="w-full px-3 py-2 border border-slate-300 rounded-lg"></div><div><label for="staffUserRole" class="block font-semibold text-slate-700 mb-1">الصلاحية</label><select id="staffUserRole" class="w-full px-3 py-2 border border-slate-300 rounded-lg"><option value="employee" ${user?.role !== 'admin' ? 'selected' : ''}>موظف</option><option value="admin" ${user?.role === 'admin' ? 'selected' : ''}>صاحب المكتبة (أدمن)</option></select></div></div>
                    <div><label for="staffUserPin" class="block font-semibold text-slate-700 mb-1">رقم PIN ${user ? '(اختياري عند التعديل)' : ''}</label><input id="staffUserPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" ${user ? '' : 'required'} autocomplete="new-password" placeholder="${user ? 'اتركه فارغاً للإبقاء على الـ PIN الحالي' : '4 إلى 8 أرقام'}" class="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"></div>
                    <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100"><button type="submit" class="flex-1 min-w-32 rounded-lg bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5">${user ? 'حفظ التعديلات' : 'إنشاء الحساب'}</button><button type="button" onclick="window.App.Admin.closeUserModal()" class="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-600">إلغاء</button></div>
                </form>`;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        },

        closeUserModal: function () {
            const modal = document.getElementById('staffUserModal');
            if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
            this.editingUserId = null;
        },

        handleSaveUser: function (event) {
            event.preventDefault();
            const fields = {
                name: document.getElementById('staffUserName')?.value || '',
                username: document.getElementById('staffUsername')?.value || '',
                phone: document.getElementById('staffUserPhone')?.value || '',
                role: document.getElementById('staffUserRole')?.value || 'employee',
                pin: document.getElementById('staffUserPin')?.value || ''
            };
            try {
                if (this.editingUserId) {
                    window.App.Store.updateUser(this.editingUserId, fields);
                    window.App.showToast('تم تحديث حساب الموظف بنجاح', 'success');
                } else {
                    window.App.Store.createUser(fields);
                    window.App.showToast('تم إنشاء حساب الموظف بنجاح', 'success');
                }
                this.closeUserModal();
                this.render();
            } catch (error) {
                window.App.showToast(error.message || 'تعذر حفظ حساب الموظف', 'error');
            }
        },

        toggleUserActive: function (userId) {
            const user = (window.App.Store.get('users') || []).find(item => item.id === userId);
            if (!user) return;
            const nextActive = user.active === false;
            if (!confirm(`${nextActive ? 'تفعيل' : 'إيقاف'} حساب ${user.name}؟`)) return;
            try {
                window.App.Store.updateUser(userId, { active: nextActive });
                window.App.showToast(`تم ${nextActive ? 'تفعيل' : 'إيقاف'} الحساب`, 'success');
                this.render();
            } catch (error) {
                window.App.showToast(error.message || 'تعذر تحديث حالة الحساب', 'error');
            }
        },

        // 6. تبويب الإعدادات العامة (General Settings)
        renderSettingsTab: function (settings) {
            const users = window.App.Store.get('users') || [];
            const currentUser = window.App.Store.get('currentUser');
            return `
                <div class="max-w-5xl space-y-4 animate-fade-in">
                <section class="max-w-2xl bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                    <div>
                        <h4 class="text-sm font-bold text-slate-900">إعدادات النظام والمكتبة العامة (FR-6.2)</h4>
                        <span class="text-xs text-slate-500">أسعار الـ CV، نسب العربون، حسابات التحويل، وسياسة تطهير المرفقات.</span>
                    </div>

                    <form onsubmit="window.App.Admin.handleSaveSettings(event)" class="space-y-4 text-xs">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">سعر تصميم السيرة الذاتية (CV) الافتراضي (ج.م)</label>
                                <input type="number" id="settingCvPrice" value="${esc(settings.cvPrice || 80)}" min="10" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">نسبة العربون المطلوبة للـ CV (%)</label>
                                <input type="number" id="settingCvDeposit" value="${esc(settings.cvDepositPercent || 50)}" min="10" max="100" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold">
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">رقم محفظة فودافون كاش للاستقبال</label>
                                <input type="text" id="settingVodafoneCash" value="${esc(settings.vodafoneCashNumber || '01012345678')}" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">عنوان إنستا باي (InstaPay)</label>
                                <input type="text" id="settingInstaPay" value="${esc(settings.instaPayAddress || 'library.services@instapay')}" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            </div>
                        </div>

                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">مدة الاحتفاظ بمرفقات التقديمات المغلقة (بالأيام)</label>
                            <input type="number" id="settingRetentionDays" value="${esc(settings.retentionDays || 30)}" min="1" max="365" class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            <span class="text-[10px] text-slate-400 mt-0.5 block">يتم حذف صور البطاقات والشهادات للطلبات المكتملة لتوفير المساحة بعد هذه المدة.</span>
                        </div>

                        <div class="pt-2 flex flex-wrap gap-2 items-center justify-between border-t border-slate-100">
                            <button type="submit" class="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-5 rounded text-xs transition">
                                حفظ الإعدادات
                            </button>
                            <button type="button" onclick="window.App.Admin.purgeAttachments()" class="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold py-1.5 px-3 rounded text-xs transition flex items-center gap-1.5">
                                <i class="fa-solid fa-broom text-xs"></i>
                                <span>تطهير وحذف المرفقات القديمة الآن</span>
                            </button>
                        </div>
                    </form>

                    <div class="pt-3 border-t border-slate-100">
                        <button type="button" onclick="window.App.resetDemoData()" class="text-[11px] text-slate-400 hover:text-slate-600 underline underline-offset-2 transition">
                            إعادة ضبط البيانات التجريبية
                        </button>
                    </div>
                </section>

                <section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div><h4 class="text-sm font-bold text-slate-900">إدارة حسابات الموظفين وصلاحيات الدخول</h4><p class="text-[11px] text-slate-500 mt-1">إضافة الحسابات وتحديث بياناتها أو رقم PIN، مع إبقاء حساب أدمن نشط دائماً.</p></div>
                        <button type="button" onclick="window.App.Admin.showUserModal()" class="rounded-lg bg-[#1E40AF] hover:bg-[#1E3A8A] px-3 py-2 text-xs font-semibold text-white">+ إضافة موظف جديد</button>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-lg overflow-hidden"><div class="overflow-x-auto">
                        <table class="w-full min-w-[700px] text-right text-xs">
                            <thead class="bg-slate-50 text-slate-600 border-b border-slate-200"><tr><th class="p-3">الاسم</th><th class="p-3">اسم المستخدم</th><th class="p-3">الصلاحية</th><th class="p-3">التليفون</th><th class="p-3">الحالة</th><th class="p-3">إجراءات</th></tr></thead>
                            <tbody class="divide-y divide-slate-100">${users.map(user => `
                                <tr><td class="p-3 font-semibold text-slate-800">${esc(user.name)}</td><td class="p-3 font-mono">${esc(user.username)}</td><td class="p-3">${user.role === 'admin' ? 'صاحب المكتبة' : 'موظف'}</td><td class="p-3 font-mono">${esc(user.phone || '—')}</td><td class="p-3"><span class="rounded-full px-2 py-1 ${user.active === false ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}">${user.active === false ? 'موقوف' : 'نشط'}</span></td><td class="p-3"><div class="flex flex-wrap gap-2"><button type="button" onclick="window.App.Admin.showUserModal('${safeId(user.id)}')" class="rounded border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50">تعديل / PIN</button>${currentUser?.id !== user.id ? `<button type="button" onclick="window.App.Admin.toggleUserActive('${safeId(user.id)}')" class="rounded border px-2.5 py-1.5 ${user.active === false ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50' : 'border-rose-200 text-rose-800 hover:bg-rose-50'}">${user.active === false ? 'تفعيل' : 'إيقاف'}</button>` : ''}</div></td></tr>
                            `).join('')}</tbody>
                        </table>
                    </div></div>
                </section>
                </div>
            `;
        }
    };

    window.App.Admin = Admin;
})();
